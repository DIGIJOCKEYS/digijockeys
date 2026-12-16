import { createClient } from './client';

/** Every row of a table, or those that equal `match` and were made from `since` on. The API gives at most 1000 at a time, and a missing row would make totals wrong. Throws when reading fails. */
export async function readAll<Row>(table: string, columns: string, { match = {}, since = null }: { match?: Record<string, string>; since?: string | null } = {}): Promise<Row[]> {
  const db = createClient();
  const rows: Row[] = [];
  for (;;) {
    const query = db.from(table).select(columns, { count: 'exact' }).match(match);
    const { data, count, error } = await (since ? query.gte('created_at', since) : query).order('created_at').order('id').range(rows.length, rows.length + 999);
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (!data.length || rows.length >= (count ?? 0)) return rows;
  }
}
