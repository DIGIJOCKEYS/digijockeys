import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isFinanceTxType,
  type FinanceEntry,
  type FinanceSource,
  type FinanceTxType,
} from "./types";

type FinanceRow = {
  id: string;
  tx_date: string;
  tx_type: string;
  category: string;
  description: string;
  amount_idr: number | string;
  source: string;
  note: string | null;
  sheet_synced: boolean;
  sheet_row_ref: string | null;
  created_at: string;
  updated_at: string;
};

function toEntry(row: FinanceRow): FinanceEntry {
  const source: FinanceSource =
    row.source === "telegram_bot" || row.source === "google_sheets"
      ? row.source
      : "dashboard";
  return {
    id: row.id,
    txDate: row.tx_date,
    txType: isFinanceTxType(row.tx_type) ? row.tx_type : "expense",
    category: row.category || "Umum",
    description: row.description,
    amountIdr: Number(row.amount_idr) || 0,
    source,
    note: row.note ?? "",
    sheetSynced: Boolean(row.sheet_synced),
    sheetRowRef: row.sheet_row_ref ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("finance_entries"))
  );
}

export async function listFinanceEntries(): Promise<{
  entries: FinanceEntry[];
  tableReady: boolean;
  error: string | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { entries: [], tableReady: false, error: "Database error." };
  }
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { entries: [], tableReady: false, error: "Unauthenticated." };
  }

  const { data, error } = await supabase
    .from("finance_entries")
    .select("*")
    .order("tx_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    if (isMissingTableError(error)) {
      return {
        entries: [],
        tableReady: false,
        error: "Tabel finance_entries belum dibuat di Supabase.",
      };
    }
    return { entries: [], tableReady: true, error: error.message };
  }

  return {
    entries: ((data ?? []) as FinanceRow[]).map(toEntry),
    tableReady: true,
    error: null,
  };
}

export async function createFinanceEntry(input: {
  txDate: string;
  txType: FinanceTxType;
  category: string;
  description: string;
  amountIdr: number;
  note?: string;
}): Promise<{ entry: FinanceEntry | null; error: string | null }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { entry: null, error: "Database error." };
  }
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { entry: null, error: "Unauthenticated." };
  }

  const { data, error } = await supabase
    .from("finance_entries")
    .insert({
      tx_date: input.txDate,
      tx_type: input.txType,
      category: input.category.trim() || "Umum",
      description: input.description.trim(),
      amount_idr: Math.round(input.amountIdr),
      source: "dashboard",
      note: (input.note ?? "").trim(),
      sheet_synced: false,
      created_by: userData.user.id,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { entry: null, error: error?.message ?? "Gagal menyimpan transaksi." };
  }
  return { entry: toEntry(data as FinanceRow), error: null };
}

export async function deleteFinanceEntry(
  id: string,
): Promise<{ ok: boolean; error: string | null }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database error." };
  }
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, error: "Unauthenticated." };
  }

  const { error } = await supabase.from("finance_entries").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}
