import { applyD1Migrations, env } from "cloudflare:test";
import { beforeEach, describe, expect, inject, it, vi } from "vitest";

import { createDrawingStorage } from "./storage";

const migrations = JSON.parse(inject("d1Migrations")) as Parameters<typeof applyD1Migrations>[1];

async function resetDrawings() {
  await applyD1Migrations(env.DB, migrations);
  await env.DB.prepare("DELETE FROM drawings").run();
  await env.SCENES_BUCKET.delete("drawings/large-scene/scene.json");
  await env.SCENES_BUCKET.delete("drawings/cleanup/scene.json");
  await env.SCENES_BUCKET.delete("drawings/rollback/scene.json");
}

describe("DrawingStorage", () => {
  beforeEach(resetDrawings);

  it("stores large scene JSON in R2 and only metadata in D1", async () => {
    const storage = createDrawingStorage(env.DB, env.SCENES_BUCKET);
    const scene = JSON.stringify({
      type: "excalidraw",
      elements: Array.from({ length: 1000 }, (_, index) => ({
        id: `element-${index}`,
        text: "x".repeat(100),
      })),
    });

    const created = await storage.create({
      id: "large-scene",
      name: "Large scene",
      slug: "",
      share_token: null,
      scene_json: scene,
      created_at: "2026-05-13T00:00:00.000Z",
      updated_at: "2026-05-13T00:00:00.000Z",
    });
    const row = await env.DB.prepare("SELECT * FROM drawings WHERE id = ?")
      .bind("large-scene")
      .first<Record<string, unknown>>();

    expect(created.data_bytes).toBe(new TextEncoder().encode(scene).byteLength);
    expect(created.r2_key).toBe("drawings/large-scene/scene.json");
    expect(row).not.toHaveProperty("scene_json");
    expect(row).not.toHaveProperty("data");
    await expect(storage.scenes.get("large-scene")).resolves.toBe(scene);
  });

  it("deletes metadata and scene JSON together", async () => {
    const storage = createDrawingStorage(env.DB, env.SCENES_BUCKET);
    await storage.create({
      id: "cleanup",
      name: "Cleanup",
      slug: "",
      share_token: null,
      scene_json: "{}",
      created_at: "2026-05-13T00:00:00.000Z",
      updated_at: "2026-05-13T00:00:00.000Z",
    });

    await expect(storage.delete("cleanup")).resolves.toBe(true);
    await expect(storage.metadata.findById("cleanup")).resolves.toBeNull();
    await expect(storage.scenes.get("cleanup")).resolves.toBeNull();
  });

  it("removes the R2 scene if metadata creation fails", async () => {
    const storage = createDrawingStorage(env.DB, env.SCENES_BUCKET);
    const deleteSpy = vi.spyOn(env.SCENES_BUCKET, "delete");
    await storage.metadata.create({
      id: "existing",
      name: "Existing",
      slug: "same-slug",
      share_token: null,
      r2_key: "drawings/existing/scene.json",
      data_bytes: 2,
      created_at: "2026-05-13T00:00:00.000Z",
      updated_at: "2026-05-13T00:00:00.000Z",
    });

    await expect(
      storage.create({
        id: "rollback",
        name: "Rollback",
        slug: "same-slug",
        share_token: null,
        scene_json: "{}",
        created_at: "2026-05-13T00:00:00.000Z",
        updated_at: "2026-05-13T00:00:00.000Z",
      }),
    ).rejects.toThrow();

    expect(deleteSpy).toHaveBeenCalledWith("drawings/rollback/scene.json");
    await expect(storage.scenes.get("rollback")).resolves.toBeNull();
  });
});
