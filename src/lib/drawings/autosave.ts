import type { DrawingScene } from "./types";

export type AutosaveStatus = "idle" | "saving" | "saved" | "error";

export type DebouncedAutosaveOptions = {
  delayMs: number;
  save: (scene: DrawingScene) => Promise<void>;
  onStatus?: (status: AutosaveStatus) => void;
};

export type DebouncedAutosave = {
  schedule: (scene: DrawingScene) => void;
  flush: () => Promise<void>;
  cancel: () => void;
};

export function createDebouncedAutosave(options: DebouncedAutosaveOptions): DebouncedAutosave {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingScene: DrawingScene | null = null;

  async function runSave(scene: DrawingScene) {
    options.onStatus?.("saving");

    try {
      await options.save(scene);
      options.onStatus?.("saved");
    } catch {
      options.onStatus?.("error");
    }
  }

  return {
    schedule(scene) {
      pendingScene = scene;

      if (timer) {
        clearTimeout(timer);
      }

      options.onStatus?.("saving");
      timer = setTimeout(() => {
        const sceneToSave = pendingScene;
        timer = null;
        pendingScene = null;

        if (sceneToSave) {
          void runSave(sceneToSave);
        }
      }, options.delayMs);
    },

    async flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      const sceneToSave = pendingScene;
      pendingScene = null;

      if (sceneToSave) {
        await runSave(sceneToSave);
      }
    },

    cancel() {
      if (timer) {
        clearTimeout(timer);
      }

      timer = null;
      pendingScene = null;
      options.onStatus?.("idle");
    },
  };
}

