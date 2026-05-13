import { applyD1Migrations, env } from "cloudflare:test";
import { beforeEach, describe, expect, inject, it } from "vitest";

import { createDrawingMetadataRepository } from "./metadata-repository";
import type { DrawingMetadata } from "./types";

const migrations = JSON.parse(inject("d1Migrations")) as Parameters<typeof applyD1Migrations>[1];

function metadata(overrides: Partial<DrawingMetadata> = {}): DrawingMetadata {
  const id = overrides.id ?? crypto.randomUUID();
  const now = overrides.created_at ?? "2026-05-13T00:00:00.000Z";

  return {
    id,
    name: "Untitled",
    slug: "",
    share_token: null,
    r2_key: `drawings/${id}/scene.json`,
    data_bytes: 0,
    created_at: now,
    updated_at: overrides.updated_at ?? now,
    ...overrides,
  };
}

async function resetDrawings() {
  await applyD1Migrations(env.DB, migrations);
  await env.DB.prepare("DELETE FROM drawings").run();
}

describe("DrawingMetadataRepository", () => {
  beforeEach(resetDrawings);

  it("creates drawing metadata without storing scene JSON in D1", async () => {
    const repository = createDrawingMetadataRepository(env.DB);
    const input = metadata({ name: "Architecture sketch", data_bytes: 128 });

    const created = await repository.create(input);
    const columns = await env.DB.prepare("PRAGMA table_info(drawings)").all<{
      name: string;
    }>();

    expect(created).toEqual(input);
    expect(columns.results.map((column) => column.name)).not.toContain("data");
  });

  it("lists metadata in created_at descending order and counts all rows", async () => {
    const repository = createDrawingMetadataRepository(env.DB);
    await repository.create(metadata({ id: "old", created_at: "2026-05-11T00:00:00.000Z" }));
    await repository.create(metadata({ id: "new", created_at: "2026-05-13T00:00:00.000Z" }));

    const items = await repository.list({ limit: 10, offset: 0 });
    const total = await repository.count();

    expect(items.map((item) => item.id)).toEqual(["new", "old"]);
    expect(total).toBe(2);
  });

  it("reads metadata by ID", async () => {
    const repository = createDrawingMetadataRepository(env.DB);
    const input = metadata({ id: "drawing-id" });
    await repository.create(input);

    await expect(repository.findById("drawing-id")).resolves.toEqual(input);
  });

  it("reads metadata by share token", async () => {
    const repository = createDrawingMetadataRepository(env.DB);
    const input = metadata({ id: "shared", share_token: "token-123" });
    await repository.create(input);

    await expect(repository.findByShareToken("token-123")).resolves.toEqual(input);
  });

  it("reads metadata by slug", async () => {
    const repository = createDrawingMetadataRepository(env.DB);
    const input = metadata({ id: "slugged", slug: "system-map" });
    await repository.create(input);

    await expect(repository.findBySlug("system-map")).resolves.toEqual(input);
  });

  it("updates metadata fields", async () => {
    const repository = createDrawingMetadataRepository(env.DB);
    await repository.create(metadata({ id: "to-update", name: "Before" }));

    const updated = await repository.update("to-update", {
      name: "After",
      share_token: "updated-token",
      updated_at: "2026-05-14T00:00:00.000Z",
    });

    expect(updated).toMatchObject({
      id: "to-update",
      name: "After",
      share_token: "updated-token",
      updated_at: "2026-05-14T00:00:00.000Z",
    });
  });

  it("enforces unique non-empty slugs and share tokens", async () => {
    const repository = createDrawingMetadataRepository(env.DB);
    await repository.create(metadata({ id: "first", slug: "shared-slug", share_token: "same-token" }));

    await expect(
      repository.create(metadata({ id: "slug-conflict", slug: "shared-slug" })),
    ).rejects.toThrow();
    await expect(
      repository.create(metadata({ id: "token-conflict", share_token: "same-token" })),
    ).rejects.toThrow();
  });

  it("deletes metadata", async () => {
    const repository = createDrawingMetadataRepository(env.DB);
    await repository.create(metadata({ id: "to-delete" }));

    await expect(repository.delete("to-delete")).resolves.toBe(true);
    await expect(repository.findById("to-delete")).resolves.toBeNull();
  });
});
