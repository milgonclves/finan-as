import { NextResponse } from "next/server";

const ALLOWED_ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

/**
 * Monta os cabeçalhos de CORS liberando apenas o frontend local.
 * @param request Requisição recebida, usada para ecoar a origem permitida.
 * @returns Cabeçalhos que o navegador precisa para chamar a API.
 */
export function corsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get("origin");
  const allow =
    origin && ALLOWED_ORIGINS.has(origin) ? origin : "http://localhost:3000";

  return {
    "Access-Control-Allow-Origin": allow,
    Vary: "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };
}

/**
 * Responde JSON já com os cabeçalhos de CORS.
 * @param request Requisição atual.
 * @param body Conteúdo que será serializado.
 * @param status Código HTTP. O padrão é 200.
 * @returns Resposta JSON pronta para o cliente.
 */
export function json(request: Request, body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: corsHeaders(request),
  });
}

/**
 * Responde ao preflight CORS feito pelo navegador.
 * @param request Requisição OPTIONS.
 * @returns Resposta vazia com status 204.
 */
export function options(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(request),
  });
}

/**
 * Lê o corpo JSON da requisição.
 * @param request Requisição com corpo JSON.
 * @returns O objeto enviado ou null quando o corpo é inválido.
 */
export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}
