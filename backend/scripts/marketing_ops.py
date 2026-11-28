#!/usr/bin/env python3
"""
Marketing Operations Script for Digijockeys.
Handles:
1. draft: Uploads draft asset to Google Drive ('Marketing Konten' folder) + records to Supabase content_items.
2. schedule: Schedules post to Repliz (Instagram @digijockeys__) + inserts event to Google Calendar + updates Supabase.
3. list-drafts: Lists drafts awaiting user review.
4. overview: Shows Repliz account status & upcoming schedules.
"""

import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional, Dict, Any, List
import httpx

REPO_ROOT = Path("/home/ubuntu/projects/digijockyes-office")
DRIVE_FOLDER_ID = "1WD2X7yRbYUNKA2kK764IFgT90pKOx2K2"  # 'Marketing Konten'
DEFAULT_REPLIZ_ACCOUNT_ID = "6b0a9cabfc43f81b78e0c47c"  # @digijockeys__


def load_env() -> Dict[str, str]:
    env_vars: Dict[str, str] = {}
    for candidate in [REPO_ROOT / ".env.local", REPO_ROOT / "backend" / ".env"]:
        if candidate.exists():
            for line in candidate.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    env_vars[k.strip()] = v.strip().strip('"').strip("'")
    return env_vars


ENV = load_env()
SUPABASE_URL = ENV.get("DJ_SUPABASE_URL") or ENV.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = ENV.get("DJ_SUPABASE_SERVICE_ROLE_KEY") or ENV.get("SUPABASE_SERVICE_ROLE_KEY", "")
REPLIZ_ACCESS_KEY = ENV.get("REPLIZ_ACCESS_KEY", "")
REPLIZ_SECRET_KEY = ENV.get("REPLIZ_SECRET_KEY", "")


def get_supabase_headers() -> Dict[str, str]:
    if not SUPABASE_KEY:
        raise RuntimeError("Supabase service role key not configured.")
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }


def get_repliz_headers() -> Dict[str, str]:
    if not REPLIZ_ACCESS_KEY or not REPLIZ_SECRET_KEY:
        raise RuntimeError("Repliz credentials not configured.")
    auth_str = base64.b64encode(f"{REPLIZ_ACCESS_KEY}:{REPLIZ_SECRET_KEY}".encode()).decode()
    return {
        "Authorization": f"Basic {auth_str}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }


def upload_to_drive(local_file_path: Path, drive_filename: str) -> Dict[str, Any]:
    """Uploads a file to the Marketing Konten Google Drive folder via gws CLI."""
    if not local_file_path.exists():
        raise FileNotFoundError(f"Local file {local_file_path} not found.")

    # gws requires upload path relative to cwd or inside cwd
    workdir = local_file_path.parent
    rel_path = local_file_path.name

    body_meta = {
        "name": drive_filename,
        "parents": [DRIVE_FOLDER_ID],
    }

    cmd = [
        "gws",
        "drive",
        "files",
        "create",
        "--upload",
        rel_path,
        "--json",
        json.dumps(body_meta),
    ]

    res = subprocess.run(cmd, cwd=str(workdir), capture_output=True, text=True, check=True)
    out_lines = [l for l in res.stdout.splitlines() if not l.startswith("Using keyring backend")]
    raw_json = "\n".join(out_lines)
    return json.loads(raw_json)


def insert_calendar_event(summary: str, description: str, start_iso: str) -> Dict[str, Any]:
    """Inserts a marketing release event into Google Calendar."""
    try:
        raw = start_iso.strip()
        if "+" not in raw and not raw.endswith("Z"):
            raw += "+07:00"
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except Exception:
        dt = datetime.now(timezone(timedelta(hours=7))) + timedelta(days=1)
    end_dt = dt + timedelta(hours=1)

    event_body = {
        "summary": summary,
        "description": description,
        "start": {"dateTime": dt.isoformat()},
        "end": {"dateTime": end_dt.isoformat()},
    }

    cmd = [
        "gws",
        "calendar",
        "events",
        "insert",
        "--params",
        json.dumps({"calendarId": "primary"}),
        "--json",
        json.dumps(event_body),
    ]

    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    out_lines = [l for l in res.stdout.splitlines() if not l.startswith("Using keyring backend")]
    return json.loads("\n".join(out_lines))


def cmd_draft(args: argparse.Namespace) -> None:
    """Save content draft locally + upload to Google Drive + record to Supabase."""
    title: str = args.title.strip()
    caption: str = args.caption.strip()
    post_type: str = args.post_type.strip()
    pillar: str = args.pillar.strip()
    brief: str = args.brief.strip() if args.brief else ""

    # Ensure draft asset exists
    asset_path: Optional[Path] = None
    if args.file:
        asset_path = Path(args.file).resolve()
        if not asset_path.exists():
            sys.exit(f"Error: File {args.file} tidak ditemukan.")
    else:
        # Create a formatted markdown draft file
        drafts_dir = REPO_ROOT / "marketing_drafts"
        drafts_dir.mkdir(parents=True, exist_ok=True)
        safe_title = "".join(c if c.isalnum() else "_" for c in title)[:40]
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        asset_path = drafts_dir / f"draft_{timestamp}_{safe_title}.md"

        content_md = f"""# Draft Konten: {title}
- **Tanggal Dibuat**: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
- **Target Platform**: Instagram (@digijockeys__)
- **Tipe Konten**: {post_type}
- **Pillar**: {pillar}
- **Status**: Menunggu Review User

## Brief & Tujuan
{brief if brief else 'Meningkatkan views, engagement, dan profil visit Instagram Digijockeys.'}

## Caption & Copy Lengkap
```
{caption}
```

## Aset Visual / Script
{args.script or '(Teks konten di atas / visual disiapkan saat jadwal posting)'}
"""
        asset_path.write_text(content_md, encoding="utf-8")

    # Upload to Google Drive
    drive_filename = args.file_name or asset_path.name
    drive_res = upload_to_drive(asset_path, drive_filename)
    drive_id = drive_res.get("id")
    drive_link = f"https://drive.google.com/file/d/{drive_id}/view"

    # Map post_type and pillar to DB check constraints
    db_post_type = "album" if post_type == "carousel" else post_type
    if db_post_type not in ("text", "image", "video", "reel", "album", "story"):
        db_post_type = "image"

    db_pillar = pillar if pillar in ("tech_edu", "academic", "promo") else "tech_edu"

    # Save to Supabase
    headers = get_supabase_headers()
    sb_payload = {
        "title": title,
        "brief": brief or f"Google Drive: {drive_link}",
        "draft_caption": caption,
        "review_note": f"Aset tersimpan di Google Drive: {drive_link}",
        "platform": "instagram",
        "pillar": db_pillar,
        "post_type": db_post_type,
        "media_urls": [drive_link],
        "status": "review",  # Menunggu approval
        "assigned_to": "marketing-manager",
    }

    with httpx.Client(timeout=15) as client:
        r = client.post(
            f"{SUPABASE_URL}/rest/v1/content_items",
            headers=headers,
            json=sb_payload,
        )
        if r.status_code not in (200, 201):
            sys.exit(f"Error saving to Supabase: {r.status_code} {r.text}")
        created_item = r.json()[0]

    output = {
        "status": "draft_created_awaiting_approval",
        "id": created_item.get("id"),
        "title": title,
        "platform": "instagram",
        "post_type": post_type,
        "drive_file_id": drive_id,
        "drive_link": drive_link,
        "review_status": "MENUNGGU_PERSETUJUAN_USER",
        "instructions": "Dilarang mempublikasikan atau menjadwalkan upload sebelum user menyetujui draft ini.",
    }
    print(json.dumps(output, indent=2))


def cmd_schedule(args: argparse.Namespace) -> None:
    """Schedule post via Repliz to Instagram & insert Google Calendar event."""
    draft_id: Optional[str] = args.draft_id
    schedule_time: str = args.time.strip()
    media_url: str = args.media_url.strip() if args.media_url else ""
    caption: str = args.caption.strip() if args.caption else ""
    title: str = args.title.strip() if args.title else ""
    post_type: str = args.post_type.strip() if args.post_type else "image"

    headers_sb = get_supabase_headers()

    # If draft_id is provided, fetch details from Supabase
    if draft_id:
        with httpx.Client(timeout=15) as client:
            r = client.get(
                f"{SUPABASE_URL}/rest/v1/content_items?id=eq.{draft_id}&select=*",
                headers=headers_sb,
            )
            if r.status_code == 200 and r.json():
                item = r.json()[0]
                # Guard: ensure item is not failed or already scheduled
                if item.get("status") == "scheduled":
                    sys.exit(f"Error: Draft {draft_id} sudah pernah dijadwalkan sebelumnya.")
                if not title:
                    title = item.get("title", "")
                if not caption:
                    caption = item.get("draft_caption", "")
                if not post_type:
                    post_type = item.get("post_type", "image")

    if not caption:
        sys.exit("Error: Caption tidak boleh kosong.")

    # Call Repliz API to schedule
    headers_repliz = get_repliz_headers()
    medias: List[Dict[str, str]] = []
    if media_url:
        medias.append({
            "type": "video" if post_type in ("video", "reel") else "image",
            "url": media_url,
            "thumbnail": "",
            "alt": title,
        })

    repliz_payload = {
        "title": title or "Post Instagram Digijockeys",
        "description": caption,
        "topic": "digijockeys",
        "type": post_type if post_type in ("text", "image", "carousel", "video", "reel", "story") else "image",
        "medias": medias,
        "meta": {"title": "", "description": "", "url": ""},
        "scheduleAt": schedule_time,
        "accountId": DEFAULT_REPLIZ_ACCOUNT_ID,
    }

    with httpx.Client(timeout=15) as client:
        r = client.post(
            "https://api.repliz.com/public/schedule",
            headers=headers_repliz,
            json=repliz_payload,
        )
        if r.status_code not in (200, 201):
            sys.exit(f"Error Repliz API: {r.status_code} {r.text}")
        repliz_res = r.json()
        schedule_id = repliz_res.get("data", {}).get("_id") or repliz_res.get("_id") or repliz_res.get("id")

    # Insert into Google Calendar
    cal_summary = f"[Instagram] {title or 'Jadwal Upload IG Digijockeys'}"
    cal_desc = f"Akun: @digijockeys__\nTipe: {post_type}\nJadwal: {schedule_time}\nCaption:\n{caption[:300]}..."
    cal_res = insert_calendar_event(cal_summary, cal_desc, schedule_time)
    cal_event_id = cal_res.get("id")

    # Update Supabase status to scheduled
    if draft_id:
        update_payload = {
            "status": "scheduled",
            "scheduled_at": schedule_time,
            "repliz_account_id": DEFAULT_REPLIZ_ACCOUNT_ID,
            "repliz_schedule_id": str(schedule_id),
            "repliz_status": "scheduled",
            "review_note": f"Disetujui user. Terjadwal di Repliz ({schedule_id}) dan Google Calendar ({cal_event_id}).",
        }
        with httpx.Client(timeout=15) as client:
            client.patch(
                f"{SUPABASE_URL}/rest/v1/content_items?id=eq.{draft_id}",
                headers=headers_sb,
                json=update_payload,
            )

    output = {
        "status": "scheduled_successfully",
        "draft_id": draft_id,
        "title": title,
        "schedule_time": schedule_time,
        "repliz_schedule_id": schedule_id,
        "calendar_event_id": cal_event_id,
        "account": "@digijockeys__",
    }
    print(json.dumps(output, indent=2))


def cmd_list_drafts(_args: argparse.Namespace) -> None:
    headers = get_supabase_headers()
    with httpx.Client(timeout=15) as client:
        r = client.get(
            f"{SUPABASE_URL}/rest/v1/content_items?status=in.(brief,draft,review,approved)&order=updated_at.desc&limit=20",
            headers=headers,
        )
        if r.status_code != 200:
            sys.exit(f"Error fetching drafts: {r.status_code} {r.text}")
        items = r.json()
        print(json.dumps({"count": len(items), "drafts": items}, indent=2))


def cmd_overview(_args: argparse.Namespace) -> None:
    headers = get_repliz_headers()
    with httpx.Client(timeout=15) as client:
        r_acc = client.get("https://api.repliz.com/public/account?page=1&limit=10", headers=headers)
        r_sch = client.get("https://api.repliz.com/public/schedule?page=1&limit=10", headers=headers)

        accs = r_acc.json() if r_acc.status_code == 200 else {}
        schs = r_sch.json() if r_sch.status_code == 200 else {}

        print(json.dumps({
            "accounts": accs.get("docs", []),
            "schedules": schs.get("docs", []),
        }, indent=2))


def main() -> None:
    parser = argparse.ArgumentParser(description="Digijockeys Marketing Operations CLI")
    subparsers = parser.add_subparsers(dest="command", required=True)

    # Subcommand: draft
    p_draft = subparsers.add_parser("draft", help="Save draft to Google Drive & Supabase")
    p_draft.add_argument("--title", required=True, help="Title of content")
    p_draft.add_argument("--caption", required=True, help="Full caption + hashtags")
    p_draft.add_argument("--platform", default="instagram", help="Platform (default: instagram)")
    p_draft.add_argument("--post-type", default="image", choices=["text", "image", "carousel", "video", "reel", "story"])
    p_draft.add_argument("--pillar", default="tech_edu", choices=["tech_edu", "promo", "behind_the_scene", "case_study", "meme_relatable"])
    p_draft.add_argument("--brief", default="", help="Content brief / goal")
    p_draft.add_argument("--file", default="", help="Path to local asset / document")
    p_draft.add_argument("--file-name", default="", help="Custom filename in Google Drive")
    p_draft.add_argument("--script", default="", help="Video script or carousel text")

    # Subcommand: schedule
    p_sched = subparsers.add_parser("schedule", help="Schedule approved draft to Instagram via Repliz & Calendar")
    p_sched.add_argument("--draft-id", default="", help="Supabase content item ID")
    p_sched.add_argument("--time", required=True, help="Schedule time (ISO 8601 or YYYY-MM-DDTHH:MM:SS+07:00)")
    p_sched.add_argument("--media-url", default="", help="Public URL of the media file")
    p_sched.add_argument("--title", default="", help="Post title override")
    p_sched.add_argument("--caption", default="", help="Caption override")
    p_sched.add_argument("--post-type", default="image", choices=["text", "image", "carousel", "video", "reel", "story"])

    # Subcommand: list-drafts
    subparsers.add_parser("list-drafts", help="List drafts awaiting review")

    # Subcommand: overview
    subparsers.add_parser("overview", help="View accounts and scheduled posts")

    args = parser.parse_args()
    if args.command == "draft":
        cmd_draft(args)
    elif args.command == "schedule":
        cmd_schedule(args)
    elif args.command == "list-drafts":
        cmd_list_drafts(args)
    elif args.command == "overview":
        cmd_overview(args)


if __name__ == "__main__":
    main()
