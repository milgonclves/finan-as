"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";

const links = [
  { href: "/", label: "Painel" },
  { href: "/relatorio", label: "Relatório" },
];

/**
 * Moldura das telas autenticadas, com navegação e saída da conta.
 * @param props.children Conteúdo da página.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  /**
   * Encerra a sessão e volta para o login.
   */
  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="text-lg font-semibold tracking-tight text-teal-800">
              Finanças
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 sm:hidden"
            >
              Sair
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <nav className="flex gap-1">
              {links.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                      active
                        ? "bg-teal-50 text-teal-800"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <span className="hidden text-sm text-slate-500 sm:inline">{user?.name}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline"
            >
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}
