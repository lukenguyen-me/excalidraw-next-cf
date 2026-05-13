import { json, requireAuth } from "@/server/api/http";

export const runtime = "edge";

export async function GET(request: Request) {
  const context = await requireAuth(request);

  if (context instanceof Response) {
    return context;
  }

  return json({ authenticated: true });
}
