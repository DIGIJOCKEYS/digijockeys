import { describe, expect, it } from "vitest";

import {
  formatIdr,
  isFinanceTxType,
  summarizeFinanceEntries,
  type FinanceEntry,
} from "../types";

const sampleEntries: FinanceEntry[] = [
  {
    id: "1",
    txDate: "2026-11-28",
    txType: "income",
    category: "Jasa Tech",
    description: "DP Website",
    amountIdr: 1500000,
    source: "telegram_bot",
    note: "",
    sheetSynced: true,
    sheetRowRef: "Transaksi!A2:I2",
    createdAt: "2026-11-28T01:00:00Z",
    updatedAt: "2026-11-28T01:00:00Z",
  },
  {
    id: "2",
    txDate: "2026-11-28",
    txType: "expense",
    category: "Infra & API",
    description: "Topup OpenRouter",
    amountIdr: 250000,
    source: "dashboard",
    note: "",
    sheetSynced: false,
    sheetRowRef: null,
    createdAt: "2026-11-28T02:00:00Z",
    updatedAt: "2026-11-28T02:00:00Z",
  },
];

describe("finance helpers", () => {
  it("validates tx type and formats IDR", () => {
    expect(isFinanceTxType("income")).toBe(true);
    expect(isFinanceTxType("expense")).toBe(true);
    expect(isFinanceTxType("transfer")).toBe(false);
    expect(formatIdr(1500000)).toContain("1.500.000");
  });

  it("summarizes totals, month totals, sync counts, and categories", () => {
    const summary = summarizeFinanceEntries(sampleEntries, "2026-11");
    expect(summary.totalIncome).toBe(1500000);
    expect(summary.totalExpense).toBe(250000);
    expect(summary.netBalance).toBe(1250000);
    expect(summary.monthIncome).toBe(1500000);
    expect(summary.monthExpense).toBe(250000);
    expect(summary.syncedCount).toBe(1);
    expect(summary.pendingSyncCount).toBe(1);
    expect(summary.byCategory[0]).toEqual({
      category: "Jasa Tech",
      income: 1500000,
      expense: 0,
    });
  });
});
