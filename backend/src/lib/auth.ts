import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type TokenPayload = {
  sub: string;
  email: string;
  name: string;
  exp: number;
};

/**
 * Lê o segredo usado para assinar os tokens de sessão.
 * @returns Segredo configurado ou um valor apenas para desenvolvimento local.
 */
function getSecret(): string {
  return process.env.JWT_SECRET || "dev-financas-mvp-secret";
}

/**
 * Gera o hash da senha com salt aleatório.
 * @param password Senha em texto puro.
 * @returns Texto no formato salt:hash, pronto para gravar no banco.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

/**
 * Compara uma senha informada com o hash armazenado.
 * @param password Senha em texto puro.
 * @param stored Hash no formato salt:hash.
 * @returns Verdadeiro quando a senha confere.
 */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;

  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  const storedBuffer = Buffer.from(hash, "hex");
  if (derived.length !== storedBuffer.length) return false;
  return timingSafeEqual(derived, storedBuffer);
}

/**
 * Assina um token de sessão com validade de 7 dias.
 * @param payload Identidade do usuário autenticado.
 * @returns Token no formato header.payload.assinatura.
 */
export function signToken(payload: {
  sub: string;
  email: string;
  name: string;
}): string {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + TOKEN_TTL_MS }),
  ).toString("base64url");
  const data = `${header}.${body}`;
  const signature = createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${signature}`;
}

/**
 * Valida a assinatura e a expiração de um token de sessão.
 * @param token Token enviado pelo cliente.
 * @returns Dados do usuário ou null quando o token é inválido ou expirou.
 */
export function verifyToken(token: string): TokenPayload | null {
  const [header, body, signature] = token.split(".");
  if (!header || !body || !signature) return null;

  const data = `${header}.${body}`;
  const expected = createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");

  const givenBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    givenBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(givenBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as TokenPayload;
    if (!payload.sub || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Extrai o token Bearer do cabeçalho Authorization.
 * @param request Requisição HTTP.
 * @returns Token ou null quando o cabeçalho não foi enviado.
 */
export function readBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token || null;
}
