import { applyD1Migrations, env } from "cloudflare:test";
import { beforeEach, describe, expect, inject, it } from "vitest";

import { importDrawingsFromLines } from "./importer";
import { sceneKey } from "./scene-store";

const migrations = JSON.parse(inject("d1Migrations")) as Parameters<typeof applyD1Migrations>[1];
const dump = inject("drawingDump");

function row(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    id: "11111111-1111-4111-8111-111111111111",
    slug: "",
    name: "Imported drawing",
    data: JSON.stringify({ elements: [{ id: "box" }] }),
    share_token: null,
    created_at: "2026-05-13T00:00:00.000Z",
    updated_at: "2026-05-13T00:00:00.000Z",
    data_bytes: 0,
    ...overrides,
  });
}

async function resetDrawings() {
  await applyD1Migrations(env.DB, migrations);
  await env.DB.prepare("DELETE FROM drawings").run();

  const objects = await env.SCENES_BUCKET.list({ prefix: "drawings/" });
  await Promise.all(objects.objects.map((object) => env.SCENES_BUCKET.delete(object.key)));
}

describe("drawing importer", () => {
  beforeEach(resetDrawings);

  it("imports one valid row into D1 metadata and R2 scene storage", async () => {
    const result = await importDrawingsFromLines({
      lines: [row()],
      db: env.DB,
      bucket: env.SCENES_BUCKET,
    });

    const metadata = await env.DB.prepare("SELECT * FROM drawings WHERE id = ?")
      .bind("11111111-1111-4111-8111-111111111111")
      .first<Record<string, unknown>>();
    const scene = await env.SCENES_BUCKET.get(sceneKey("11111111-1111-4111-8111-111111111111"));

    expect(result).toMatchObject({ imported: 1, failed: [], totalBytes: 27 });
    expect(metadata).toMatchObject({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Imported drawing",
      slug: "",
      share_token: null,
      r2_key: "drawings/11111111-1111-4111-8111-111111111111/scene.json",
      data_bytes: 27,
      created_at: "2026-05-13T00:00:00.000Z",
      updated_at: "2026-05-13T00:00:00.000Z",
    });
    expect(await scene?.json()).toEqual({ elements: [{ id: "box" }] });
  });

  it("reports invalid row JSON and invalid scene JSON without stopping the import", async () => {
    const result = await importDrawingsFromLines({
      lines: ["not json", row({ id: "bad-scene", data: "not scene json" }), row({ id: "valid" })],
      db: env.DB,
      bucket: env.SCENES_BUCKET,
    });

    const total = await env.DB.prepare("SELECT COUNT(*) AS total FROM drawings").first<{ total: number }>();

    expect(result.imported).toBe(1);
    expect(result.failed).toEqual([
      { line: 1, error: expect.stringContaining("Invalid row JSON") },
      { line: 2, id: "bad-scene", error: expect.stringContaining("Invalid scene JSON") },
    ]);
    expect(total?.total).toBe(1);
  });

  it("can be rerun idempotently by upserting existing drawings", async () => {
    const first = row({ name: "Before", data: JSON.stringify({ elements: [] }) });
    const second = row({ name: "After", data: JSON.stringify({ elements: [{ id: "after" }] }) });

    await importDrawingsFromLines({ lines: [first], db: env.DB, bucket: env.SCENES_BUCKET });
    const result = await importDrawingsFromLines({ lines: [second], db: env.DB, bucket: env.SCENES_BUCKET });

    const rows = await env.DB.prepare("SELECT id, name, data_bytes FROM drawings").all<{
      id: string;
      name: string;
      data_bytes: number;
    }>();
    const scene = await env.SCENES_BUCKET.get(sceneKey("11111111-1111-4111-8111-111111111111"));

    expect(result.imported).toBe(1);
    expect(rows.results).toEqual([
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "After",
        data_bytes: 29,
      },
    ]);
    expect(await scene?.json()).toEqual({ elements: [{ id: "after" }] });
  });

  it("imports the current 15-row dump and stores the largest scene in R2", async () => {
    const result = await importDrawingsFromLines({
      lines: dump.split("\n"),
      db: env.DB,
      bucket: env.SCENES_BUCKET,
    });

    const total = await env.DB.prepare("SELECT COUNT(*) AS total FROM drawings").first<{ total: number }>();
    const row = await env.DB.prepare("SELECT data_bytes FROM drawings WHERE id = ?")
      .bind("23b2d100-d866-4172-bbba-04b16cb8941f")
      .first<{ data_bytes: number }>();
    const largest = await env.SCENES_BUCKET.get(sceneKey("23b2d100-d866-4172-bbba-04b16cb8941f"));

    expect(result).toMatchObject({
      imported: 15,
      failed: [],
      totalBytes: 7025994,
      largestObject: {
        id: "23b2d100-d866-4172-bbba-04b16cb8941f",
        bytes: 4645629,
      },
    });
    expect(total?.total).toBe(15);
    expect(row?.data_bytes).toBe(4645629);
    expect(await largest?.text()).toHaveLength(4645629);
  });
});
