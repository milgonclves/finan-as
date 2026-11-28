export const TOKEN_KEY = "financas_token";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export type User = {
  id: string;
  name: string;
  email: string;
};

export type Category = {
  id: string;
  name: string;
};

export type TransactionType = "entrada" | "saida";

export type Transaction = {
  id: string;
  description: string;
  type: TransactionType;
  amount: number;
  date: string;
  categoryId: string;
  categoryName: string;
};

export type Summary = {
  income: number;
  expense: number;
  balance: number;
};

export type CategoryReport = {
  category: string;
  income: number;
  expense: number;
};

export type Report = {
  from: string;
  to: string;
  summary: Summary;
  byCategory: CategoryReport[];
};

export class ApiError extends Error {
  status: number;

  /**
   * Erro de API com a mensagem pronta para exibir na tela.
   * @param message Texto vindo do backend ou uma mensagem genérica.
   * @param status Código HTTP.
   */
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  auth?: boolean;
};

/**
 * Lê o token de sessão salvo no navegador.
 * @returns Token ou null quando não há sessão.
 */
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Grava ou remove o token de sessão.
 * @param token Token recebido no login ou cadastro. Null encerra a sessão.
 */
export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/**
 * Chama a API do backend e devolve o JSON tipado.
 * @param path Caminho começando com /api.
 * @param options Método, corpo e se a chamada exige sessão.
 * @returns Corpo JSON da resposta.
 */
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.auth !== false) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Não foi possível conectar ao servidor. Verifique se a API está rodando.",
      0,
    );
  }

  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;

  if (!response.ok) {
    throw new ApiError(data?.error || "Não foi possível concluir a operação.", response.status);
  }

  return data as T;
}

/**
 * Cria a conta e inicia a sessão.
 * @param input Nome, e-mail e senha.
 * @returns Usuário criado e o token da sessão.
 */
export function register(input: { name: string; email: string; password: string }) {
  return request<{ token: string; user: User }>("/api/auth/register", {
    method: "POST",
    body: input,
    auth: false,
  });
}

/**
 * Entra com e-mail e senha.
 * @param input Credenciais.
 * @returns Usuário autenticado e o token da sessão.
 */
export function login(input: { email: string; password: string }) {
  return request<{ token: string; user: User }>("/api/auth/login", {
    method: "POST",
    body: input,
    auth: false,
  });
}

/**
 * Recupera o usuário da sessão salva.
 * @returns Usuário autenticado.
 */
export function me() {
  return request<{ user: User }>("/api/auth/me");
}

/**
 * Lista as categorias do usuário.
 * @returns Categorias em ordem alfabética.
 */
export function listCategories() {
  return request<{ categories: Category[] }>("/api/categories");
}

/**
 * Busca movimentações e saldo de um mês.
 * @param month Mês no formato YYYY-MM.
 * @returns Lista e resumo calculados no backend.
 */
export function listTransactions(month: string) {
  return request<{ transactions: Transaction[]; summary: Summary }>(
    `/api/transactions?month=${encodeURIComponent(month)}`,
  );
}

/**
 * Salva uma movimentação.
 * @param input Descrição, tipo, valor, data e categoria existente ou nova.
 * @returns Movimentação criada.
 */
export function createTransaction(input: {
  description: string;
  type: TransactionType;
  amount: number;
  date: string;
  categoryId?: string;
  newCategoryName?: string;
}) {
  return request<{ transaction: Transaction }>("/api/transactions", {
    method: "POST",
    body: input,
  });
}

/**
 * Busca o relatório de um intervalo de datas.
 * @param from Data inicial YYYY-MM-DD.
 * @param to Data final YYYY-MM-DD.
 * @returns Totais gerais e totais por categoria.
 */
export function getReport(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return request<Report>(`/api/reports?${params.toString()}`);
}
