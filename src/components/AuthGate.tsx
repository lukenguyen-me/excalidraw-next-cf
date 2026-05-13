"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

import {
  AUTH_REQUIRED_EVENT,
  clearStoredAccessKey,
  getStoredAccessKey,
  setStoredAccessKey,
  validateAccessKey,
} from "@/lib/drawings/auth";

type AuthGateProps = {
  children: React.ReactNode;
};

export function AuthGate({ children }: AuthGateProps) {
  const pathname = usePathname();
  const isPublicRoute = useMemo(() => pathname?.startsWith("/share/") ?? false, [pathname]);
  const [checked, setChecked] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      if (isPublicRoute) {
        setShowModal(false);
        setChecked(true);
        return;
      }

      setShowModal(!getStoredAccessKey());
      setChecked(true);
    });
  }, [isPublicRoute]);

  useEffect(() => {
    function handleAuthRequired() {
      if (!isPublicRoute) {
        setShowModal(true);
      }
    }

    window.addEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired);

    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired);
  }, [isPublicRoute]);

  const handleSuccess = useCallback((accessKey: string) => {
    setStoredAccessKey(accessKey);
    setShowModal(false);
  }, []);

  const handleSignOut = useCallback(() => {
    clearStoredAccessKey();
    setShowModal(true);
  }, []);

  if (!checked) {
    return (
      <div className="app-loading">
        <div className="spinner" aria-label="Loading" />
      </div>
    );
  }

  return (
    <>
      {!showModal && children}
      {showModal && <AuthModal onSuccess={handleSuccess} />}
      {!isPublicRoute && !showModal && (
        <button className="sign-out-button" type="button" onClick={handleSignOut}>
          Sign out
        </button>
      )}
    </>
  );
}

function AuthModal({ onSuccess }: { onSuccess: (accessKey: string) => void }) {
  const [accessKey, setAccessKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = accessKey.trim();

    if (!trimmed) {
      setError("Enter an access key.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await validateAccessKey(trimmed);
      onSuccess(trimmed);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Invalid access key.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-screen" role="presentation">
      <form className="auth-modal" onSubmit={handleSubmit}>
        <div>
          <p className="eyebrow">Private workspace</p>
          <h1>Access key required</h1>
          <p className="muted">Enter your access key to open and manage drawings.</p>
        </div>
        <label>
          <span>Access key</span>
          <input
            autoFocus
            type="password"
            value={accessKey}
            disabled={loading}
            onChange={(event) => setAccessKey(event.target.value)}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="primary-button" type="submit" disabled={loading}>
          {loading ? "Validating..." : "Continue"}
        </button>
      </form>
    </div>
  );
}
