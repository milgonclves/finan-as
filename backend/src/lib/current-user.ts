import { readBearerToken, verifyToken } from "@/lib/auth";
import { findUserById, type PublicUser } from "@/lib/db";

/**
 * Identifica o usuário autenticado a partir do token Bearer.
 * @param request Requisição com o cabeçalho Authorization.
 * @returns Usuário da sessão ou null quando o token falta, é inválido ou o usuário não existe mais.
 */
export function getCurrentUser(request: Request): PublicUser | null {
  const token = readBearerToken(request);
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  return findUserById(payload.sub);
}
