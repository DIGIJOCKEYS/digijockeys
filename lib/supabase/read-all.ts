import { createClient } from './client';

/** Every row of a table. The API gives at most 1000 at a time, and a missing row would make totals wrong. Throws when reading fails. */
export async function readAll<Row>(table: string, columns: string): Promise<Row[]> {
  const db = createClient();
  const rows: Row[] = [];
  for (;;) {
    const { data, count, error } = await db.from(table).select(columns, { count: 'exact' }).order('created_at').order('id').range(rows.length, rows.length + 999);
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (!data.length || rows.length >= (count ?? 0)) return rows;
  }
}
