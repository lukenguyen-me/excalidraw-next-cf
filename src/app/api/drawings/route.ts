import {
  errorJson,
  isPlainObject,
  json,
  parsePageParam,
  readJsonBody,
  requireAuth,
  toMetadataResponse,
} from "@/server/api/http";

export const runtime = "edge";

function validateCreateBody(body: unknown): { name: string; data: Record<string, unknown> } | Response {
  if (!isPlainObject(body)) {
    return errorJson(400, "VALIDATION_ERROR", "Request body must be a JSON object");
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!name) {
    return errorJson(400, "VALIDATION_ERROR", "Drawing name is required");
  }

  if (name.length > 255) {
    return errorJson(400, "VALIDATION_ERROR", "Drawing name must be 255 characters or fewer");
  }

  if (!isPlainObject(body.data)) {
    return errorJson(400, "VALIDATION_ERROR", "Drawing data must be a JSON object");
  }

  return { name, data: body.data };
}

export async function GET(request: Request) {
  const context = await requireAuth(request);

  if (context instanceof Response) {
    return context;
  }

  const url = new URL(request.url);
  const limit = parsePageParam(url.searchParams.get("limit"), 100, 100);
  const offset = parsePageParam(url.searchParams.get("offset"), 0, Number.MAX_SAFE_INTEGER);
  const [drawings, total] = await Promise.all([
    context.storage.metadata.list({ limit, offset }),
    context.storage.metadata.count(),
  ]);

  return json({
    drawings: drawings.map(toMetadataResponse),
    total,
    limit,
    offset,
  });
}

export async function POST(request: Request) {
  const context = await requireAuth(request);

  if (context instanceof Response) {
    return context;
  }

  const body = await readJsonBody(request);

  if (body instanceof Response) {
    return body;
  }

  const validated = validateCreateBody(body);

  if (validated instanceof Response) {
    return validated;
  }

  const now = new Date().toISOString();
  const created = await context.storage.create({
    id: crypto.randomUUID(),
    name: validated.name,
    slug: "",
    share_token: null,
    scene_json: JSON.stringify(validated.data),
    created_at: now,
    updated_at: now,
  });

  return json(
    {
      id: created.id,
      name: created.name,
      data: validated.data,
      share_token: created.share_token,
      created_at: created.created_at,
      updated_at: created.updated_at,
    },
    { status: 201 },
  );
}
