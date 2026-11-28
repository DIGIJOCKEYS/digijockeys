export type FinanceTxType = "income" | "expense";
export type FinanceSource = "telegram_bot" | "dashboard" | "google_sheets";

export const FINANCE_CATEGORIES = [
  "Jasa Tech",
  "Desain Kreatif",
  "Akademik",
  "Iklan & Marketing",
  "Infra & API",
  "Operasional",
  "Umum",
] as const;

export type FinanceEntry = {
  id: string;
  txDate: string;
  txType: FinanceTxType;
  category: string;
  description: string;
  amountIdr: number;
  source: FinanceSource;
  note: string;
  sheetSynced: boolean;
  sheetRowRef: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FinanceSummary = {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  monthIncome: number;
  monthExpense: number;
  syncedCount: number;
  pendingSyncCount: number;
  byCategory: {
    category: string;
    income: number;
    expense: number;
  }[];
};

export function isFinanceTxType(value: unknown): value is FinanceTxType {
  return value === "income" || value === "expense";
}

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function summarizeFinanceEntries(
  entries: FinanceEntry[],
  monthPrefix: string = new Date().toISOString().slice(0, 7),
): FinanceSummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let monthIncome = 0;
  let monthExpense = 0;
  let syncedCount = 0;
  let pendingSyncCount = 0;
  const catMap = new Map<string, { income: number; expense: number }>();

  for (const e of entries) {
    if (e.txType === "income") {
      totalIncome += e.amountIdr;
      if (e.txDate.startsWith(monthPrefix)) monthIncome += e.amountIdr;
    } else {
      totalExpense += e.amountIdr;
      if (e.txDate.startsWith(monthPrefix)) monthExpense += e.amountIdr;
    }
    if (e.sheetSynced) syncedCount += 1;
    else pendingSyncCount += 1;

    const bucket = catMap.get(e.category) ?? { income: 0, expense: 0 };
    if (e.txType === "income") bucket.income += e.amountIdr;
    else bucket.expense += e.amountIdr;
    catMap.set(e.category, bucket);
  }

  const byCategory = Array.from(catMap.entries())
    .map(([category, vals]) => ({ category, ...vals }))
    .sort((a, b) => b.income + b.expense - (a.income + a.expense));

  return {
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    monthIncome,
    monthExpense,
    syncedCount,
    pendingSyncCount,
    byCategory,
  };
}
