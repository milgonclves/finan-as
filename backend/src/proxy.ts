import { NextResponse, type NextRequest } from "next/server";

const ALLOWED_ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

/**
 * Libera o frontend local para chamar a API, inclusive no preflight.
 * @param request Requisição recebida pelo backend.
 * @returns Resposta com os cabeçalhos de CORS.
 */
export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allow =
    origin && ALLOWED_ORIGINS.has(origin) ? origin : "http://localhost:3000";
  const headers = {
    "Access-Control-Allow-Origin": allow,
    Vary: "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };

  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers });
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
