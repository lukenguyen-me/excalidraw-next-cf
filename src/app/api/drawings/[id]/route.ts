import {
  errorJson,
  isPlainObject,
  json,
  readJsonBody,
  requireAuth,
  type RouteContext,
  validateUuid,
} from "@/server/api/http";

export const runtime = "edge";

type DrawingRouteContext = RouteContext;

async function getId(context: DrawingRouteContext): Promise<string> {
  return (await context.params as { id: string }).id;
}

function validateUpdateBody(body: unknown): { name?: string; data?: Record<string, unknown> } | Response {
  if (!isPlainObject(body)) {
    return errorJson(400, "VALIDATION_ERROR", "Request body must be a JSON object");
  }

  const update: { name?: string; data?: Record<string, unknown> } = {};

  if (body.name !== undefined && body.name !== "") {
    if (typeof body.name !== "string") {
      return errorJson(400, "VALIDATION_ERROR", "Drawing name must be a string");
    }

    const name = body.name.trim();

    if (!name) {
      return errorJson(400, "VALIDATION_ERROR", "Drawing name cannot be blank");
    }

    if (name.length > 255) {
      return errorJson(400, "VALIDATION_ERROR", "Drawing name must be 255 characters or fewer");
    }

    update.name = name;
  }

  if (body.data !== undefined && body.data !== null) {
    if (!isPlainObject(body.data)) {
      return errorJson(400, "VALIDATION_ERROR", "Drawing data must be a JSON object");
    }

    update.data = body.data;
  }

  return update;
}

export async function GET(request: Request, context: DrawingRouteContext) {
  const api = await requireAuth(request);

  if (api instanceof Response) {
    return api;
  }

  const id = await getId(context);

  if (!validateUuid(id)) {
    return errorJson(400, "VALIDATION_ERROR", "Drawing ID must be a UUID");
  }

  let drawing;

  try {
    drawing = await api.storage.get(id);
  } catch {
    return errorJson(500, "INTERNAL_ERROR", "Drawing scene data is missing");
  }

  if (!drawing) {
    return errorJson(404, "NOT_FOUND", "Drawing not found");
  }

  return json(drawing);
}

export async function PUT(request: Request, context: DrawingRouteContext) {
  const api = await requireAuth(request);

  if (api instanceof Response) {
    return api;
  }

  const id = await getId(context);

  if (!validateUuid(id)) {
    return errorJson(400, "VALIDATION_ERROR", "Drawing ID must be a UUID");
  }

  const body = await readJsonBody(request);

  if (body instanceof Response) {
    return body;
  }

  const validated = validateUpdateBody(body);

  if (validated instanceof Response) {
    return validated;
  }

  let updated;

  try {
    updated = await api.storage.update(id, {
      name: validated.name,
      scene_json: validated.data === undefined ? undefined : JSON.stringify(validated.data),
      updated_at: new Date().toISOString(),
    });
  } catch {
    return errorJson(500, "INTERNAL_ERROR", "Drawing scene data is missing");
  }

  if (!updated) {
    return errorJson(404, "NOT_FOUND", "Drawing not found");
  }

  return json(updated);
}

export async function DELETE(request: Request, context: DrawingRouteContext) {
  const api = await requireAuth(request);

  if (api instanceof Response) {
    return api;
  }

  const id = await getId(context);

  if (!validateUuid(id)) {
    return errorJson(400, "VALIDATION_ERROR", "Drawing ID must be a UUID");
  }

  await api.storage.delete(id);

  return json({ deleted: true });
}
