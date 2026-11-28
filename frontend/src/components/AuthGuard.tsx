"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

/**
 * Bloqueia o painel para quem não está autenticado e redireciona ao login.
 * @param props.children Conteúdo do painel.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <p className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Carregando...
      </p>
    );
  }

  return children;
}

/**
 * Impede que um usuário já autenticado veja login ou cadastro.
 * @param props.children Formulário de acesso.
 */
export function GuestGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [loading, user, router]);

  if (loading || user) {
    return (
      <p className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Carregando...
      </p>
    );
  }

  return children;
}
