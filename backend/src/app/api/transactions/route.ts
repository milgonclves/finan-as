import { getCurrentUser } from "@/lib/current-user";
import {
  createCategory,
  findCategoryById,
  insertTransaction,
  listTransactions,
  summarize,
  type TransactionType,
} from "@/lib/db";
import { json, options, readJson } from "@/lib/http";
import { isValidDate, isValidMonth, monthBounds, toCents } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TransactionBody = {
  description?: string;
  type?: string;
  amount?: number;
  categoryId?: string;
  newCategoryName?: string;
  date?: string;
};

/**
 * Responde ao preflight CORS.
 */
export function OPTIONS(request: Request) {
  return options(request);
}

/**
 * Lista movimentações e o saldo do mês pedido.
 */
export function GET(request: Request) {
  const user = getCurrentUser(request);
  if (!user) {
    return json(request, { error: "Sessão inválida. Entre novamente." }, 401);
  }

  const month = new URL(request.url).searchParams.get("month") ?? "";
  if (!isValidMonth(month)) {
    return json(request, { error: "Selecione um mês válido." }, 400);
  }

  const { from, until } = monthBounds(month);
  return json(request, {
    transactions: listTransactions(user.id, from, until),
    summary: summarize(user.id, from, until),
  });
}

/**
 * Salva uma entrada ou saída do usuário autenticado.
 */
export async function POST(request: Request) {
  const user = getCurrentUser(request);
  if (!user) {
    return json(request, { error: "Sessão inválida. Entre novamente." }, 401);
  }

  const body = await readJson<TransactionBody>(request);
  const description = body?.description?.trim() ?? "";
  const type = body?.type;
  const date = body?.date ?? "";
  const newCategoryName = body?.newCategoryName?.trim() ?? "";
  const amountCents = toCents(body?.amount);

  if (description.length < 2 || description.length > 120) {
    return json(
      request,
      { error: "A descrição precisa ter entre 2 e 120 caracteres." },
      400,
    );
  }
  if (type !== "entrada" && type !== "saida") {
    return json(request, { error: "Selecione entrada ou saída." }, 400);
  }
  if (amountCents === null) {
    return json(
      request,
      { error: "Informe um valor maior que zero, com até 2 casas decimais." },
      400,
    );
  }
  if (!isValidDate(date)) {
    return json(request, { error: "Informe uma data válida." }, 400);
  }

  const category = resolveCategory(user.id, body?.categoryId, newCategoryName);
  if ("error" in category) {
    return json(request, { error: category.error }, 400);
  }

  const transaction = insertTransaction({
    userId: user.id,
    category: category.value,
    description,
    type: type as TransactionType,
    amountCents,
    date,
  });

  return json(request, { transaction }, 201);
}

/**
 * Resolve a categoria da movimentação, criando uma nova quando o nome foi informado.
 * @param userId Dono das categorias.
 * @param categoryId Categoria escolhida no select.
 * @param newCategoryName Nome de uma categoria nova, se houver.
 * @returns A categoria usada ou uma mensagem de erro.
 */
function resolveCategory(
  userId: string,
  categoryId: string | undefined,
  newCategoryName: string,
): { value: { id: string; name: string } } | { error: string } {
  if (newCategoryName) {
    if (newCategoryName.length < 2 || newCategoryName.length > 40) {
      return { error: "A nova categoria precisa ter entre 2 e 40 caracteres." };
    }
    return { value: createCategory(userId, newCategoryName) };
  }

  if (!categoryId) {
    return { error: "Selecione uma categoria ou crie uma nova." };
  }

  const category = findCategoryById(userId, categoryId);
  if (!category) {
    return { error: "A categoria selecionada não foi encontrada." };
  }
  return { value: category };
}
