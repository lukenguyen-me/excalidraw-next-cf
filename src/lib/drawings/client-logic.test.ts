import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ACCESS_KEY_STORAGE_KEY,
  clearStoredAccessKey,
  getStoredAccessKey,
  setStoredAccessKey,
} from "./auth";
import { DrawingsApi } from "./api";
import { createDebouncedAutosave } from "./autosave";
import { normalizeScene, sceneToPayload } from "./scene";
import { sortDrawings } from "./sort";
import type { DrawingMetadata, DrawingScene } from "./types";

function createStorage() {
  const values = new Map<string, string>();

  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

function jsonResponse(body: unknown, init?: ResponseInit) {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    ...init,
  });
}

describe("client drawing logic", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("stores and clears the access key", () => {
    const storage = createStorage();

    expect(getStoredAccessKey(storage)).toBeNull();
    setStoredAccessKey("secret", storage);
    expect(storage.getItem(ACCESS_KEY_STORAGE_KEY)).toBe("secret");
    expect(getStoredAccessKey(storage)).toBe("secret");
    clearStoredAccessKey(storage);
    expect(getStoredAccessKey(storage)).toBeNull();
  });

  it("injects bearer auth and clears it on 401", async () => {
    const storage = createStorage();
    const onAuthRequired = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ code: "AUTH_REQUIRED", message: "nope" }, { status: 401 }),
    );
    const api = new DrawingsApi({ fetcher, storage, onAuthRequired });

    setStoredAccessKey("secret", storage);

    await expect(api.list()).rejects.toThrow("Unauthorized");
    expect(fetcher).toHaveBeenCalledWith(
      "/api/drawings?limit=100&offset=0",
      expect.objectContaining({
        headers: expect.any(Headers),
      }),
    );
    const headers = fetcher.mock.calls[0]?.[1]?.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer secret");
    expect(getStoredAccessKey(storage)).toBeNull();
    expect(onAuthRequired).toHaveBeenCalledOnce();
  });

  it("uses unauthenticated public requests", async () => {
    const storage = createStorage();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        id: "id",
        name: "Shared",
        data: {},
        share_token: "token",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      }),
    );
    const api = new DrawingsApi({ fetcher, storage });

    setStoredAccessKey("secret", storage);
    await api.getPublic("token");

    const headers = fetcher.mock.calls[0]?.[1]?.headers as Headers;
    expect(headers.get("Authorization")).toBeNull();
  });

  it("normalizes scenes and serializes payloads", () => {
    expect(normalizeScene(null)).toEqual({ elements: [], appState: {}, files: {} });
    expect(normalizeScene({ elements: "bad", appState: null, files: [] })).toEqual({
      elements: [],
      appState: {},
      files: {},
    });

    const scene = normalizeScene({
      elements: [{ id: "a" }],
      appState: { zoom: 1 },
      files: { file: { id: "file" } },
    });

    expect(sceneToPayload(scene)).toEqual({
      elements: [{ id: "a" }],
      appState: { zoom: 1 },
      files: { file: { id: "file" } },
    });
  });

  it("sorts drawings by name and updated date", () => {
    const drawings: DrawingMetadata[] = [
      {
        id: "1",
        name: "Beta",
        share_token: null,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-03T00:00:00.000Z",
      },
      {
        id: "2",
        name: "Alpha",
        share_token: null,
        created_at: "2026-01-02T00:00:00.000Z",
        updated_at: "2026-01-02T00:00:00.000Z",
      },
    ];

    expect(sortDrawings(drawings, "name", "asc").map((drawing) => drawing.id)).toEqual(["2", "1"]);
    expect(sortDrawings(drawings, "updated_at", "desc").map((drawing) => drawing.id)).toEqual(["1", "2"]);
  });

  it("debounces saves and can flush pending work", async () => {
    vi.useFakeTimers();

    const saved: DrawingScene[] = [];
    const statuses: string[] = [];
    const autosave = createDebouncedAutosave({
      delayMs: 1000,
      save: async (scene) => {
        saved.push(scene);
      },
      onStatus: (status) => statuses.push(status),
    });

    autosave.schedule({ elements: [{ id: "first" }], appState: {}, files: {} });
    autosave.schedule({ elements: [{ id: "second" }], appState: {}, files: {} });

    await vi.advanceTimersByTimeAsync(999);
    expect(saved).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(saved).toEqual([{ elements: [{ id: "second" }], appState: {}, files: {} }]);

    autosave.schedule({ elements: [{ id: "flush" }], appState: {}, files: {} });
    await autosave.flush();

    expect(saved).toEqual([
      { elements: [{ id: "second" }], appState: {}, files: {} },
      { elements: [{ id: "flush" }], appState: {}, files: {} },
    ]);
    expect(statuses).toContain("saving");
    expect(statuses).toContain("saved");
  });
});

