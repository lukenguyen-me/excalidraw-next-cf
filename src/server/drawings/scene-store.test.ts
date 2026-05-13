import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

import { createR2SceneStore, sceneKey } from "./scene-store";

describe("R2SceneStore", () => {
  it("uses the stable scene key layout", () => {
    expect(sceneKey("drawing-1")).toBe("drawings/drawing-1/scene.json");
  });

  it("puts, gets, and deletes scene JSON", async () => {
    const store = createR2SceneStore(env.SCENES_BUCKET);
    const payload = JSON.stringify({ type: "excalidraw", elements: [{ id: "el-1" }] });

    await store.put("drawing-1", payload);
    await expect(store.get("drawing-1")).resolves.toBe(payload);

    await store.delete("drawing-1");
    await expect(store.get("drawing-1")).resolves.toBeNull();
  });
});
