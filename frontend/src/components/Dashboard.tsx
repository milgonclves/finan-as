"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AuthGuard } from "@/components/AuthGuard";
import { TransactionModal } from "@/components/TransactionModal";
import { primaryButtonClass } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import {
  ApiError,
  listCategories,
  listTransactions,
  type Category,
  type Summary,
  type Transaction,
} from "@/lib/api";
import {
  MONTH_OPTIONS,
  currentMonth,
  formatCurrency,
  formatDate,
  joinPeriod,
  splitPeriod,
  yearOptions,
} from "@/lib/format";

const emptySummary: Summary = { income: 0, expense: 0, balance: 0 };

/**
 * Painel com saldo, filtro mensal e listas de entradas e saídas.
 */
export function Dashboard() {
  return (
    <AuthGuard>
      <AppShell>
        <DashboardContent />
      </AppShell>
    </AuthGuard>
  );
}

/**
 * Conteúdo do painel, já protegido pela sessão.
 */
function DashboardContent() {
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonth);
  const { year, month: monthNumber } = splitPeriod(month);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const loadCategories = useCallback(async () => {
    const result = await listCategories();
    setCategories(result.categories);
  }, []);

  const loadMonth = useCallback(async (selectedMonth: string) => {
    setLoading(true);
    setError("");
    try {
      const result = await listTransactions(selectedMonth);
      setTransactions(result.transactions);
      setSummary(result.summary);
    } catch (caught) {
      setTransactions([]);
      setSummary(emptySummary);
      setError(caught instanceof ApiError ? caught.message : "Não foi possível carregar o mês.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories().catch(() => {
      setError("Não foi possível carregar as categorias.");
    });
  }, [loadCategories]);

  useEffect(() => {
    void loadMonth(month);
  }, [month, loadMonth]);

  const incomes = transactions.filter((item) => item.type === "entrada");
  const expenses = transactions.filter((item) => item.type === "saida");

  /**
   * Atualiza listas, saldo e categorias depois de salvar uma movimentação.
   * @param message Texto de sucesso exibido no painel.
   */
  async function handleSaved(message: string) {
    setFormOpen(false);
    setSuccess(message);
    await Promise.all([loadMonth(month), loadCategories()]);
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">Olá, {user?.name}</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Seu mês</h1>
        </div>
        <div className="flex gap-3">
          <label className="text-sm font-medium text-slate-700">
            Mês
            <select
              value={monthNumber}
              onChange={(event) => {
                setSuccess("");
                setMonth(joinPeriod(year, event.target.value));
              }}
              className="mt-1.5 block rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {MONTH_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Ano
            <select
              value={year}
              onChange={(event) => {
                setSuccess("");
                setMonth(joinPeriod(event.target.value, monthNumber));
              }}
              className="mt-1.5 block rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {yearOptions(year).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <section className="mt-6 rounded-3xl bg-teal-800 px-5 py-7 text-white shadow-sm sm:px-8">
        <p className="text-sm text-teal-100">Saldo atual</p>
        <p className="mt-2 text-4xl font-semibold tracking-tight">
          {formatCurrency(summary.balance)}
        </p>
        <p className="mt-2 text-sm text-teal-100">Entradas menos saídas no mês selecionado.</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/10 px-4 py-3">
            <p className="text-xs text-teal-100">Entradas</p>
            <p className="mt-1 text-lg font-medium">{formatCurrency(summary.income)}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3">
            <p className="text-xs text-teal-100">Saídas</p>
            <p className="mt-1 text-lg font-medium">{formatCurrency(summary.expense)}</p>
          </div>
        </div>
      </section>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" onClick={() => setFormOpen(true)} className={primaryButtonClass}>
          Nova movimentação
        </button>
        {success && (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
            {success}
          </p>
        )}
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Carregando movimentações...</p>
      ) : (
        <div className="mt-6 space-y-4">
          <TransactionSection
            title="Entradas"
            empty="Nenhuma entrada neste mês."
            items={incomes}
            tone="income"
          />
          <TransactionSection
            title="Saídas"
            empty="Nenhuma saída neste mês."
            items={expenses}
            tone="expense"
          />
        </div>
      )}

      {formOpen && (
        <TransactionModal
          categories={categories}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}

/**
 * Lista um dos grupos de movimentações do mês.
 * @param props.title Título da seção.
 * @param props.empty Texto exibido quando não há itens.
 * @param props.items Movimentações daquele tipo.
 * @param props.tone Cor do valor, verde para entrada e vermelho para saída.
 */
function TransactionSection({
  title,
  empty,
  items,
  tone,
}: {
  title: string;
  empty: string;
  items: Transaction[];
  tone: "income" | "expense";
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5">
      <h2 className="text-base font-semibold text-slate-900">
        {title}
        <span className="ml-2 text-sm font-normal text-slate-500">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">{empty}</p>
      ) : (
        <ul className="mt-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-4 border-b border-slate-100 py-3 last:border-0"
            >
              <div>
                <p className="font-medium text-slate-900">{item.description}</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {formatDate(item.date)} · {item.categoryName}
                </p>
              </div>
              <p
                className={`shrink-0 font-semibold ${
                  tone === "income" ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {formatCurrency(item.amount)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
