const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_PATTERN = /^\d{4}-\d{2}$/;

/**
 * Confere se o texto é um e-mail com formato básico válido.
 * @param email Texto informado pelo usuário.
 * @returns Verdadeiro quando o formato é aceitável.
 */
export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email);
}

/**
 * Confere se a senha atende ao mínimo do MVP.
 * @param password Senha em texto puro.
 * @returns Verdadeiro quando há pelo menos 6 caracteres.
 */
export function isValidPassword(password: string): boolean {
  return password.length >= 6;
}

/**
 * Confere se uma data ISO (YYYY-MM-DD) existe no calendário.
 * @param value Data em texto.
 * @returns Verdadeiro quando o formato e o dia são válidos.
 */
export function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Confere se o filtro de mês está no formato YYYY-MM.
 * @param value Mês informado na consulta.
 * @returns Verdadeiro quando o formato é válido.
 */
export function isValidMonth(value: string): boolean {
  if (!MONTH_PATTERN.test(value)) return false;
  const month = Number(value.slice(5, 7));
  return month >= 1 && month <= 12;
}

/**
 * Converte um valor em reais para centavos, evitando erro de ponto flutuante.
 * @param amount Valor numérico em reais.
 * @returns Centavos inteiros, ou null quando o valor não é positivo ou tem mais de 2 casas.
 */
export function toCents(amount: unknown): number | null {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const cents = Math.round((amount + Number.EPSILON) * 100);
  const restored = cents / 100;
  if (Math.abs(restored - amount) > 0.001) return null;
  return cents;
}

/**
 * Converte centavos inteiros para reais.
 * @param cents Valor armazenado no banco.
 * @returns Valor em reais com duas casas.
 */
export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

/**
 * Calcula o intervalo [início, próximo mês) de um filtro YYYY-MM.
 * @param month Mês no formato YYYY-MM.
 * @returns Datas limites para comparar com o campo date.
 */
export function monthBounds(month: string): { from: string; until: string } {
  const year = Number(month.slice(0, 4));
  const monthNumber = Number(month.slice(5, 7));
  const from = `${month}-01`;
  const until =
    monthNumber === 12
      ? `${year + 1}-01-01`
      : `${year}-${String(monthNumber + 1).padStart(2, "0")}-01`;

  return { from, until };
}
