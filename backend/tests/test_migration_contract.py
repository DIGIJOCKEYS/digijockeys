import re
import tomllib
from pathlib import Path

MIGRATION = (
    Path(__file__).resolve().parents[2]
    / "supabase"
    / "migrations"
    / "20261127000100_create_monitoring_snapshots.sql"
)


def test_snapshot_migration_is_append_only_and_default_denies_anonymous_access():
    sql = MIGRATION.read_text(encoding="utf-8").lower()

    assert "enable row level security" in sql
    assert "force row level security" in sql
    assert "revoke all on table public.monitoring_snapshots" in sql
    assert re.search(
        r"grant\s+select\s+on table public\.monitoring_snapshots to authenticated",
        sql,
    )
    assert re.search(
        r"grant\s+select,\s*insert\s+on table public\.monitoring_snapshots to service_role",
        sql,
    )
    assert not re.search(
        r"grant\s+[^;]+\s+on table public\.monitoring_snapshots to anon",
        sql,
    )
    assert "monitoring_snapshots_authenticated_read" in sql
    assert "to authenticated\n    using (true)" in sql
    assert "monitoring_snapshots_append_only" in sql
    assert "monitoring_snapshots_no_truncate" in sql
    assert "before update or delete" in sql
    assert "before truncate" in sql


def test_snapshot_migration_has_no_fake_records_or_retention_job():
    sql = MIGRATION.read_text(encoding="utf-8").lower()

    assert "insert into public.monitoring_snapshots" not in sql
    assert "delete from public.monitoring_snapshots" not in sql
    assert "cron.schedule" not in sql


def test_local_supabase_defaults_do_not_seed_or_enable_signup_or_realtime():
    config_text = (
        MIGRATION.parents[1].joinpath("config.toml").read_text(encoding="utf-8")
    )
    config = tomllib.loads(config_text)

    assert config["db"]["seed"]["enabled"] is False
    assert config["realtime"]["enabled"] is False
    assert config["auth"]["enable_signup"] is False
    assert config["auth"]["email"]["enable_signup"] is False
