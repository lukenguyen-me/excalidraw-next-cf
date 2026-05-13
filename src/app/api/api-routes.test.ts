import { applyD1Migrations, env } from "cloudflare:test";
import { beforeEach, describe, expect, inject, it, vi } from "vitest";

import { GET as validateAuth } from "./auth/validate/route";
import { GET as listDrawings, POST as createDrawing } from "./drawings/route";
import {
  DELETE as deleteDrawing,
  GET as getDrawing,
  PUT as updateDrawing,
} from "./drawings/[id]/route";
import {
  DELETE as revokeShare,
  POST as shareDrawing,
} from "./drawings/[id]/share/route";
import { GET as getPublicDrawing } from "./public/[token]/route";
import { authenticate, getAccessKey } from "@/server/api/http";

vi.mock("@opennextjs/cloudflare", async () => {
  const cloudflareTest = await import("cloudflare:test");

  return {
    getCloudflareContext: async () => ({ env: cloudflareTest.env }),
  };
});

const migrations = JSON.parse(inject("d1Migrations")) as Parameters<typeof applyD1Migrations>[1];
const accessKey = "dev-access-key";
const drawingId = "11111111-1111-4111-8111-111111111111";
const secondDrawingId = "22222222-2222-4222-8222-222222222222";
const missingSceneId = "33333333-3333-4333-8333-333333333333";

function request(path: string, init: RequestInit = {}) {
  return new Request(`https://example.com${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${accessKey}`,
      ...init.headers,
    },
  });
}

function jsonRequest(path: string, body: unknown, init: RequestInit = {}) {
  return request(path, {
    ...init,
    method: init.method ?? "POST",
    body: JSON.stringify(body),
    headers: {
      "content-type": "application/json",
      ...init.headers,
    },
  });
}

async function body(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

async function seedDrawing(id = drawingId, name = "Seed drawing", data: unknown = { elements: [] }) {
  const now = new Date().toISOString();
  const sceneJson = JSON.stringify(data);

  await env.SCENES_BUCKET.put(`drawings/${id}/scene.json`, sceneJson);
  await env.DB.prepare(
    `INSERT INTO drawings (id, name, slug, share_token, r2_key, data_bytes, created_at, updated_at)
     VALUES (?, ?, '', NULL, ?, ?, ?, ?)`,
  )
    .bind(id, name, `drawings/${id}/scene.json`, sceneJson.length, now, now)
    .run();
}

async function seedMetadataOnly(id = missingSceneId) {
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO drawings (id, name, slug, share_token, r2_key, data_bytes, created_at, updated_at)
     VALUES (?, 'Missing scene', '', NULL, ?, 0, ?, ?)`,
  )
    .bind(id, `drawings/${id}/scene.json`, now, now)
    .run();
}

async function resetDrawings() {
  await applyD1Migrations(env.DB, migrations);
  await env.DB.prepare("DELETE FROM drawings").run();
  await env.SCENES_BUCKET.delete(`drawings/${drawingId}/scene.json`);
  await env.SCENES_BUCKET.delete(`drawings/${secondDrawingId}/scene.json`);
  await env.SCENES_BUCKET.delete(`drawings/${missingSceneId}/scene.json`);
}

describe("API routes", () => {
  beforeEach(resetDrawings);

  it("validates bearer auth and returns old-compatible auth errors", async () => {
    await expect(body(await validateAuth(request("/api/auth/validate")))).resolves.toEqual({
      authenticated: true,
    });

    const missing = await validateAuth(new Request("https://example.com/api/auth/validate"));
    const invalidFormat = await validateAuth(
      new Request("https://example.com/api/auth/validate", {
        headers: { authorization: accessKey },
      }),
    );
    const invalidKey = await validateAuth(
      new Request("https://example.com/api/auth/validate", {
        headers: { authorization: "Bearer wrong" },
      }),
    );

    expect(missing.status).toBe(401);
    expect(await body(missing)).toMatchObject({ code: "AUTH_REQUIRED" });
    expect(invalidFormat.status).toBe(401);
    expect(await body(invalidFormat)).toMatchObject({ code: "INVALID_AUTH_FORMAT" });
    expect(invalidKey.status).toBe(401);
    expect(await body(invalidKey)).toMatchObject({ code: "INVALID_ACCESS_KEY" });
  });

  it("returns 401 for invalid keys on private drawing routes", async () => {
    const response = await listDrawings(
      new Request("https://example.com/api/drawings", {
        headers: { authorization: "Bearer wrong" },
      }),
    );

    expect(response.status).toBe(401);
    expect(await body(response)).toMatchObject({ code: "INVALID_ACCESS_KEY" });
  });

  it("ignores accidental whitespace around the configured access key", () => {
    const normalized = getAccessKey({ ...env, ACCESS_KEY: ` ${accessKey}\n` });

    expect(normalized).toBe(accessKey);
    expect(authenticate(request("/api/auth/validate"), normalized as string)).toBeNull();
  });

  it("creates a drawing and rejects invalid create payloads", async () => {
    const response = await createDrawing(jsonRequest("/api/drawings", { name: "New board", data: { elements: [] } }));
    const created = await body(response);

    expect(response.status).toBe(201);
    expect(created).toMatchObject({
      name: "New board",
      data: { elements: [] },
      share_token: null,
    });
    expect(typeof created.id).toBe("string");

    const stored = await env.SCENES_BUCKET.get(`drawings/${created.id}/scene.json`);
    expect(await stored?.json()).toEqual({ elements: [] });

    const missingName = await createDrawing(jsonRequest("/api/drawings", { name: "", data: {} }));
    const invalidData = await createDrawing(jsonRequest("/api/drawings", { name: "Bad", data: null }));

    expect(missingName.status).toBe(400);
    expect(await body(missingName)).toMatchObject({ code: "VALIDATION_ERROR" });
    expect(invalidData.status).toBe(400);
    expect(await body(invalidData)).toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("lists metadata only with total, limit, and offset", async () => {
    await seedDrawing(drawingId, "First", { elements: [{ id: "a" }] });
    await seedDrawing(secondDrawingId, "Second", { elements: [{ id: "b" }] });

    const response = await listDrawings(request("/api/drawings?limit=1&offset=1"));
    const payload = await body(response);
    const drawings = payload.drawings as Record<string, unknown>[];

    expect(payload).toMatchObject({ total: 2, limit: 1, offset: 1 });
    expect(drawings).toHaveLength(1);
    expect(drawings[0]).not.toHaveProperty("data");
    expect(drawings[0]).not.toHaveProperty("r2_key");
  });

  it("gets drawings by ID, validates UUIDs, and reports missing rows", async () => {
    await seedDrawing(drawingId, "Full", { elements: [{ id: "el" }] });

    const response = await getDrawing(request(`/api/drawings/${drawingId}`), {
      params: Promise.resolve({ id: drawingId }),
    });
    const invalid = await getDrawing(request("/api/drawings/not-a-uuid"), {
      params: Promise.resolve({ id: "not-a-uuid" }),
    });
    const missing = await getDrawing(request(`/api/drawings/${secondDrawingId}`), {
      params: Promise.resolve({ id: secondDrawingId }),
    });
    await seedMetadataOnly();
    const missingScene = await getDrawing(request(`/api/drawings/${missingSceneId}`), {
      params: Promise.resolve({ id: missingSceneId }),
    });

    expect(await body(response)).toMatchObject({
      id: drawingId,
      name: "Full",
      data: { elements: [{ id: "el" }] },
    });
    expect(invalid.status).toBe(400);
    expect(missing.status).toBe(404);
    expect(missingScene.status).toBe(500);
    expect(await body(missingScene)).toMatchObject({ code: "INTERNAL_ERROR" });
  });

  it("updates name-only, data-only, both, and rejects invalid update payloads", async () => {
    await seedDrawing(drawingId, "Before", { elements: [] });

    const nameOnly = await updateDrawing(
      jsonRequest(`/api/drawings/${drawingId}`, { name: "After" }, { method: "PUT" }),
      { params: Promise.resolve({ id: drawingId }) },
    );
    const dataOnly = await updateDrawing(
      jsonRequest(`/api/drawings/${drawingId}`, { data: { elements: [{ id: "updated" }] } }, { method: "PUT" }),
      { params: Promise.resolve({ id: drawingId }) },
    );
    const both = await updateDrawing(
      jsonRequest(`/api/drawings/${drawingId}`, { name: "Both", data: { appState: {} } }, { method: "PUT" }),
      { params: Promise.resolve({ id: drawingId }) },
    );
    const invalid = await updateDrawing(
      jsonRequest(`/api/drawings/${drawingId}`, { data: [] }, { method: "PUT" }),
      { params: Promise.resolve({ id: drawingId }) },
    );
    const missing = await updateDrawing(
      jsonRequest(`/api/drawings/${secondDrawingId}`, { name: "Missing" }, { method: "PUT" }),
      { params: Promise.resolve({ id: secondDrawingId }) },
    );

    expect(await body(nameOnly)).toMatchObject({ name: "After", data: { elements: [] } });
    expect(await body(dataOnly)).toMatchObject({ name: "After", data: { elements: [{ id: "updated" }] } });
    expect(await body(both)).toMatchObject({ name: "Both", data: { appState: {} } });
    expect(invalid.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it("deletes drawings idempotently and removes the R2 scene", async () => {
    await seedDrawing(drawingId);

    const first = await deleteDrawing(request(`/api/drawings/${drawingId}`, { method: "DELETE" }), {
      params: Promise.resolve({ id: drawingId }),
    });
    const second = await deleteDrawing(request(`/api/drawings/${drawingId}`, { method: "DELETE" }), {
      params: Promise.resolve({ id: drawingId }),
    });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(await env.SCENES_BUCKET.get(`drawings/${drawingId}/scene.json`)).toBeNull();
  });

  it("generates and revokes share tokens, and public routes read shared drawings", async () => {
    await seedDrawing(drawingId, "Shared", { elements: [{ id: "shared" }] });

    const shared = await shareDrawing(request(`/api/drawings/${drawingId}/share`, { method: "POST" }), {
      params: Promise.resolve({ id: drawingId }),
    });
    const sharedBody = await body(shared);
    const token = sharedBody.share_token as string;
    const publicResponse = await getPublicDrawing(new Request(`https://example.com/api/public/${token}`), {
      params: Promise.resolve({ token }),
    });
    const revoked = await revokeShare(request(`/api/drawings/${drawingId}/share`, { method: "DELETE" }), {
      params: Promise.resolve({ id: drawingId }),
    });
    const missing = await getPublicDrawing(new Request("https://example.com/api/public/not-a-token"), {
      params: Promise.resolve({ token: "not-a-token" }),
    });

    expect(token).toMatch(/[0-9a-f-]{36}/);
    expect(await body(publicResponse)).toMatchObject({
      id: drawingId,
      name: "Shared",
      data: { elements: [{ id: "shared" }] },
    });
    expect(await body(revoked)).toMatchObject({ share_token: null });
    expect(missing.status).toBe(404);
  });
});
