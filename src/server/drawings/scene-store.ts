export function sceneKey(id: string): string {
  return `drawings/${id}/scene.json`;
}

export function createR2SceneStore(bucket: R2Bucket) {
  return {
    async put(id: string, sceneJson: string): Promise<string> {
      const key = sceneKey(id);

      await bucket.put(key, sceneJson, {
        httpMetadata: { contentType: "application/json; charset=utf-8" },
      });

      return key;
    },

    async get(id: string): Promise<string | null> {
      const object = await bucket.get(sceneKey(id));

      return object?.text() ?? null;
    },

    async delete(id: string): Promise<void> {
      await bucket.delete(sceneKey(id));
    },
  };
}
