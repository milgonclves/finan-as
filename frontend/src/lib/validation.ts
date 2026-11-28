const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Confere se o e-mail tem um formato básico válido.
 * @param email Texto do campo.
 * @returns Verdadeiro quando o formato é aceitável.
 */
export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/**
 * Confere se a senha atende ao mínimo do MVP.
 * @param password Senha digitada.
 * @returns Verdadeiro quando há pelo menos 6 caracteres.
 */
export function isValidPassword(password: string): boolean {
  return password.length >= 6;
}

/**
 * Converte um valor digitado em reais para número.
 * Aceita 10,50 e 10.50. Quando há ponto e vírgula, o ponto é milhar.
 * @param raw Texto do campo de valor.
 * @returns Número positivo com até 2 casas, ou null se for inválido.
 */
export function parseAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let normalized = trimmed;
  if (trimmed.includes(",") && trimmed.includes(".")) {
    normalized = trimmed.replace(/\./g, "").replace(",", ".");
  } else if (trimmed.includes(",")) {
    normalized = trimmed.replace(",", ".");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}
