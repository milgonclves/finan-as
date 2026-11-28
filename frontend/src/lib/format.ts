/**
 * Data local de hoje no formato YYYY-MM-DD.
 * @returns Data atual no fuso do navegador.
 */
export function todayISO(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/**
 * Mês atual no formato YYYY-MM.
 * @returns Mês local, usado como filtro inicial do painel.
 */
export function currentMonth(): string {
  return todayISO().slice(0, 7);
}

export const MONTH_OPTIONS = [
  { value: "01", label: "Janeiro" },
  { value: "02", label: "Fevereiro" },
  { value: "03", label: "Março" },
  { value: "04", label: "Abril" },
  { value: "05", label: "Maio" },
  { value: "06", label: "Junho" },
  { value: "07", label: "Julho" },
  { value: "08", label: "Agosto" },
  { value: "09", label: "Setembro" },
  { value: "10", label: "Outubro" },
  { value: "11", label: "Novembro" },
  { value: "12", label: "Dezembro" },
] as const;

/**
 * Separa um período YYYY-MM em ano e mês.
 * @param period Período no formato YYYY-MM.
 * @returns Ano e mês com dois dígitos.
 */
export function splitPeriod(period: string): { year: string; month: string } {
  const [year = "", month = ""] = period.split("-");
  return { year, month };
}

/**
 * Monta o período usado na API a partir do ano e do mês escolhidos.
 * @param year Ano com quatro dígitos.
 * @param month Mês de 01 a 12.
 * @returns Período YYYY-MM.
 */
export function joinPeriod(year: string, month: string): string {
  return `${year}-${month}`;
}

/**
 * Lista de anos em torno do ano atual, para o filtro do painel.
 * @param selectedYear Ano já selecionado, incluído mesmo se ficar fora da faixa.
 * @returns Anos em ordem decrescente.
 */
export function yearOptions(selectedYear: string): string[] {
  const currentYear = Number(todayISO().slice(0, 4));
  const years = new Set<string>();
  for (let year = currentYear + 1; year >= currentYear - 5; year -= 1) {
    years.add(String(year));
  }
  if (selectedYear) years.add(selectedYear);
  return [...years].sort((left, right) => Number(right) - Number(left));
}

/**
 * Primeiro dia do mês atual.
 * @returns Data YYYY-MM-DD usada como início padrão do relatório.
 */
export function monthStartISO(): string {
  return `${currentMonth()}-01`;
}

/**
 * Formata um valor em reais.
 * @param value Valor numérico.
 * @returns Texto como R$ 1.234,56.
 */
export function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/**
 * Formata uma data ISO para o padrão brasileiro.
 * @param isoDate Data YYYY-MM-DD.
 * @returns Data DD/MM/AAAA.
 */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}
