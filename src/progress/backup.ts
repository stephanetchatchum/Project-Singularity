/**
 * Backups: everything on this device in one JSON file, and back again.
 * Restoring replaces current data, so the UI asks first.
 */
import { db } from "../data/db";

export const BACKUP_APP = "computational-science-academy";
const TABLES = [
  "projectState",
  "stageState",
  "lessonRuns",
  "evidence",
  "notes",
  "reviewCards",
  "meta",
] as const;
type TableName = (typeof TABLES)[number];

export interface Backup {
  app: typeof BACKUP_APP;
  schema: number;
  exportedAt: string;
  tables: Record<TableName, unknown[]>;
}

export async function exportBackup(): Promise<Backup> {
  const tables = {} as Record<TableName, unknown[]>;
  for (const t of TABLES) tables[t] = await db.table(t).toArray();
  return { app: BACKUP_APP, schema: db.verno, exportedAt: new Date().toISOString(), tables };
}

/** Checks a file before anything is replaced. Returns a reason when it can't be used. */
export function backupProblem(data: unknown): string | null {
  const b = data as Partial<Backup>;
  if (!b || b.app !== BACKUP_APP) return "This file is not an academy backup.";
  if (typeof b.schema !== "number" || b.schema > db.verno)
    return "This backup comes from a newer version of the academy. Update first.";
  // Older backups may lack newer tables (e.g. reviewCards); those restore as empty.
  if (!b.tables || !TABLES.every((t) => Array.isArray(b.tables![t] ?? [])))
    return "The backup is incomplete.";
  return null;
}

export async function importBackup(data: Backup): Promise<void> {
  const problem = backupProblem(data);
  if (problem) throw new Error(problem);
  await db.transaction(
    "rw",
    TABLES.map((t) => db.table(t)),
    async () => {
      for (const t of TABLES) {
        await db.table(t).clear();
        await db.table(t).bulkAdd(data.tables[t] ?? []);
      }
    },
  );
}
