"use client";

import { Check, Copy, Link2, ShieldOff, X } from "lucide-react";
import { useMemo, useState } from "react";

import type { Drawing } from "@/lib/drawings/types";

type ShareDialogProps = {
  drawing: Drawing;
  open: boolean;
  onClose: () => void;
  onGenerate: () => Promise<Drawing>;
  onRevoke: () => Promise<Drawing>;
};

export function ShareDialog({ drawing, open, onClose, onGenerate, onRevoke }: ShareDialogProps) {
  const [busy, setBusy] = useState<"generate" | "revoke" | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const shareUrl = useMemo(() => {
    if (!drawing.share_token || typeof window === "undefined") {
      return "";
    }

    return `${window.location.origin}/share/${drawing.share_token}`;
  }, [drawing.share_token]);

  if (!open) {
    return null;
  }

  async function run(action: "generate" | "revoke", callback: () => Promise<Drawing>) {
    setBusy(action);
    setError("");

    try {
      await callback();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Share action failed.");
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    if (!shareUrl) {
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Could not copy the share link.");
    }
  }

  return (
    <div className="modal-screen" role="presentation">
      <section className="dialog-panel" role="dialog" aria-modal="true" aria-label="Share drawing">
        <div className="dialog-header">
          <div>
            <p className="eyebrow">Share</p>
            <h2>{drawing.name}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {drawing.share_token ? (
          <div className="share-row">
            <div className="share-url" title={shareUrl}>{shareUrl}</div>
            <button className="tool-button" type="button" onClick={copyLink}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        ) : (
          <p className="muted">Create a public view-only link for this drawing.</p>
        )}

        {error && <p className="form-error">{error}</p>}

        <div className="dialog-actions">
          {drawing.share_token ? (
            <button
              className="danger-button"
              type="button"
              disabled={busy !== null}
              onClick={() => {
                if (window.confirm("Revoke this share link? Anyone with the old link will lose access.")) {
                  void run("revoke", onRevoke);
                }
              }}
            >
              <ShieldOff size={16} />
              {busy === "revoke" ? "Revoking..." : "Revoke link"}
            </button>
          ) : (
            <button
              className="primary-button"
              type="button"
              disabled={busy !== null}
              onClick={() => void run("generate", onGenerate)}
            >
              <Link2 size={16} />
              {busy === "generate" ? "Generating..." : "Generate link"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

