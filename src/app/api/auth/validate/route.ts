import { authenticate, getAccessKey, getApiBindings, json } from "@/server/api/http";

export async function GET(request: Request) {
  const bindings = await getApiBindings();
  const accessKey = getAccessKey(bindings);

  if (accessKey instanceof Response) {
    return accessKey;
  }

  const authError = authenticate(request, accessKey);

  if (authError) {
    return authError;
  }

  return json({ authenticated: true });
}
