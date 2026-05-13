import { createDrawingMetadataRepository } from "./metadata-repository";
import { createR2SceneStore, sceneKey } from "./scene-store";
import type { DrawingMetadata } from "./types";

export type CreateDrawingStorageInput = Omit<DrawingMetadata, "r2_key" | "data_bytes"> & {
  scene_json: string;
};

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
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
