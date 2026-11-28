import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { FinancePage } from "@/components/mission-control/finance-page";
import { listFinanceEntries } from "@/lib/finance/finance-store";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Finance",
};

export default async function FinanceRoute() {
  const view = await loadMissionControlView();
  if (!view) redirect("/login?next=/finance");

  const result = await listFinanceEntries();
  const sheetId = process.env.DJ_FINANCE_SHEET_ID?.trim();
  const sheetUrl = sheetId
    ? `https://docs.google.com/spreadsheets/d/${sheetId}/edit`
    : "https://docs.google.com/spreadsheets/d/1Fwcz-qZs5NBXF2eMMGfuLB7O_HIitpjK1-328NZuONc/edit";

  return (
    <FinancePage
      initialEntries={result.entries}
      tableReady={result.tableReady}
      loadError={result.error}
      sheetUrl={sheetUrl}
    />
  );
}
