import { signToken, verifyPassword } from "@/lib/auth";
import { findUserByEmail } from "@/lib/db";
import { json, options, readJson } from "@/lib/http";
import { isValidEmail, isValidPassword } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type LoginBody = {
  email?: string;
  password?: string;
};

/**
 * Responde ao preflight CORS.
 */
export function OPTIONS(request: Request) {
  return options(request);
}

/**
 * Autentica o usuário e devolve um token de sessão.
 */
export async function POST(request: Request) {
  const body = await readJson<LoginBody>(request);
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";

  if (!isValidEmail(email)) {
    return json(request, { error: "Informe um e-mail válido." }, 400);
  }
  if (!isValidPassword(password)) {
    return json(
      request,
      { error: "A senha precisa ter no mínimo 6 caracteres." },
      400,
    );
  }

  const user = findUserByEmail(email);
  const passwordMatches = user
    ? await verifyPassword(password, user.passwordHash)
    : false;

  if (!user || !passwordMatches) {
    return json(request, { error: "E-mail ou senha inválidos." }, 401);
  }

  const token = signToken({
    sub: user.id,
    email: user.email,
    name: user.name,
  });

  return json(request, {
    token,
    user: { id: user.id, name: user.name, email: user.email },
  });
}
