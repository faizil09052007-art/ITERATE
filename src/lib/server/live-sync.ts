import {
  d1Batch,
  d1QueryAll,
  isDatabaseConfigured,
} from "@/lib/server/d1";

export type SyncScope = "catalog" | "stock" | "settings" | "admin_ops";

export interface LiveVersions {
  catalog: number;
  stock: number;
  settings: number;
  admin_ops?: number;
}

export async function bumpSyncVersions(scopes: SyncScope[]): Promise<void> {
  if (scopes.length === 0) return;
  try {
    if (!(await isDatabaseConfigured())) return;
    const unique = Array.from(new Set(scopes));
    const now = new Date().toISOString();
    await d1Batch(
      unique.map((scope) => ({
        sql: `INSERT INTO sync_versions (scope, version, updated_at)
              VALUES (?, 2, ?)
              ON CONFLICT(scope) DO UPDATE SET
                version = version + 1,
                updated_at = excluded.updated_at`,
        params: [scope, now],
      }))
    );
  } catch {
    // Non-fatal if sync_versions table is absent in legacy test DB
  }
}

export async function getLiveVersions(
  includeAdmin = false
): Promise<LiveVersions> {
  const defaults: LiveVersions = includeAdmin
    ? { catalog: 1, stock: 1, settings: 1, admin_ops: 1 }
    : { catalog: 1, stock: 1, settings: 1 };

  try {
    if (!(await isDatabaseConfigured())) return defaults;
    const where = includeAdmin
      ? ""
      : "WHERE scope IN ('catalog', 'stock', 'settings')";
    const rows = await d1QueryAll<{ scope: SyncScope; version: number }>(
      `SELECT scope, version FROM sync_versions ${where}`
    );
    const out: LiveVersions = { ...defaults };
    for (const row of rows) {
      if (row.scope in out) {
        out[row.scope] = Number(row.version ?? 1);
      }
    }
    return out;
  } catch {
    return defaults;
  }
}
