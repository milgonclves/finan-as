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
 * Tela de criação de conta.
 */
export default function RegisterPage() {
  return (
    <GuestGuard>
      <AuthCard
        title="Criar conta"
        subtitle="Seus lançamentos ficam ligados a esta conta."
        footer={
          <>
            Já tem conta?{" "}
            <Link href="/login" className="font-semibold text-teal-800">
              Entrar
            </Link>
          </>
        }
      >
        <RegisterForm />
      </AuthCard>
    </GuestGuard>
  );
}

/**
 * Formulário de cadastro com nome, e-mail e senha.
 */
function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  /**
   * Valida os campos e cria a conta.
   */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError("Informe seu nome.");
      return;
    }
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
      await register(name.trim(), email, password);
      setSuccess("Conta criada. Abrindo o painel...");
      router.replace("/");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Não foi possível criar a conta.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className={labelClass}>Nome</span>
        <input
          autoComplete="name"
          className={fieldClass}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </label>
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
          autoComplete="new-password"
          className={fieldClass}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={6}
          required
        />
      </label>
      <FormFeedback error={error} success={success} />
      <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
        {submitting ? "Criando..." : "Criar conta"}
      </button>
    </form>
  );
}
