import { randomUUID } from "node:crypto";
import { hashPassword, signToken } from "@/lib/auth";
import { createUser, findUserByEmail } from "@/lib/db";
import { json, options, readJson } from "@/lib/http";
import { isValidEmail, isValidPassword } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RegisterBody = {
  name?: string;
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
 * Cria uma conta e devolve a sessão do novo usuário.
 */
export async function POST(request: Request) {
  const body = await readJson<RegisterBody>(request);
  const name = body?.name?.trim() ?? "";
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";

  if (name.length < 2) {
    return json(request, { error: "Informe seu nome." }, 400);
  }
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
  if (findUserByEmail(email)) {
    return json(request, { error: "Já existe uma conta com este e-mail." }, 409);
  }

  const user = createUser({
    id: randomUUID(),
    name,
    email,
    passwordHash: await hashPassword(password),
  });
  const token = signToken({ sub: user.id, email: user.email, name: user.name });

  return json(request, { token, user }, 201);
}
