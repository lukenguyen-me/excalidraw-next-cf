"use client";

import { Copy, Edit3, ExternalLink, FilePlus2, Plus, Share2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { drawingsApi } from "@/lib/drawings/api";
import { emptyScene } from "@/lib/drawings/scene";
import { sortDrawings, type SortDirection, type SortField } from "@/lib/drawings/sort";
import type { DrawingMetadata } from "@/lib/drawings/types";

export function DrawingListPage() {
  const [drawings, setDrawings] = useState<DrawingMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [sortField, setSortField] = useState<SortField>("updated_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const sortedDrawings = useMemo(
    () => sortDrawings(drawings, sortField, sortDirection),
    [drawings, sortDirection, sortField],
  );

  async function loadDrawings() {
    setLoading(true);
    setError("");

    try {
      const response = await drawingsApi.list({ limit: 100, offset: 0 });
      setDrawings(response.drawings);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load drawings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => void loadDrawings());
  }, []);

  function toggleSort(field: SortField) {
    if (field === sortField) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }

    setSortField(field);
    setSortDirection(field === "name" ? "asc" : "desc");
  }

  async function createDrawing() {
    setBusy("create");
    setError("");

    try {
      const created = await drawingsApi.create({ name: "Untitled Drawing", data: emptyScene });
      window.location.href = `/drawing/${created.id}`;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create drawing.");
    } finally {
      setBusy(null);
    }
  }

  async function saveRename(id: string) {
    const name = editingName.trim();

    if (!name) {
      return;
    }

    setBusy(id);

    try {
      const updated = await drawingsApi.update(id, { name });
      setDrawings((current) =>
        current.map((drawing) =>
          drawing.id === id
            ? {
                ...drawing,
                name: updated.name,
                updated_at: updated.updated_at,
              }
            : drawing,
        ),
      );
      setEditingId(null);
      setEditingName("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not rename drawing.");
    } finally {
      setBusy(null);
    }
  }

  async function duplicateDrawing(id: string) {
    setBusy(id);
    setError("");

    try {
      const original = await drawingsApi.get(id);
      const duplicate = await drawingsApi.create({
        name: `${original.name} - Copy`,
        data: original.data,
      });
      setDrawings((current) => [duplicate, ...current]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not duplicate drawing.");
    } finally {
      setBusy(null);
    }
  }

  async function deleteDrawing(id: string) {
    if (!window.confirm("Delete this drawing?")) {
      return;
    }

    setBusy(id);
    setError("");

    try {
      await drawingsApi.delete(id);
      setDrawings((current) => current.filter((drawing) => drawing.id !== id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete drawing.");
    } finally {
      setBusy(null);
    }
  }

  async function copyShareUrl(token: string) {
    await navigator.clipboard.writeText(`${window.location.origin}/share/${token}`);
  }

  return (
    <main className="list-page">
      <header className="list-header">
        <div>
          <p className="eyebrow">Personal Excalidraw</p>
          <h1>My Drawings</h1>
        </div>
        <button className="primary-button" type="button" disabled={busy === "create"} onClick={() => void createDrawing()}>
          <Plus size={18} />
          {busy === "create" ? "Creating..." : "New"}
        </button>
      </header>

      {error && (
        <div className="notice error-notice">
          <span>{error}</span>
          <button type="button" onClick={() => void loadDrawings()}>Retry</button>
        </div>
      )}

      {loading ? (
        <div className="table-empty">
          <div className="spinner" aria-label="Loading drawings" />
        </div>
      ) : drawings.length === 0 ? (
        <section className="empty-state">
          <FilePlus2 size={34} />
          <h2>No drawings yet</h2>
          <button className="primary-button" type="button" onClick={() => void createDrawing()}>
            <Plus size={18} />
            Create first drawing
          </button>
        </section>
      ) : (
        <section className="table-wrap">
          <table>
            <thead>
              <tr>
                <SortableHeader field="name" activeField={sortField} direction={sortDirection} onSort={toggleSort}>
                  Name
                </SortableHeader>
                <SortableHeader field="created_at" activeField={sortField} direction={sortDirection} onSort={toggleSort}>
                  Created
                </SortableHeader>
                <SortableHeader field="updated_at" activeField={sortField} direction={sortDirection} onSort={toggleSort}>
                  Updated
                </SortableHeader>
                <th className="actions-cell">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedDrawings.map((drawing) => (
                <tr key={drawing.id}>
                  <td className="name-cell">
                    {editingId === drawing.id ? (
                      <input
                        className="inline-input"
                        value={editingName}
                        autoFocus
                        disabled={busy === drawing.id}
                        onChange={(event) => setEditingName(event.target.value)}
                        onBlur={() => void saveRename(drawing.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            void saveRename(drawing.id);
                          }

                          if (event.key === "Escape") {
                            setEditingId(null);
                            setEditingName("");
                          }
                        }}
                      />
                    ) : (
                      <button
                        className="name-button"
                        type="button"
                        onClick={() => {
                          setEditingId(drawing.id);
                          setEditingName(drawing.name);
                        }}
                      >
                        {drawing.name}
                      </button>
                    )}
                  </td>
                  <td>{formatDate(drawing.created_at)}</td>
                  <td>{formatDate(drawing.updated_at)}</td>
                  <td>
                    <div className="row-actions">
                      {drawing.share_token && (
                        <button className="icon-button share" type="button" onClick={() => void copyShareUrl(drawing.share_token!)}>
                          <Share2 size={16} />
                          <span className="sr-only">Copy share link</span>
                        </button>
                      )}
                      <Link className="icon-button info" href={`/drawing/${drawing.id}`}>
                        <ExternalLink size={16} />
                        <span className="sr-only">Open drawing</span>
                      </Link>
                      <button className="icon-button" type="button" onClick={() => {
                        setEditingId(drawing.id);
                        setEditingName(drawing.name);
                      }}>
                        <Edit3 size={16} />
                        <span className="sr-only">Rename drawing</span>
                      </button>
                      <button className="icon-button" type="button" disabled={busy === drawing.id} onClick={() => void duplicateDrawing(drawing.id)}>
                        <Copy size={16} />
                        <span className="sr-only">Duplicate drawing</span>
                      </button>
                      <button className="icon-button danger" type="button" disabled={busy === drawing.id} onClick={() => void deleteDrawing(drawing.id)}>
                        <Trash2 size={16} />
                        <span className="sr-only">Delete drawing</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}

function SortableHeader({
  field,
  activeField,
  direction,
  onSort,
  children,
}: {
  field: SortField;
  activeField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
  children: React.ReactNode;
}) {
  const active = activeField === field;

  return (
    <th>
      <button className="sort-button" type="button" onClick={() => onSort(field)}>
        {children}
        <span aria-hidden="true">{active ? (direction === "asc" ? "↑" : "↓") : "↕"}</span>
      </button>
    </th>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
