import { getCloudflareContext } from "@opennextjs/cloudflare";

import { createDrawingStorage } from "@/server/drawings/storage";
import type { DrawingMetadata } from "@/server/drawings/types";

type ApiErrorCode =
  | "AUTH_REQUIRED"
  | "INVALID_AUTH_FORMAT"
  | "INVALID_ACCESS_KEY"
  | "SERVER_CONFIG_ERROR"
  | "INTERNAL_ERROR"
  | "VALIDATION_ERROR"
  | "NOT_FOUND";

export type ApiBindings = Cloudflare.Env & {
  ACCESS_KEY?: string;
};

export type ApiContext = {
  storage: ReturnType<typeof createDrawingStorage>;
  accessKey: string;
};

export type RouteContext = {
  params: Promise<unknown>;
};

export function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, init);
}

export function errorJson(status: number, code: ApiErrorCode, message: string): Response {
  return json({ error: message, message, code }, { status });
}

export async function getApiBindings(): Promise<ApiBindings> {
  const { env } = await getCloudflareContext({ async: true });

  return env as ApiBindings;
}

export function getAccessKey(bindings: ApiBindings): string | Response {
  const accessKey = bindings.ACCESS_KEY?.trim();

  if (!accessKey) {
    return errorJson(500, "SERVER_CONFIG_ERROR", "ACCESS_KEY is not configured");
  }

  return accessKey;
}

export async function getApiContext(): Promise<ApiContext | Response> {
  const bindings = await getApiBindings();
  const accessKey = getAccessKey(bindings);

  if (accessKey instanceof Response) {
    return accessKey;
  }

  return {
    storage: createDrawingStorage(bindings.DB, bindings.SCENES_BUCKET),
    accessKey,
  };
}

export function getApiContextFromBindings(bindings: ApiBindings, accessKey: string): ApiContext {
  return {
    storage: createDrawingStorage(bindings.DB, bindings.SCENES_BUCKET),
    accessKey,
  };
}

export function authenticate(request: Request, accessKey: string): Response | null {
  const authorization = request.headers.get("authorization");

  if (!authorization) {
    return errorJson(401, "AUTH_REQUIRED", "Authorization header is required");
  }

  const parts = authorization.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    return errorJson(401, "INVALID_AUTH_FORMAT", "Authorization header must use Bearer format");
  }

  if (parts[1] !== accessKey) {
    return errorJson(401, "INVALID_ACCESS_KEY", "Invalid access key");
  }

  return null;
}

export async function requireAuth(request: Request): Promise<ApiContext | Response> {
  const bindings = await getApiBindings();
  const accessKey = getAccessKey(bindings);

  if (accessKey instanceof Response) {
    return accessKey;
  }

  const authError = authenticate(request, accessKey);

  return authError ?? getApiContextFromBindings(bindings, accessKey);
}

export async function readJsonBody(request: Request): Promise<unknown | Response> {
  try {
    return await request.json();
  } catch {
    return errorJson(400, "VALIDATION_ERROR", "Request body must be valid JSON");
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function toMetadataResponse(row: DrawingMetadata) {
  return {
    id: row.id,
    name: row.name,
    share_token: row.share_token,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function slugFromName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parsePageParam(value: string | null, fallback: number, max: number): number {
  if (value === null) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return fallback;
  }

  return Math.min(parsed, max);
}
