import { getCurrentUser } from "@/lib/current-user";
import { reportByCategory, summarizeInclusive } from "@/lib/db";
import { json, options } from "@/lib/http";
import { isValidDate } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Responde ao preflight CORS.
 */
export function OPTIONS(request: Request) {
  return options(request);
}

/**
 * Resume entradas e saídas do período, no total e por categoria.
 */
export function GET(request: Request) {
  const user = getCurrentUser(request);
  if (!user) {
    return json(request, { error: "Sessão inválida. Entre novamente." }, 401);
  }

  const params = new URL(request.url).searchParams;
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  if (!isValidDate(from) || !isValidDate(to)) {
    return json(request, { error: "Informe um intervalo de datas válido." }, 400);
  }
  if (from > to) {
    return json(
      request,
      { error: "A data inicial não pode ser maior que a data final." },
      400,
    );
  }

  const summary = summarizeInclusive(user.id, from, to);
  return json(request, {
    from,
    to,
    summary,
    byCategory: reportByCategory(user.id, from, to),
  });
}
