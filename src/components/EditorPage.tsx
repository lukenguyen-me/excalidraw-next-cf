"use client";

import { ArrowLeft, Check, Loader2, Share2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ExcalidrawCanvas } from "@/components/ExcalidrawCanvas";
import { ShareDialog } from "@/components/ShareDialog";
import { drawingsApi } from "@/lib/drawings/api";
import {
  createDebouncedAutosave,
  type AutosaveStatus,
  type DebouncedAutosave,
} from "@/lib/drawings/autosave";
import { normalizeScene, sceneToPayload } from "@/lib/drawings/scene";
import type { Drawing, DrawingScene } from "@/lib/drawings/types";

type EditorPageProps = {
  params: Promise<{ id: string }>;
};

export function EditorPage({ params }: EditorPageProps) {
  const { id } = use(params);
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const [scene, setScene] = useState<DrawingScene | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>("idle");
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const autosaveRef = useRef<DebouncedAutosave | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDrawing() {
      setLoading(true);
      setError("");

      try {
        const loaded = await drawingsApi.get(id);

        if (!cancelled) {
          setDrawing(loaded);
          setScene(normalizeScene(loaded.data));
          setNameValue(loaded.name);
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Could not load drawing.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDrawing();

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    autosaveRef.current = createDebouncedAutosave({
      delayMs: 1000,
      onStatus: setAutosaveStatus,
      save: async (nextScene) => {
        const updated = await drawingsApi.update(id, { data: sceneToPayload(nextScene) });
        setDrawing(updated);
      },
    });

    return () => {
      void autosaveRef.current?.flush();
      autosaveRef.current = null;
    };
  }, [id]);

  const statusLabel = useMemo(() => {
    if (loading) {
      return { icon: <Loader2 className="spin" size={14} />, text: "Loading" };
    }

    if (autosaveStatus === "saving") {
      return { icon: <Loader2 className="spin" size={14} />, text: "Saving" };
    }

    if (autosaveStatus === "error") {
      return { icon: <TriangleAlert size={14} />, text: "Save failed" };
    }

    return { icon: <Check size={14} />, text: "Ready" };
  }, [autosaveStatus, loading]);

  async function saveName() {
    const nextName = nameValue.trim();

    if (!drawing || !nextName) {
      return;
    }

    try {
      const updated = await drawingsApi.update(id, { name: nextName });
      setDrawing((current) => current ? { ...current, name: updated.name, updated_at: updated.updated_at } : current);
      setEditingName(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not rename drawing.");
    }
  }

  const handleSceneChange = useCallback((nextScene: DrawingScene) => {
    autosaveRef.current?.schedule(nextScene);
  }, []);

  return (
    <main className="editor-page">
      <header className="editor-header">
        <Link href="/" className="tool-button">
          <ArrowLeft size={16} />
          Back
        </Link>

        <div className="editor-title">
          {loading ? (
            <div className="skeleton-title" />
          ) : editingName ? (
            <input
              className="title-input"
              value={nameValue}
              autoFocus
              onChange={(event) => setNameValue(event.target.value)}
              onBlur={() => void saveName()}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  void saveName();
                }

                if (event.key === "Escape") {
                  setEditingName(false);
                  setNameValue(drawing?.name ?? "");
                }
              }}
            />
          ) : (
            <button className="title-button" type="button" onClick={() => setEditingName(true)}>
              {drawing?.name ?? "Drawing"}
            </button>
          )}
        </div>

        <div className="editor-tools">
          {drawing && (
            <button className="tool-button" type="button" onClick={() => setShareOpen(true)}>
              <Share2 size={16} />
              Share
            </button>
          )}
          <div className={`status-pill status-${autosaveStatus}`}>
            {statusLabel.icon}
            {statusLabel.text}
          </div>
        </div>
      </header>

      {error && <div className="editor-error">{error}</div>}

      <section className="editor-canvas">
        {scene ? (
          <ExcalidrawCanvas key={id} initialData={scene} onChange={handleSceneChange} />
        ) : (
          <div className="canvas-loading">
            <div className="spinner" aria-label="Loading drawing" />
          </div>
        )}
      </section>

      {drawing && (
        <ShareDialog
          drawing={drawing}
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          onGenerate={async () => {
            const updated = await drawingsApi.generateShareToken(id);
            setDrawing((current) => current ? { ...current, ...updated } : updated);
            return updated;
          }}
          onRevoke={async () => {
            const updated = await drawingsApi.revokeShareToken(id);
            setDrawing((current) => current ? { ...current, share_token: updated.share_token, updated_at: updated.updated_at } : updated);
            return updated;
          }}
        />
      )}
    </main>
  );
}
