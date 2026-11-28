import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fromCents } from "@/lib/validation";

export const DEFAULT_CATEGORIES = [
  "Salário",
  "Freelance",
  "Alimentação",
  "Transporte",
  "Moradia",
  "Saúde",
  "Lazer",
  "Educação",
  "Outros",
];

export type PublicUser = {
  id: string;
  name: string;
  email: string;
};

export type Category = {
  id: string;
  name: string;
};

export type TransactionType = "entrada" | "saida";

export type TransactionView = {
  id: string;
  description: string;
  type: TransactionType;
  amount: number;
  date: string;
  categoryId: string;
  categoryName: string;
};

export type Summary = {
  income: number;
  expense: number;
  balance: number;
};

type UserRow = PublicUser & { password_hash: string };

type CategoryRow = { id: string; name: string };

type TransactionRow = {
  id: string;
  description: string;
  type: TransactionType;
  amount_cents: number;
  date: string;
  category_id: string;
  category_name: string;
};

type TotalsRow = { income_cents: number; expense_cents: number };

type CategoryTotalRow = {
  category_name: string;
  income_cents: number;
  expense_cents: number;
};

const globalForDb = globalThis as unknown as { financasDb?: DatabaseSync };

/**
 * Abre (ou reutiliza) o banco SQLite local e garante as tabelas do MVP.
 * @returns Conexão pronta para consultas.
 */
export function getDb(): DatabaseSync {
  if (!globalForDb.financasDb) {
    const dataDir = path.join(process.cwd(), "data");
    mkdirSync(dataDir, { recursive: true });
    const db = new DatabaseSync(path.join(dataDir, "financas.db"));
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        description TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('entrada', 'saida')),
        amount_cents INTEGER NOT NULL,
        date TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (category_id) REFERENCES categories(id)
      );
    `);
    globalForDb.financasDb = db;
  }

  return globalForDb.financasDb;
}

/**
 * Busca um usuário pelo e-mail, já normalizado em minúsculas.
 * @param email E-mail do usuário.
 * @returns Usuário com o hash da senha, ou null se não existir.
 */
export function findUserByEmail(
  email: string,
): (PublicUser & { passwordHash: string }) | null {
  const row = getDb()
    .prepare(
      "SELECT id, name, email, password_hash FROM users WHERE email = ?",
    )
    .get(email.toLowerCase()) as UserRow | undefined;

  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
  };
}

/**
 * Busca um usuário pelo id.
 * @param id Identificador do usuário.
 * @returns Dados públicos do usuário, ou null se não existir.
 */
export function findUserById(id: string): PublicUser | null {
  const row = getDb()
    .prepare("SELECT id, name, email FROM users WHERE id = ?")
    .get(id) as PublicUser | undefined;
  return row ?? null;
}

/**
 * Cria o usuário e as categorias iniciais em uma única transação.
 * @param input Nome, e-mail e hash da senha.
 * @returns Dados públicos do usuário criado.
 */
export function createUser(input: {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
}): PublicUser {
  const db = getDb();
  const now = new Date().toISOString();
  db.exec("BEGIN");
  try {
    db.prepare(
      "INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run(input.id, input.name, input.email.toLowerCase(), input.passwordHash, now);

    const insertCategory = db.prepare(
      "INSERT INTO categories (id, user_id, name, created_at) VALUES (?, ?, ?, ?)",
    );
    for (const name of DEFAULT_CATEGORIES) {
      insertCategory.run(crypto.randomUUID(), input.id, name, now);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return { id: input.id, name: input.name, email: input.email.toLowerCase() };
}

/**
 * Lista as categorias do usuário em ordem alfabética.
 * @param userId Dono das categorias.
 * @returns Categorias disponíveis para novas movimentações.
 */
export function listCategories(userId: string): Category[] {
  const rows = getDb()
    .prepare(
      "SELECT id, name FROM categories WHERE user_id = ? ORDER BY name COLLATE NOCASE",
    )
    .all(userId) as CategoryRow[];
  return rows;
}

/**
 * Procura uma categoria do usuário pelo nome, ignorando maiúsculas e acentos.
 * @param userId Dono da categoria.
 * @param name Nome digitado.
 * @returns Categoria existente ou null.
 */
export function findCategoryByName(userId: string, name: string): Category | null {
  const normalized = name.trim();
  return (
    listCategories(userId).find(
      (category) =>
        category.name.localeCompare(normalized, "pt-BR", {
          sensitivity: "accent",
        }) === 0,
    ) ?? null
  );
}

/**
 * Cria uma categoria para o usuário, reutilizando uma de mesmo nome se já existir.
 * @param userId Dono da categoria.
 * @param name Nome informado no formulário.
 * @returns Categoria criada ou já existente.
 */
export function createCategory(userId: string, name: string): Category {
  const trimmed = name.trim();
  const existing = findCategoryByName(userId, trimmed);
  if (existing) return existing;

  const category = { id: crypto.randomUUID(), name: trimmed };
  getDb()
    .prepare(
      "INSERT INTO categories (id, user_id, name, created_at) VALUES (?, ?, ?, ?)",
    )
    .run(category.id, userId, category.name, new Date().toISOString());
  return category;
}

/**
 * Confere se a categoria pertence ao usuário autenticado.
 * @param userId Dono esperado.
 * @param categoryId Identificador enviado pelo cliente.
 * @returns Categoria encontrada ou null.
 */
export function findCategoryById(
  userId: string,
  categoryId: string,
): Category | null {
  const row = getDb()
    .prepare("SELECT id, name FROM categories WHERE id = ? AND user_id = ?")
    .get(categoryId, userId) as CategoryRow | undefined;
  return row ?? null;
}

/**
 * Converte uma linha do banco para o formato exposto na API.
 * @param row Linha com o valor em centavos e o nome da categoria.
 * @returns Movimentação com valor em reais.
 */
function mapTransaction(row: TransactionRow): TransactionView {
  return {
    id: row.id,
    description: row.description,
    type: row.type,
    amount: fromCents(row.amount_cents),
    date: row.date,
    categoryId: row.category_id,
    categoryName: row.category_name,
  };
}

/**
 * Lista movimentações do usuário em um intervalo de datas, da mais recente para a mais antiga.
 * @param userId Dono das movimentações.
 * @param from Data inicial inclusiva (YYYY-MM-DD).
 * @param until Data final exclusiva (YYYY-MM-DD).
 * @returns Movimentações do período.
 */
export function listTransactions(
  userId: string,
  from: string,
  until: string,
): TransactionView[] {
  const rows = getDb()
    .prepare(
      `SELECT t.id, t.description, t.type, t.amount_cents, t.date,
              c.id AS category_id, c.name AS category_name
       FROM transactions t
       JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = ? AND t.date >= ? AND t.date < ?
       ORDER BY t.date DESC, t.created_at DESC`,
    )
    .all(userId, from, until) as TransactionRow[];

  return rows.map(mapTransaction);
}

/**
 * Soma entradas e saídas e calcula o saldo do período.
 * @param userId Dono das movimentações.
 * @param from Data inicial inclusiva.
 * @param until Data final exclusiva.
 * @returns Totais em reais. O saldo é entradas menos saídas.
 */
export function summarize(
  userId: string,
  from: string,
  until: string,
): Summary {
  const row = getDb()
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'entrada' THEN amount_cents ELSE 0 END), 0) AS income_cents,
         COALESCE(SUM(CASE WHEN type = 'saida' THEN amount_cents ELSE 0 END), 0) AS expense_cents
       FROM transactions
       WHERE user_id = ? AND date >= ? AND date < ?`,
    )
    .get(userId, from, until) as TotalsRow;

  const income = fromCents(Number(row?.income_cents ?? 0));
  const expense = fromCents(Number(row?.expense_cents ?? 0));
  return {
    income,
    expense,
    balance: fromCents(
      Number(row?.income_cents ?? 0) - Number(row?.expense_cents ?? 0),
    ),
  };
}

/**
 * Grava uma movimentação já validada.
 * @param input Dados da movimentação e a categoria resolvida.
 * @returns Movimentação criada.
 */
export function insertTransaction(input: {
  userId: string;
  category: Category;
  description: string;
  type: TransactionType;
  amountCents: number;
  date: string;
}): TransactionView {
  const id = crypto.randomUUID();
  getDb()
    .prepare(
      `INSERT INTO transactions
        (id, user_id, category_id, description, type, amount_cents, date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.userId,
      input.category.id,
      input.description,
      input.type,
      input.amountCents,
      input.date,
      new Date().toISOString(),
    );

  return {
    id,
    description: input.description,
    type: input.type,
    amount: fromCents(input.amountCents),
    date: input.date,
    categoryId: input.category.id,
    categoryName: input.category.name,
  };
}

export type CategoryReport = {
  category: string;
  income: number;
  expense: number;
};

/**
 * Agrupa entradas e saídas por categoria dentro de um intervalo inclusivo.
 * @param userId Dono das movimentações.
 * @param from Data inicial inclusiva.
 * @param to Data final inclusiva.
 * @returns Uma linha por categoria que teve movimento no período.
 */
export function reportByCategory(
  userId: string,
  from: string,
  to: string,
): CategoryReport[] {
  const rows = getDb()
    .prepare(
      `SELECT c.name AS category_name,
              COALESCE(SUM(CASE WHEN t.type = 'entrada' THEN t.amount_cents ELSE 0 END), 0) AS income_cents,
              COALESCE(SUM(CASE WHEN t.type = 'saida' THEN t.amount_cents ELSE 0 END), 0) AS expense_cents
       FROM transactions t
       JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = ? AND t.date >= ? AND t.date <= ?
       GROUP BY c.id
       ORDER BY (income_cents + expense_cents) DESC, c.name COLLATE NOCASE`,
    )
    .all(userId, from, to) as CategoryTotalRow[];

  return rows.map((row) => ({
    category: row.category_name,
    income: fromCents(Number(row.income_cents)),
    expense: fromCents(Number(row.expense_cents)),
  }));
}

/**
 * Soma o período inclusivo usado no relatório.
 * A data final entra na conta, diferente do filtro mensal que usa limite exclusivo.
 * @param userId Dono das movimentações.
 * @param from Data inicial inclusiva.
 * @param to Data final inclusiva.
 * @returns Totais do intervalo.
 */
export function summarizeInclusive(
  userId: string,
  from: string,
  to: string,
): Summary {
  const nextDay = shiftDate(to, 1);
  return summarize(userId, from, nextDay);
}

/**
 * Avança ou retrocede uma data ISO em dias, em calendário UTC.
 * @param isoDate Data YYYY-MM-DD.
 * @param days Quantidade de dias, positiva ou negativa.
 * @returns Nova data no mesmo formato.
 */
function shiftDate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
