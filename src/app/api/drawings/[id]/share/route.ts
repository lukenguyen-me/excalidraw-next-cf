import { errorJson, json, requireAuth, type RouteContext, validateUuid } from "@/server/api/http";

export const runtime = "edge";

type ShareRouteContext = RouteContext;

async function getId(context: ShareRouteContext): Promise<string> {
  return (await context.params as { id: string }).id;
}

export async function POST(request: Request, context: ShareRouteContext) {
  const api = await requireAuth(request);

  if (api instanceof Response) {
    return api;
  }

  const id = await getId(context);

  if (!validateUuid(id)) {
    return errorJson(400, "VALIDATION_ERROR", "Drawing ID must be a UUID");
  }

  const updated = await api.storage.metadata.update(id, {
    share_token: crypto.randomUUID(),
    updated_at: new Date().toISOString(),
  });

  if (!updated) {
    return errorJson(404, "NOT_FOUND", "Drawing not found");
  }

  return json({
    id: updated.id,
    name: updated.name,
    share_token: updated.share_token,
    created_at: updated.created_at,
    updated_at: updated.updated_at,
  });
}

export async function DELETE(request: Request, context: ShareRouteContext) {
  const api = await requireAuth(request);

  if (api instanceof Response) {
    return api;
  }

  const id = await getId(context);

  if (!validateUuid(id)) {
    return errorJson(400, "VALIDATION_ERROR", "Drawing ID must be a UUID");
  }

  const updated = await api.storage.metadata.update(id, {
    share_token: null,
    updated_at: new Date().toISOString(),
  });

  if (!updated) {
    return errorJson(404, "NOT_FOUND", "Drawing not found");
  }

  return json({
    id: updated.id,
    name: updated.name,
    share_token: updated.share_token,
    created_at: updated.created_at,
    updated_at: updated.updated_at,
  });
}
