import { formatCurrency } from "@/lib/format";
import type { CategoryReport, Summary } from "@/lib/api";

const CHART_HEIGHT = 180;

const CATEGORY_COLORS = [
  "#0f766e",
  "#0284c7",
  "#d97706",
  "#7c3aed",
  "#e11d48",
  "#059669",
  "#4f46e5",
  "#ea580c",
  "#0d9488",
  "#9333ea",
  "#475569",
  "#ca8a04",
];

type Slice = {
  category: string;
  value: number;
  color: string;
};

/**
 * Gráfico de barras com o total de entradas e de saídas do período.
 * Todas as categorias entram no mesmo total.
 * @param props.summary Totais já somados, sem separar categorias.
 */
export function TotalsChart({ summary }: { summary: Summary }) {
  const max = Math.max(summary.income, summary.expense, 1);

  return (
    <div className="grid grid-cols-2 items-end gap-6">
      <BarColumn label="Entradas" value={summary.income} max={max} color="bg-teal-700" />
      <BarColumn label="Saídas" value={summary.expense} max={max} color="bg-rose-600" />
    </div>
  );
}

/**
 * Uma coluna do gráfico geral.
 * @param props.label Nome da série.
 * @param props.value Valor em reais.
 * @param props.max Maior valor do gráfico, usado como 100% da altura.
 * @param props.color Classe de cor da barra.
 */
function BarColumn({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const height = Math.max(8, Math.round((value / max) * CHART_HEIGHT));

  return (
    <div className="flex flex-col items-center">
      <p className="mb-2 text-sm font-medium text-slate-700">{formatCurrency(value)}</p>
      <div className="flex items-end" style={{ height: CHART_HEIGHT }}>
        <div
          className={`w-16 rounded-t-xl ${color}`}
          style={{ height }}
          role="img"
          aria-label={`${label}: ${formatCurrency(value)}`}
        />
      </div>
      <p className="mt-2 text-sm text-slate-500">{label}</p>
    </div>
  );
}

/**
 * Gráfico empilhado: uma coluna de entradas e outra de saídas.
 * Cada coluna é dividida pelas categorias daquele tipo.
 * @param props.items Totais por categoria no período.
 */
export function CategoryChart({ items }: { items: CategoryReport[] }) {
  const colors = categoryColors(items);
  const incomes = slicesFor(items, "income", colors);
  const expenses = slicesFor(items, "expense", colors);
  const incomeTotal = sumSlices(incomes);
  const expenseTotal = sumSlices(expenses);
  const max = Math.max(incomeTotal, expenseTotal, 1);

  if (incomes.length === 0 && expenses.length === 0) {
    return <p className="text-sm text-slate-500">Nenhuma movimentação no período.</p>;
  }

  return (
    <div>
      <div className="grid grid-cols-2 items-end gap-6">
        <StackedColumn label="Entradas" slices={incomes} total={incomeTotal} max={max} />
        <StackedColumn label="Saídas" slices={expenses} total={expenseTotal} max={max} />
      </div>
      <CategoryLegend items={items} colors={colors} />
    </div>
  );
}

/**
 * Coluna empilhada de um tipo, com a lista de valores por categoria.
 * @param props.label Entradas ou saídas.
 * @param props.slices Fatias da coluna, já coloridas.
 * @param props.total Soma das fatias.
 * @param props.max Maior total entre entradas e saídas, usado como altura cheia.
 */
function StackedColumn({
  label,
  slices,
  total,
  max,
}: {
  label: string;
  slices: Slice[];
  total: number;
  max: number;
}) {
  const height = total === 0 ? 8 : Math.max(8, Math.round((total / max) * CHART_HEIGHT));

  return (
    <div className="flex flex-col items-center">
      <p className="mb-2 text-sm font-medium text-slate-700">{formatCurrency(total)}</p>
      <div className="flex items-end" style={{ height: CHART_HEIGHT }}>
        <div
          className="flex w-16 flex-col-reverse overflow-hidden rounded-t-xl bg-slate-100"
          style={{ height }}
          role="img"
          aria-label={columnLabel(label, slices, total)}
        >
          {slices.map((slice) => (
            <div
              key={slice.category}
              title={`${slice.category}: ${formatCurrency(slice.value)}`}
              style={{
                height: `${(slice.value / total) * 100}%`,
                backgroundColor: slice.color,
              }}
            />
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-slate-700">{label}</p>
      <ul className="mt-3 w-full space-y-1.5">
        {slices.length === 0 && (
          <li className="text-center text-xs text-slate-400">Sem valores</li>
        )}
        {slices.map((slice) => (
          <li key={slice.category} className="flex items-center justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <span className="truncate">{slice.category}</span>
            </span>
            <span className="shrink-0 font-medium text-slate-800">
              {formatCurrency(slice.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Legenda com a cor fixa de cada categoria do período.
 * @param props.items Totais por categoria.
 * @param props.colors Mapa de categoria para cor.
 */
function CategoryLegend({
  items,
  colors,
}: {
  items: CategoryReport[];
  colors: Map<string, string>;
}) {
  if (items.length === 0) return null;

  return (
    <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
      {items.map((item) => (
        <li key={item.category} className="flex items-center gap-1.5 text-xs text-slate-600">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: colors.get(item.category) }}
          />
          {item.category}
        </li>
      ))}
    </ul>
  );
}

/**
 * Atribui uma cor estável a cada categoria, repetindo a paleta se precisar.
 * @param items Totais por categoria.
 * @returns Mapa do nome da categoria para a cor em hexadecimal.
 */
function categoryColors(items: CategoryReport[]): Map<string, string> {
  const names = items.map((item) => item.category);
  const colors = new Map<string, string>();
  names.forEach((name, index) => {
    colors.set(name, CATEGORY_COLORS[index % CATEGORY_COLORS.length]);
  });
  return colors;
}

/**
 * Separa as categorias de um tipo e descarta as que estão zeradas.
 * @param items Totais por categoria.
 * @param field Campo somado: income para entradas, expense para saídas.
 * @param colors Cor de cada categoria.
 * @returns Fatias do maior valor para o menor.
 */
function slicesFor(
  items: CategoryReport[],
  field: "income" | "expense",
  colors: Map<string, string>,
): Slice[] {
  return items
    .filter((item) => item[field] > 0)
    .map((item) => ({
      category: item.category,
      value: item[field],
      color: colors.get(item.category) ?? CATEGORY_COLORS[0],
    }))
    .sort((left, right) => right.value - left.value);
}

/**
 * Soma os valores das fatias de uma coluna.
 * @param slices Fatias já filtradas.
 * @returns Total em reais.
 */
function sumSlices(slices: Slice[]): number {
  return slices.reduce((total, slice) => total + slice.value, 0);
}

/**
 * Texto acessível da coluna empilhada.
 * @param label Entradas ou saídas.
 * @param slices Fatias da coluna.
 * @param total Soma das fatias.
 * @returns Descrição lida por leitores de tela.
 */
function columnLabel(label: string, slices: Slice[], total: number): string {
  if (slices.length === 0) return `${label}: ${formatCurrency(0)}`;
  const parts = slices.map((slice) => `${slice.category} ${formatCurrency(slice.value)}`);
  return `${label}: ${formatCurrency(total)}. ${parts.join(", ")}.`;
}
