import type { ReactNode } from "react";

/**
 * Cartão central das telas de login e cadastro.
 * @param props.title Título da tela.
 * @param props.subtitle Texto curto abaixo do título.
 * @param props.footer Link para a outra tela de acesso.
 * @param props.children Formulário.
 */
export function AuthCard({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-teal-800">Finanças</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-5 text-sm text-slate-600">{footer}</p>
      </div>
    </main>
  );
}

/**
 * Mensagem de erro ou sucesso dos formulários de acesso.
 * @param props.error Texto de erro. Tem prioridade sobre o sucesso.
 * @param props.success Texto de sucesso.
 */
export function FormFeedback({ error, success }: { error: string; success: string }) {
  if (!error && !success) return null;
  return (
    <p
      role={error ? "alert" : "status"}
      className={`rounded-xl px-3 py-2 text-sm ${
        error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-800"
      }`}
    >
      {error || success}
    </p>
  );
}
