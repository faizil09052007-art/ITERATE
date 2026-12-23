import { getCloudflareContext } from "@opennextjs/cloudflare";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Cloudflare D1 binding (DB) is not configured and local SQLite database was not found."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export type SqlPrimitive = string | number | null;

export interface D1PreparedStatementLike {
  bind(...values: SqlPrimitive[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ meta?: { changes?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
}

interface NodeSqliteDatabaseLike {
  exec(sql: string): void;
  close?: () => void;
  prepare(sql: string): {
    all(...params: SqlPrimitive[]): unknown[];
    get(...params: SqlPrimitive[]): unknown;
    run(...params: SqlPrimitive[]): { changes?: number | bigint };
  };
}

const CLOUDFLARE_CONTEXT_SYMBOL = Symbol.for("__cloudflare-context__");
let cachedLocalDb: NodeSqliteDatabaseLike | null | undefined;

function getDefaultLocalSqlitePath(): string {
  return process.env.D1_LOCAL_SQLITE_PATH?.trim() || "data/iterate-d1.sqlite";
}

function getLocalNodeSqlite(): NodeSqliteDatabaseLike | null {
  if (process.env.D1_DISABLED === "true") {
    return null;
  }
  if (cachedLocalDb !== undefined) {
    return cachedLocalDb;
  }

  try {
    const getBuiltin = (
      process as unknown as {
        getBuiltinModule?: (id: string) => unknown;
      }
    ).getBuiltinModule;
    if (typeof getBuiltin !== "function") {
      cachedLocalDb = null;
      return null;
    }

    const fs = getBuiltin("node:fs") as typeof import("node:fs") | undefined;
    const path = getBuiltin("node:path") as typeof import("node:path") | undefined;
    const sqlite = getBuiltin("node:sqlite") as
      | { DatabaseSync: new (filename: string) => NodeSqliteDatabaseLike }
      | undefined;

    if (!fs || !path || !sqlite?.DatabaseSync) {
      cachedLocalDb = null;
      return null;
    }

    const resolvedPath = path.resolve(process.cwd(), getDefaultLocalSqlitePath());
    if (!fs.existsSync(resolvedPath)) {
      return null;
    }

    const db = new sqlite.DatabaseSync(resolvedPath);
    db.exec("PRAGMA foreign_keys = ON;");
    cachedLocalDb = db;
    return db;
  } catch {
    cachedLocalDb = null;
    return null;
  }
}

export function resetLocalSqliteCache(): void {
  try {
    cachedLocalDb?.close?.();
  } catch {
    // ignore close error
  }
  cachedLocalDb = undefined;
}

async function getCloudflareD1Binding(): Promise<D1DatabaseLike | null> {
  if (process.env.D1_DISABLED === "true") {
    return null;
  }

  // Fast path: check if OpenNext / Workers runtime already attached context on globalThis
  const globalContext = (
    globalThis as Record<symbol, { env?: { DB?: D1DatabaseLike } } | undefined>
  )[CLOUDFLARE_CONTEXT_SYMBOL];
  if (globalContext?.env?.DB && typeof globalContext.env.DB.prepare === "function") {
    return globalContext.env.DB;
  }

  // Only fall back to async getCloudflareContext when NOT running on local Node SQLite
  if (getLocalNodeSqlite()) {
    return null;
  }

  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as { DB?: D1DatabaseLike } | undefined;
    if (env?.DB && typeof env.DB.prepare === "function") {
      return env.DB;
    }
  } catch {
    // Not running inside Cloudflare Workers / OpenNext context
  }
  return null;
}

export async function getDatabaseBackend(): Promise<
  | { kind: "d1"; db: D1DatabaseLike }
  | { kind: "sqlite"; db: NodeSqliteDatabaseLike }
  | null
> {
  const d1 = await getCloudflareD1Binding();
  if (d1) {
    return { kind: "d1", db: d1 };
  }
  const sqlite = getLocalNodeSqlite();
  if (sqlite) {
    return { kind: "sqlite", db: sqlite };
  }
  return null;
}

export async function isDatabaseConfigured(): Promise<boolean> {
  return (await getDatabaseBackend()) !== null;
}

export async function d1QueryAll<T = Record<string, unknown>>(
  sql: string,
  params: SqlPrimitive[] = []
): Promise<T[]> {
  const backend = await getDatabaseBackend();
  if (!backend) {
    throw new DatabaseNotConfiguredError();
  }
  if (backend.kind === "d1") {
    const stmt = backend.db.prepare(sql);
    const bound = params.length > 0 ? stmt.bind(...params) : stmt;
    const res = await bound.all<T>();
    return res.results ?? [];
  }
  const rows = backend.db.prepare(sql).all(...params) as T[];
  return rows.map((row) =>
    row && typeof row === "object" ? ({ ...row } as T) : row
  );
}

export async function d1QueryOne<T = Record<string, unknown>>(
  sql: string,
  params: SqlPrimitive[] = []
): Promise<T | null> {
  const backend = await getDatabaseBackend();
  if (!backend) {
    throw new DatabaseNotConfiguredError();
  }
  if (backend.kind === "d1") {
    const stmt = backend.db.prepare(sql);
    const bound = params.length > 0 ? stmt.bind(...params) : stmt;
    const row = await bound.first<T>();
    return row ?? null;
  }
  const row = backend.db.prepare(sql).get(...params) as T | undefined;
  return row ? ({ ...row } as T) : null;
}

export async function d1Execute(
  sql: string,
  params: SqlPrimitive[] = []
): Promise<{ changes: number }> {
  const backend = await getDatabaseBackend();
  if (!backend) {
    throw new DatabaseNotConfiguredError();
  }
  if (backend.kind === "d1") {
    const stmt = backend.db.prepare(sql);
    const bound = params.length > 0 ? stmt.bind(...params) : stmt;
    const res = await bound.run();
    return { changes: Number(res.meta?.changes ?? 0) };
  }
  const res = backend.db.prepare(sql).run(...params);
  return { changes: Number(res.changes ?? 0) };
}

export async function d1Batch(
  statements: Array<{ sql: string; params?: SqlPrimitive[] }>
): Promise<void> {
  if (statements.length === 0) return;
  const backend = await getDatabaseBackend();
  if (!backend) {
    throw new DatabaseNotConfiguredError();
  }
  if (backend.kind === "d1") {
    const prepared = statements.map((item) => {
      const stmt = backend.db.prepare(item.sql);
      return item.params && item.params.length > 0
        ? stmt.bind(...item.params)
        : stmt;
    });
    await backend.db.batch(prepared);
    return;
  }

  const db = backend.db;
  db.exec("BEGIN IMMEDIATE;");
  try {
    for (const item of statements) {
      db.prepare(item.sql).run(...(item.params ?? []));
    }
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export async function d1BatchWithResults(
  statements: Array<{ sql: string; params?: SqlPrimitive[] }>
): Promise<Array<{ changes: number }>> {
  if (statements.length === 0) return [];
  const backend = await getDatabaseBackend();
  if (!backend) {
    throw new DatabaseNotConfiguredError();
  }
  if (backend.kind === "d1") {
    const prepared = statements.map((item) => {
      const stmt = backend.db.prepare(item.sql);
      return item.params && item.params.length > 0
        ? stmt.bind(...item.params)
        : stmt;
    });
    const results = (await backend.db.batch(prepared)) as Array<{
      meta?: { changes?: number };
    }>;
    return results.map((r) => ({ changes: Number(r?.meta?.changes ?? 0) }));
  }

  const db = backend.db;
  const out: Array<{ changes: number }> = [];
  db.exec("BEGIN IMMEDIATE;");
  try {
    for (const item of statements) {
      const res = db.prepare(item.sql).run(...(item.params ?? []));
      out.push({ changes: Number(res.changes ?? 0) });
    }
    db.exec("COMMIT;");
    return out;
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export async function checkD1Health(): Promise<{
  databaseConfigured: boolean;
  databaseConnected: boolean;
  driver: "cloudflare-d1" | "local-sqlite" | "unconfigured";
}> {
  const backend = await getDatabaseBackend();
  if (!backend) {
    return {
      databaseConfigured: false,
      databaseConnected: false,
      driver: "unconfigured",
    };
  }
  try {
    await d1QueryOne<{ ok: number }>("SELECT 1 AS ok");
    return {
      databaseConfigured: true,
      databaseConnected: true,
      driver: backend.kind === "d1" ? "cloudflare-d1" : "local-sqlite",
    };
  } catch {
    return {
      databaseConfigured: true,
      databaseConnected: false,
      driver: backend.kind === "d1" ? "cloudflare-d1" : "local-sqlite",
    };
  }
}
