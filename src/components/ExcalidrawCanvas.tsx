"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

import type { DrawingScene } from "@/lib/drawings/types";

type ExcalidrawComponentProps = {
  initialData: {
    elements: readonly unknown[];
    appState: Record<string, unknown>;
    files: Record<string, unknown>;
  };
  onChange?: (
    elements: readonly unknown[],
    appState: Record<string, unknown>,
    files: Record<string, unknown>,
  ) => void;
  UIOptions?: {
    canvasActions?: {
      loadScene?: boolean;
    };
  };
};

const Excalidraw = dynamic(
  async () => {
    const excalidrawModule = await import("@excalidraw/excalidraw");
    return excalidrawModule.Excalidraw as ComponentType<ExcalidrawComponentProps>;
  },
  {
    ssr: false,
    loading: () => (
      <div className="canvas-loading">
        <div className="spinner" aria-label="Loading canvas" />
      </div>
    ),
  },
);

type ExcalidrawCanvasProps = {
  initialData: DrawingScene;
  readOnly?: boolean;
  onChange?: (scene: DrawingScene) => void;
};

export function ExcalidrawCanvas({ initialData, readOnly = false, onChange }: ExcalidrawCanvasProps) {
  return (
    <div className="canvas-shell">
      <Excalidraw
        initialData={{
          elements: initialData.elements,
          appState: {
            ...initialData.appState,
            collaborators: new Map(),
            viewModeEnabled: readOnly ? true : initialData.appState.viewModeEnabled,
          },
          files: initialData.files,
        }}
        onChange={
          readOnly
            ? undefined
            : (elements, appState, files) => {
                onChange?.({
                  elements: [...elements],
                  appState,
                  files,
                });
              }
        }
        UIOptions={
          readOnly
            ? {
                canvasActions: {
                  loadScene: false,
                },
              }
            : undefined
        }
      />
    </div>
  );
}
