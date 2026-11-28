import { getCurrentUser } from "@/lib/current-user";
import { createCategory, listCategories } from "@/lib/db";
import { json, options, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Responde ao preflight CORS.
 */
export function OPTIONS(request: Request) {
  return options(request);
}

/**
 * Lista as categorias do usuário autenticado.
 */
export function GET(request: Request) {
  const user = getCurrentUser(request);
  if (!user) {
    return json(request, { error: "Sessão inválida. Entre novamente." }, 401);
  }
  return json(request, { categories: listCategories(user.id) });
}

/**
 * Cria uma categoria para o usuário autenticado.
 */
export async function POST(request: Request) {
  const user = getCurrentUser(request);
  if (!user) {
    return json(request, { error: "Sessão inválida. Entre novamente." }, 401);
  }

  const body = await readJson<{ name?: string }>(request);
  const name = body?.name?.trim() ?? "";
  if (name.length < 2 || name.length > 40) {
    return json(
      request,
      { error: "A categoria precisa ter entre 2 e 40 caracteres." },
      400,
    );
  }

  return json(request, { category: createCategory(user.id, name) }, 201);
}
