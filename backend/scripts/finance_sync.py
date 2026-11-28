#!/usr/bin/env python3
"""Two-way sync between Supabase finance_entries and Google Sheet 'Digijockeys Finance'.

Commands:
  python3 backend/scripts/finance_sync.py record --type income --amount 500000 --category "Jasa Tech" --description "DP Website" [--date 2026-11-28] [--note "..."] [--source telegram_bot]
  python3 backend/scripts/finance_sync.py sync
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import uuid
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

import httpx


def _load_env_file(path: Path) -> None:
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def _get_config() -> tuple[str, str, str]:
    repo_root = Path(__file__).resolve().parents[2]
    _load_env_file(repo_root / "backend" / ".env")
    _load_env_file(repo_root / ".env.local")
    url = os.environ.get("DJ_SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL") or ""
    key = os.environ.get("DJ_SUPABASE_SERVICE_ROLE_KEY") or ""
    sheet_id = os.environ.get("DJ_FINANCE_SHEET_ID") or ""
    if not url or not key or not sheet_id:
        raise RuntimeError(
            "Missing DJ_SUPABASE_URL, DJ_SUPABASE_SERVICE_ROLE_KEY, or DJ_FINANCE_SHEET_ID"
        )
    return url.rstrip("/"), key, sheet_id


def _sb_headers(key: str, prefer: str | None = None) -> dict[str, str]:
    h = {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }
    if prefer:
        h["Prefer"] = prefer
    return h


def _gws_append_row(sheet_id: str, values: list[Any]) -> str | None:
    csv_line = ",".join(str(v).replace(",", " ").replace("\n", " ") for v in values)
    proc = subprocess.run(
        ["gws", "sheets", "+append", "--spreadsheet", sheet_id, "--values", csv_line],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"gws append failed: {proc.stderr.strip() or proc.stdout.strip()}")
    try:
        # stdout may contain "Using keyring backend: ..." before JSON
        idx = proc.stdout.find("{")
        if idx != -1:
            data = json.loads(proc.stdout[idx:])
            return data.get("updates", {}).get("updatedRange")
    except Exception:
        pass
    return None


def _gws_read_rows(sheet_id: str, cell_range: str = "Transaksi!A2:I1000") -> list[list[str]]:
    proc = subprocess.run(
        ["gws", "sheets", "+read", "--spreadsheet", sheet_id, "--range", cell_range],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"gws read failed: {proc.stderr.strip() or proc.stdout.strip()}")
    idx = proc.stdout.find("{")
    if idx == -1:
        return []
    data = json.loads(proc.stdout[idx:])
    return data.get("values", []) or []


def record_entry(args: argparse.Namespace) -> dict[str, Any]:
    url, key, sheet_id = _get_config()
    entry_id = str(uuid.uuid4())
    tx_date = args.date or date.today().isoformat()
    created_at = datetime.now(timezone.utc).isoformat()
    row_ref = _gws_append_row(
        sheet_id,
        [
            entry_id,
            tx_date,
            args.type,
            args.category,
            args.description,
            int(args.amount),
            args.source,
            args.note or "",
            created_at,
        ],
    )
    payload = {
        "id": entry_id,
        "tx_date": tx_date,
        "tx_type": args.type,
        "category": args.category,
        "description": args.description,
        "amount_idr": int(args.amount),
        "source": args.source,
        "note": args.note or "",
        "sheet_synced": True,
        "sheet_row_ref": row_ref,
    }
    resp = httpx.post(
        f"{url}/rest/v1/finance_entries",
        headers=_sb_headers(key, "return=representation"),
        json=payload,
        timeout=20.0,
    )
    resp.raise_for_status()
    return {"ok": True, "entry": resp.json()[0], "sheet_row_ref": row_ref}


def sync_all() -> dict[str, Any]:
    url, key, sheet_id = _get_config()
    # 1. Push unsynced Supabase rows -> Google Sheets
    unsynced_resp = httpx.get(
        f"{url}/rest/v1/finance_entries?sheet_synced=eq.false&order=tx_date.asc,created_at.asc",
        headers=_sb_headers(key),
        timeout=20.0,
    )
    unsynced_resp.raise_for_status()
    unsynced = unsynced_resp.json()
    pushed = 0
    for row in unsynced:
        row_ref = _gws_append_row(
            sheet_id,
            [
                row["id"],
                row["tx_date"],
                row["tx_type"],
                row["category"],
                row["description"],
                row["amount_idr"],
                row.get("source", "dashboard"),
                row.get("note", ""),
                row.get("created_at", ""),
            ],
        )
        patch_resp = httpx.patch(
            f"{url}/rest/v1/finance_entries?id=eq.{row['id']}",
            headers=_sb_headers(key, "return=minimal"),
            json={"sheet_synced": True, "sheet_row_ref": row_ref},
            timeout=20.0,
        )
        patch_resp.raise_for_status()
        pushed += 1

    # 2. Pull manual rows from Google Sheets -> Supabase
    existing_resp = httpx.get(
        f"{url}/rest/v1/finance_entries?select=id",
        headers=_sb_headers(key),
        timeout=20.0,
    )
    existing_resp.raise_for_status()
    known_ids = {r["id"] for r in existing_resp.json()}

    sheet_rows = _gws_read_rows(sheet_id)
    pulled = 0
    for idx, cols in enumerate(sheet_rows, start=2):
        if len(cols) < 6:
            continue
        raw_id = cols[0].strip()
        tx_date = cols[1].strip() or date.today().isoformat()
        tx_type_raw = cols[2].strip().lower()
        tx_type = "income" if tx_type_raw in ("income", "pemasukan", "masuk") else "expense" if tx_type_raw in ("expense", "pengeluaran", "keluar") else None
        if not tx_type:
            continue
        category = cols[3].strip() or "Umum"
        description = cols[4].strip()
        try:
            amount = int(float(cols[5].replace(".", "").replace(",", "").strip()))
        except ValueError:
            continue
        if not description or amount <= 0:
            continue

        entry_id = raw_id
        try:
            uuid.UUID(entry_id)
        except ValueError:
            entry_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"sheet-row-{idx}-{tx_date}-{description}-{amount}"))

        if entry_id in known_ids:
            continue

        note = cols[7].strip() if len(cols) > 7 else ""
        insert_resp = httpx.post(
            f"{url}/rest/v1/finance_entries",
            headers=_sb_headers(key, "return=minimal"),
            json={
                "id": entry_id,
                "tx_date": tx_date,
                "tx_type": tx_type,
                "category": category,
                "description": description,
                "amount_idr": amount,
                "source": "google_sheets",
                "note": note,
                "sheet_synced": True,
                "sheet_row_ref": f"Transaksi!A{idx}:I{idx}",
            },
            timeout=20.0,
        )
        insert_resp.raise_for_status()
        known_ids.add(entry_id)
        pulled += 1

    return {"ok": True, "pushed_to_sheet": pushed, "pulled_from_sheet": pulled}


def main() -> int:
    parser = argparse.ArgumentParser(description="Digijockeys Finance sync")
    sub = parser.add_subparsers(dest="cmd", required=True)

    rec = sub.add_parser("record")
    rec.add_argument("--type", required=True, choices=["income", "expense"])
    rec.add_argument("--amount", required=True, type=int)
    rec.add_argument("--category", default="Umum")
    rec.add_argument("--description", required=True)
    rec.add_argument("--date", default=None)
    rec.add_argument("--note", default="")
    rec.add_argument("--source", default="telegram_bot", choices=["telegram_bot", "dashboard", "google_sheets"])

    sub.add_parser("sync")
    args = parser.parse_args()

    if args.cmd == "record":
        print(json.dumps(record_entry(args), indent=2))
    elif args.cmd == "sync":
        print(json.dumps(sync_all(), indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
