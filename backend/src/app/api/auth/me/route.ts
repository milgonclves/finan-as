import { getCurrentUser } from "@/lib/current-user";
import { json, options } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Responde ao preflight CORS.
 */
export function OPTIONS(request: Request) {
  return options(request);
}

/**
 * Devolve o usuário da sessão atual.
 */
export function GET(request: Request) {
  const user = getCurrentUser(request);
  if (!user) {
    return json(request, { error: "Sessão inválida. Entre novamente." }, 401);
  }
  return json(request, { user });
}
