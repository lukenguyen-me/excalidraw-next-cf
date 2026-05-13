export const ACCESS_KEY_STORAGE_KEY = "excalidraw_access_key";
export const AUTH_REQUIRED_EVENT = "auth:required";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function getBrowserStorage(): StorageLike | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

export function getStoredAccessKey(storage: StorageLike | null = getBrowserStorage()): string | null {
  return storage?.getItem(ACCESS_KEY_STORAGE_KEY) ?? null;
}

export function setStoredAccessKey(key: string, storage: StorageLike | null = getBrowserStorage()): void {
  storage?.setItem(ACCESS_KEY_STORAGE_KEY, key);
}

export function clearStoredAccessKey(storage: StorageLike | null = getBrowserStorage()): void {
  storage?.removeItem(ACCESS_KEY_STORAGE_KEY);
}

export function notifyAuthRequired(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_REQUIRED_EVENT));
  }
}

export async function validateAccessKey(accessKey: string): Promise<void> {
  const response = await fetch("/api/auth/validate", {
    headers: {
      Authorization: `Bearer ${accessKey}`,
    },
  });

  if (!response.ok) {
    let message = "Invalid access key";

    try {
      const body = await response.json() as { message?: string; error?: string };
      message = body.message ?? body.error ?? message;
    } catch {
      // Keep the generic validation message when the server body is not JSON.
    }

    throw new Error(message);
  }
}

