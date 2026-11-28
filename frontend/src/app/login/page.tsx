"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthCard, FormFeedback } from "@/components/AuthCard";
import { GuestGuard } from "@/components/AuthGuard";
import { fieldClass, labelClass, primaryButtonClass } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { isValidEmail, isValidPassword } from "@/lib/validation";

/**
 * Tela de entrada na conta.
 */
export default function LoginPage() {
  return (
    <GuestGuard>
      <AuthCard
        title="Entrar"
        subtitle="Acesse seu controle financeiro."
        footer={
          <>
            Ainda não tem conta?{" "}
            <Link href="/cadastro" className="font-semibold text-teal-800">
              Criar conta
            </Link>
          </>
        }
      >
        <LoginForm />
      </AuthCard>
    </GuestGuard>
  );
}

/**
 * Formulário de login com validação antes de chamar a API.
 */
function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  /**
   * Valida e-mail e senha e inicia a sessão.
   */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!isValidEmail(email)) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (!isValidPassword(password)) {
      setError("A senha precisa ter no mínimo 6 caracteres.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      setSuccess("Login realizado. Abrindo o painel...");
      router.replace("/");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Não foi possível entrar.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className={labelClass}>E-mail</span>
        <input
          type="email"
          autoComplete="email"
          className={fieldClass}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label className="block">
        <span className={labelClass}>Senha</span>
        <input
          type="password"
          autoComplete="current-password"
          className={fieldClass}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      <FormFeedback error={error} success={success} />
      <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
        {submitting ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
