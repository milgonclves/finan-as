"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiError, createTransaction, type Category, type TransactionType } from "@/lib/api";
import { todayISO } from "@/lib/format";
import { parseAmount } from "@/lib/validation";
import { fieldClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui";

type TransactionModalProps = {
  categories: Category[];
  onClose: () => void;
  onSaved: (message: string) => void;
};

/**
 * Formulário para registrar uma entrada ou saída.
 * @param props.categories Categorias já existentes do usuário.
 * @param props.onClose Fecha o formulário sem salvar.
 * @param props.onSaved Avisa o painel que a lista e o saldo devem ser atualizados.
 */
export function TransactionModal({ categories, onClose, onSaved }: TransactionModalProps) {
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TransactionType>("saida");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  /**
   * Valida os campos e envia a movimentação para a API.
   */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    const parsedAmount = parseAmount(amount);
    if (description.trim().length < 2) {
      setError("Informe uma descrição com pelo menos 2 caracteres.");
      return;
    }
    if (parsedAmount === null) {
      setError("Informe um valor maior que zero. Exemplo: 150,00.");
      return;
    }
    if (!date) {
      setError("Informe a data da movimentação.");
      return;
    }
    if (!newCategoryName.trim() && !categoryId) {
      setError("Selecione uma categoria ou crie uma nova.");
      return;
    }

    setSaving(true);
    try {
      await createTransaction({
        description: description.trim(),
        type,
        amount: parsedAmount,
        date,
        categoryId: newCategoryName.trim() ? undefined : categoryId,
        newCategoryName: newCategoryName.trim() || undefined,
      });
      onSaved("Movimentação salva.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Não foi possível salvar.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center">
      <form
        role="dialog"
        aria-labelledby="nova-movimentacao"
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-xl sm:p-6"
      >
        <h2 id="nova-movimentacao" className="text-lg font-semibold text-slate-900">
          Nova movimentação
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Entradas aumentam o saldo. Saídas diminuem.
        </p>

        <div className="mt-5 space-y-4">
          <label className="block">
            <span className={labelClass}>Descrição</span>
            <input
              className={fieldClass}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ex.: Mercado da semana"
              maxLength={120}
              required
            />
          </label>

          <div>
            <p className={labelClass}>Tipo</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["entrada", "Entrada"],
                  ["saida", "Saída"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={type === value}
                  onClick={() => setType(value)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium ${
                    type === value
                      ? "border-teal-700 bg-teal-50 text-teal-800"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className={labelClass}>Valor (R$)</span>
            <input
              className={fieldClass}
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0,00"
              required
            />
          </label>

          <label className="block">
            <span className={labelClass}>Categoria</span>
            <select
              className={fieldClass}
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              disabled={Boolean(newCategoryName.trim())}
            >
              {categories.length === 0 && <option value="">Nenhuma categoria</option>}
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className={labelClass}>Nova categoria</span>
            <input
              className={fieldClass}
              value={newCategoryName}
              onChange={(event) => setNewCategoryName(event.target.value)}
              placeholder="Preencha só se quiser criar uma categoria"
              maxLength={40}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Data</span>
            <input
              type="date"
              className={fieldClass}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Cancelar
          </button>
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </form>
    </div>
  );
}
