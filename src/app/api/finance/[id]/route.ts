import { NextResponse } from "next/server";

import { deleteFinanceEntry } from "@/lib/finance/finance-store";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const res = await deleteFinanceEntry(id);
  if (res.error === "Unauthenticated.") {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
  if (!res.ok) {
    return NextResponse.json({ error: res.error ?? "Delete failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
