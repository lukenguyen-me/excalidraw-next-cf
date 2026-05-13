import {
  clearStoredAccessKey,
  getStoredAccessKey,
  notifyAuthRequired,
  type StorageLike,
} from "./auth";
import type {
  CreateDrawingRequest,
  Drawing,
  DrawingListResponse,
  UpdateDrawingRequest,
} from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiClientOptions = {
  fetcher?: typeof fetch;
  storage?: StorageLike | null;
  onAuthRequired?: () => void;
};

async function parseError(response: Response): Promise<ApiError> {
  try {
    const body = await response.json() as { message?: string; error?: string; code?: string };
    return new ApiError(body.message ?? body.error ?? "Request failed", response.status, body.code);
  } catch {
    return new ApiError("Request failed", response.status);
  }
}

export class DrawingsApi {
  private readonly fetcher: typeof fetch;
  private readonly storage: StorageLike | null | undefined;
  private readonly onAuthRequired: () => void;

  constructor(options: ApiClientOptions = {}) {
    this.fetcher = options.fetcher ?? globalThis.fetch.bind(globalThis);
    this.storage = options.storage;
    this.onAuthRequired = options.onAuthRequired ?? notifyAuthRequired;
  }

  private async request<T>(path: string, init: RequestInit = {}, authenticated = true): Promise<T> {
    const headers = new Headers(init.headers);

    if (authenticated) {
      const accessKey = getStoredAccessKey(this.storage);

      if (accessKey) {
        headers.set("Authorization", `Bearer ${accessKey}`);
      }
    }

    const response = await this.fetcher(path, {
      ...init,
      headers,
    });

    if (response.status === 401) {
      clearStoredAccessKey(this.storage);
      this.onAuthRequired();
      throw new ApiError("Unauthorized", 401);
    }

    if (!response.ok) {
      throw await parseError(response);
    }

    return response.json() as Promise<T>;
  }

  list(params: { limit?: number; offset?: number } = {}): Promise<DrawingListResponse> {
    const query = new URLSearchParams({
      limit: String(params.limit ?? 100),
      offset: String(params.offset ?? 0),
    });

    return this.request<DrawingListResponse>(`/api/drawings?${query}`);
  }

  get(id: string): Promise<Drawing> {
    return this.request<Drawing>(`/api/drawings/${id}`);
  }

  create(body: CreateDrawingRequest): Promise<Drawing> {
    return this.request<Drawing>("/api/drawings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  update(id: string, body: UpdateDrawingRequest): Promise<Drawing> {
    return this.request<Drawing>(`/api/drawings/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  async delete(id: string): Promise<void> {
    await this.request<{ deleted: true }>(`/api/drawings/${id}`, {
      method: "DELETE",
    });
  }

  generateShareToken(id: string): Promise<Drawing> {
    return this.request<Drawing>(`/api/drawings/${id}/share`, {
      method: "POST",
    });
  }

  revokeShareToken(id: string): Promise<Drawing> {
    return this.request<Drawing>(`/api/drawings/${id}/share`, {
      method: "DELETE",
    });
  }

  getPublic(token: string): Promise<Drawing> {
    return this.request<Drawing>(`/api/public/${token}`, {}, false);
  }
}

export const drawingsApi = new DrawingsApi();
