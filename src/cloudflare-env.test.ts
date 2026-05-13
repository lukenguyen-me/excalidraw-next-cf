import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("Cloudflare bindings", () => {
  it("provides the D1 database binding", async () => {
    const result = await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();

    expect(result?.ok).toBe(1);
  });

  it("provides the R2 scenes bucket binding", async () => {
    const key = "test/scene.json";
    const payload = JSON.stringify({ type: "excalidraw", version: 2 });

    await env.SCENES_BUCKET.put(key, payload);

    const object = await env.SCENES_BUCKET.get(key);
    await env.SCENES_BUCKET.delete(key);

    expect(await object?.text()).toBe(payload);
  });
});
