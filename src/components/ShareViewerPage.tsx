"use client";

import { Check, Eye, TriangleAlert } from "lucide-react";
import { use, useEffect, useState } from "react";

import { ExcalidrawCanvas } from "@/components/ExcalidrawCanvas";
import { drawingsApi } from "@/lib/drawings/api";
import { normalizeScene } from "@/lib/drawings/scene";
import type { Drawing, DrawingScene } from "@/lib/drawings/types";

type ShareViewerPageProps = {
  params: Promise<{ token: string }>;
};

export function ShareViewerPage({ params }: ShareViewerPageProps) {
  const { token } = use(params);
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const [scene, setScene] = useState<DrawingScene | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadPublicDrawing() {
      setLoading(true);
      setError("");

      try {
        const loaded = await drawingsApi.getPublic(token);

        if (!cancelled) {
          setDrawing(loaded);
          setScene(normalizeScene(loaded.data));
        }
      } catch {
        if (!cancelled) {
          setError("This shared drawing does not exist or is no longer available.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPublicDrawing();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main className="editor-page">
      <header className="editor-header">
        <div className="view-only-badge">
          <Eye size={14} />
          View only
        </div>
        <div className="editor-title">
          <h1>{drawing?.name ?? "Shared drawing"}</h1>
        </div>
        <div className="status-pill">
          <Check size={14} />
          {loading ? "Loading" : "Ready"}
        </div>
      </header>

      <section className="editor-canvas">
        {error ? (
          <div className="not-found-state">
            <TriangleAlert size={42} />
            <h2>Drawing not found</h2>
            <p>{error}</p>
          </div>
        ) : scene ? (
          <ExcalidrawCanvas key={drawing?.id ?? token} initialData={scene} readOnly />
        ) : (
          <div className="canvas-loading">
            <div className="spinner" aria-label="Loading shared drawing" />
          </div>
        )}
      </section>
    </main>
  );
}
