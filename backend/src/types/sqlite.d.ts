declare module "node:sqlite" {
  export type SqlValue = string | number | bigint | null | Uint8Array;

  export class StatementSync {
    /**
     * Executa a consulta e devolve a primeira linha, ou undefined se não houver resultado.
     */
    get(...params: SqlValue[]): unknown;
    /**
     * Executa a consulta e devolve todas as linhas.
     */
    all(...params: SqlValue[]): unknown[];
    /**
     * Executa um comando de escrita (INSERT, UPDATE ou DELETE).
     */
    run(...params: SqlValue[]): { changes: number | bigint };
  }

  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
  }
}
