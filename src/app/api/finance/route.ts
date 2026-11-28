import { NextResponse } from "next/server";

import {
  createFinanceEntry,
  listFinanceEntries,
} from "@/lib/finance/finance-store";
import { isFinanceTxType } from "@/lib/finance/types";

export async function GET() {
  const result = await listFinanceEntries();
  if (result.error === "Unauthenticated.") {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const txType = body.txType;
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "Umum";
  const txDate =
    typeof body.txDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.txDate)
      ? body.txDate
      : new Date().toISOString().slice(0, 10);
  const amountIdr = Number(body.amountIdr);
  const note = typeof body.note === "string" ? body.note : "";

  if (!isFinanceTxType(txType)) {
    return NextResponse.json({ error: "txType must be income or expense" }, { status: 400 });
  }
  if (!description) {
    return NextResponse.json({ error: "Deskripsi wajib diisi" }, { status: 400 });
  }
  if (!Number.isFinite(amountIdr) || amountIdr <= 0) {
    return NextResponse.json({ error: "Nominal harus > 0" }, { status: 400 });
  }

  const res = await createFinanceEntry({
    txDate,
    txType,
    category,
    description,
    amountIdr,
    note,
  });

  if (res.error === "Unauthenticated.") {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
  if (res.error || !res.entry) {
    return NextResponse.json({ error: res.error ?? "Insert failed" }, { status: 500 });
  }
  return NextResponse.json({ entry: res.entry }, { status: 201 });
}
