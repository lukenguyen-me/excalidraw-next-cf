import type { DrawingScene } from "./types";

export const emptyScene: DrawingScene = {
  elements: [],
  appState: {},
  files: {},
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeScene(data: unknown): DrawingScene {
  if (!isRecord(data)) {
    return emptyScene;
  }

  return {
    elements: Array.isArray(data.elements) ? data.elements : [],
    appState: isRecord(data.appState) ? data.appState : {},
    files: isRecord(data.files) ? data.files : {},
  };
}

export function sceneToPayload(scene: DrawingScene): Record<string, unknown> {
  return {
    elements: scene.elements,
    appState: scene.appState,
    files: scene.files,
  };
}

