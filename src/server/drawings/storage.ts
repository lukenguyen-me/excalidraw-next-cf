import { createDrawingMetadataRepository } from "./metadata-repository";
import { createR2SceneStore, sceneKey } from "./scene-store";
import type { DrawingMetadata } from "./types";

export type CreateDrawingStorageInput = Omit<DrawingMetadata, "r2_key" | "data_bytes"> & {
  scene_json: string;
};

export type FullDrawing = Omit<DrawingMetadata, "r2_key" | "data_bytes" | "slug"> & {
  data: unknown;
};

export type UpdateDrawingStorageInput = {
  name?: string;
  scene_json?: string;
  updated_at: string;
};

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

function withData(metadata: DrawingMetadata, sceneJson: string): FullDrawing {
  return {
    id: metadata.id,
    name: metadata.name,
    data: JSON.parse(sceneJson) as unknown,
    share_token: metadata.share_token,
    created_at: metadata.created_at,
    updated_at: metadata.updated_at,
  };
}

export function createDrawingStorage(db: D1Database, bucket: R2Bucket) {
  const metadata = createDrawingMetadataRepository(db);
  const scenes = createR2SceneStore(bucket);

  return {
    metadata,
    scenes,

    async create(input: CreateDrawingStorageInput): Promise<DrawingMetadata> {
      const r2Key = await scenes.put(input.id, input.scene_json);
      const record: DrawingMetadata = {
        id: input.id,
        name: input.name,
        slug: input.slug,
        share_token: input.share_token,
        r2_key: r2Key,
        data_bytes: byteLength(input.scene_json),
        created_at: input.created_at,
        updated_at: input.updated_at,
      };

      try {
        return await metadata.create(record);
      } catch (error) {
        await bucket.delete(sceneKey(input.id)).catch(() => undefined);
        throw error;
      }
    },

    async get(id: string): Promise<FullDrawing | null> {
      const record = await metadata.findById(id);

      if (!record) {
        return null;
      }

      const sceneJson = await scenes.get(id);

      if (sceneJson === null) {
        throw new Error(`Scene JSON is missing for drawing ${id}`);
      }

      return withData(record, sceneJson);
    },

    async getByShareToken(shareToken: string): Promise<FullDrawing | null> {
      const record = await metadata.findByShareToken(shareToken);

      if (!record) {
        return null;
      }

      const sceneJson = await scenes.get(record.id);

      if (sceneJson === null) {
        throw new Error(`Scene JSON is missing for drawing ${record.id}`);
      }

      return withData(record, sceneJson);
    },

    async update(id: string, input: UpdateDrawingStorageInput): Promise<FullDrawing | null> {
      const existing = await metadata.findById(id);

      if (!existing) {
        return null;
      }

      const update: Parameters<typeof metadata.update>[1] = {
        updated_at: input.updated_at,
      };

      if (input.name !== undefined) {
        update.name = input.name;
      }

      if (input.scene_json !== undefined) {
        await scenes.put(id, input.scene_json);
        update.r2_key = sceneKey(id);
        update.data_bytes = byteLength(input.scene_json);
      }

      const updated = await metadata.update(id, update);

      if (!updated) {
        return null;
      }

      const sceneJson = input.scene_json ?? (await scenes.get(id));

      if (sceneJson === null) {
        throw new Error(`Scene JSON is missing for drawing ${id}`);
      }

      return withData(updated, sceneJson);
    },

    async delete(id: string): Promise<boolean> {
      const existing = await metadata.findById(id);

      if (!existing) {
        return false;
      }

      const deleted = await metadata.delete(id);

      if (deleted) {
        await bucket.delete(existing.r2_key);
      }

      return deleted;
    },
  };
}
