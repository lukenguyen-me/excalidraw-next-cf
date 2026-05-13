import { errorJson, getApiContext, json, type RouteContext, validateUuid } from "@/server/api/http";

export const runtime = "edge";

type PublicRouteContext = RouteContext;

export async function GET(_request: Request, context: PublicRouteContext) {
  const api = await getApiContext();

  if (api instanceof Response) {
    return api;
  }

  const token = (await context.params as { token: string }).token;

  if (!validateUuid(token)) {
    return errorJson(404, "NOT_FOUND", "Shared drawing not found");
  }

  let drawing;

  try {
    drawing = await api.storage.getByShareToken(token);
  } catch {
    return errorJson(500, "INTERNAL_ERROR", "Drawing scene data is missing");
  }

  if (!drawing) {
    return errorJson(404, "NOT_FOUND", "Shared drawing not found");
  }

  return json(drawing);
}
