"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { useCallback, useMemo } from "react";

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

const emptyCollaborators = new Map();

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

const readOnlyUIOptions = {
  canvasActions: {
    loadScene: false,
  },
};

type ExcalidrawCanvasProps = {
  initialData: DrawingScene;
  readOnly?: boolean;
  onChange?: (scene: DrawingScene) => void;
};

export function ExcalidrawCanvas({ initialData, readOnly = false, onChange }: ExcalidrawCanvasProps) {
  const excalidrawInitialData = useMemo(
    () => ({
      elements: initialData.elements,
      appState: {
        ...initialData.appState,
        collaborators: emptyCollaborators,
        viewModeEnabled: readOnly ? true : initialData.appState.viewModeEnabled,
      },
      files: initialData.files,
    }),
    [initialData, readOnly],
  );

  const handleChange = useCallback(
    (elements: readonly unknown[], appState: Record<string, unknown>, files: Record<string, unknown>) => {
      onChange?.({
        elements: [...elements],
        appState,
        files,
      });
    },
    [onChange],
  );

  return (
    <div className="canvas-shell">
      <Excalidraw
        initialData={excalidrawInitialData}
        onChange={readOnly ? undefined : handleChange}
        UIOptions={readOnly ? readOnlyUIOptions : undefined}
      />
    </div>
  );
}
