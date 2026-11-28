"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AuthGuard } from "@/components/AuthGuard";
import { CategoryChart, TotalsChart } from "@/components/Charts";
import { fieldClass, labelClass } from "@/components/ui";
import { ApiError, getReport, type Report } from "@/lib/api";
import { formatCurrency, monthStartISO, todayISO } from "@/lib/format";

/**
 * Tela de relatório com filtro por período e gráficos.
 */
export function ReportView() {
  return (
    <AuthGuard>
      <AppShell>
        <ReportContent />
      </AppShell>
    </AuthGuard>
  );
}

/**
 * Conteúdo do relatório, atualizado quando o intervalo muda.
 */
function ReportContent() {
  const [from, setFrom] = useState(monthStartISO);
  const [to, setTo] = useState(todayISO);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!from || !to) return;
    if (from > to) {
      setReport(null);
      setError("A data inicial não pode ser maior que a data final.");
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError("");

    getReport(from, to)
      .then((result) => {
        if (active) setReport(result);
      })
      .catch((caught) => {
        if (!active) return;
        setReport(null);
        setError(caught instanceof ApiError ? caught.message : "Não foi possível carregar o relatório.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [from, to]);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Relatório</h1>
      <p className="mt-1 text-sm text-slate-500">
        Os gráficos atualizam sozinhos quando o intervalo de datas muda.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>De</span>
          <input
            type="date"
            className={fieldClass}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Até</span>
          <input
            type="date"
            className={fieldClass}
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      {loading && !report && (
        <p className="mt-6 text-sm text-slate-500">Atualizando relatório...</p>
      )}

      {report && (
        <div className={`mt-6 space-y-4 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          {loading && (
            <p className="text-sm text-slate-500" role="status">
              Atualizando relatório...
            </p>
          )}
          <section className="rounded-3xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Entradas e saídas</h2>
            <p className="mt-1 text-sm text-slate-500">
              Todas as categorias somadas. Saldo do período:{" "}
              {formatCurrency(report.summary.balance)}
            </p>
            <div className="mt-6">
              <TotalsChart summary={report.summary} />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Por categoria</h2>
            <p className="mt-1 text-sm text-slate-500">
              Dentro de entradas e de saídas, o valor de cada categoria.
            </p>
            <div className="mt-6">
              <CategoryChart items={report.byCategory} />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
