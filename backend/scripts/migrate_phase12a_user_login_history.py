"""Idempotent Phase 12A migration: create user_login_history without modifying existing tables.

Usage examples:
  Inspect local SQLite without writing:
    backend/.venv/Scripts/python.exe backend/scripts/migrate_phase12a_user_login_history.py --dry-run

  Apply to an isolated temporary SQLite database:
    backend/.venv/Scripts/python.exe backend/scripts/migrate_phase12a_user_login_history.py --apply --db-path path/to/test.db

  Apply to local SQLite database (backend/kerala_explorer.db):
    backend/.venv/Scripts/python.exe backend/scripts/migrate_phase12a_user_login_history.py --apply

  Dry-run against production PostgreSQL (explicit .env.cloud, read-only):
    backend/.venv/Scripts/python.exe backend/scripts/migrate_phase12a_user_login_history.py --postgres --dry-run
"""

from __future__ import annotations

import argparse
import json
import sqlite3
import sys
from pathlib import Path
from typing import Any

from dotenv import dotenv_values
from sqlalchemy import Engine, create_engine, inspect, text

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import create_configured_engine, is_postgres_url  # noqa: E402
import models  # noqa: E402

DEFAULT_LOCAL_SQLITE = BACKEND_DIR / "kerala_explorer.db"
DEFAULT_ENV_CLOUD = BACKEND_DIR / ".env.cloud"

EXISTING_TABLES = (
    "users",
    "destinations",
    "conversations",
    "chat_history",
    "saved_destinations",
    "itineraries",
)

EXPECTED_INDEXES = (
    ("ix_user_login_history_user_id", "(user_id)"),
    ("ix_user_login_history_login_at", "(login_at)"),
    ("ix_user_login_history_user_login_at", "(user_id, login_at)"),
)


def _sqlite_health_and_counts(db_path: Path) -> dict[str, Any]:
    uri = f"file:{db_path.resolve().as_posix()}?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    try:
        integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
        fk_errors = conn.execute("PRAGMA foreign_key_check").fetchall()
        existing = {
            r[0]
            for r in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
            ).fetchall()
        }
        counts = {
            t: (conn.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] if t in existing else None)
            for t in EXISTING_TABLES
        }
        return {"integrity": integrity, "fk_errors": len(fk_errors), "counts": counts}
    finally:
        conn.close()


def ensure_user_login_history_schema(
    target_engine: Engine,
    *,
    dry_run: bool = False,
) -> dict[str, Any]:
    """Create public/local user_login_history table and indexes idempotently."""
    inspector = inspect(target_engine)
    dialect = target_engine.dialect.name
    schema_arg = "public" if dialect == "postgresql" else None

    if not inspector.has_table("users", schema=schema_arg):
        raise RuntimeError(
            "Required parent table 'users' does not exist in target database; aborting."
        )

    has_login_history = inspector.has_table("user_login_history", schema=schema_arg)
    existing_indexes = (
        {ix["name"] for ix in inspector.get_indexes("user_login_history", schema=schema_arg)}
        if has_login_history
        else set()
    )

    actions: list[str] = []
    if not has_login_history:
        actions.append("create_table:user_login_history")
        for idx_name, _ in EXPECTED_INDEXES:
            actions.append(f"create_index:{idx_name}")
    else:
        for idx_name, _ in EXPECTED_INDEXES:
            if idx_name not in existing_indexes:
                actions.append(f"create_index:{idx_name}")

    if dialect == "postgresql":
        with target_engine.connect() as conn:
            rls_enabled = False
            if has_login_history:
                rls_enabled = bool(
                    conn.execute(
                        text(
                            "SELECT rowsecurity FROM pg_tables "
                            "WHERE schemaname = 'public' AND tablename = 'user_login_history'"
                        )
                    ).scalar()
                )
            if not rls_enabled:
                actions.append("enable_rls:user_login_history")
            actions.append("verify_revoke_public_anon_authenticated:user_login_history")

    if not dry_run:
        # Create ONLY user_login_history; never touch or recreate existing users table.
        if not has_login_history:
            models.UserLoginHistory.__table__.create(bind=target_engine, checkfirst=True)

        table_ref = "public.user_login_history" if dialect == "postgresql" else "user_login_history"
        with target_engine.begin() as conn:
            for idx_name, cols_sql in EXPECTED_INDEXES:
                conn.execute(text(f"CREATE INDEX IF NOT EXISTS {idx_name} ON {table_ref} {cols_sql}"))

            if dialect == "postgresql":
                conn.execute(text("ALTER TABLE public.user_login_history ENABLE ROW LEVEL SECURITY"))
                conn.execute(
                    text(
                        "REVOKE ALL PRIVILEGES ON TABLE public.user_login_history "
                        "FROM anon, authenticated, PUBLIC"
                    )
                )
                conn.execute(
                    text(
                        "REVOKE ALL PRIVILEGES ON SEQUENCE public.user_login_history_id_seq "
                        "FROM anon, authenticated, PUBLIC"
                    )
                )

    post_insp = inspect(target_engine)
    table_present = post_insp.has_table("user_login_history", schema=schema_arg)
    columns = (
        [col["name"] for col in post_insp.get_columns("user_login_history", schema=schema_arg)]
        if table_present
        else []
    )
    indexes = (
        sorted(
            ix["name"]
            for ix in post_insp.get_indexes("user_login_history", schema=schema_arg)
            if ix.get("name")
        )
        if table_present
        else []
    )

    return {
        "dialect": dialect,
        "dry_run": dry_run,
        "existed_before": has_login_history,
        "table_present": table_present,
        "columns": columns,
        "indexes": indexes,
        "actions": actions,
    }


def _build_engine_for_args(args: argparse.Namespace) -> tuple[Engine, Path | None]:
    if args.postgres:
        if not args.env_file.exists():
            raise FileNotFoundError(f"Cloud env file not found: {args.env_file}")
        vals = dotenv_values(args.env_file)
        raw_url = str(vals.get("DATABASE_URL") or "").strip()
        if not raw_url or not is_postgres_url(raw_url):
            raise RuntimeError(f"Valid PostgreSQL DATABASE_URL is missing in {args.env_file.name}.")
        return create_configured_engine(raw_url), None

    db_path = args.db_path.resolve()
    if not db_path.exists() or not db_path.is_file():
        raise FileNotFoundError(f"SQLite database not found: {db_path}")
    return create_engine(f"sqlite:///{db_path.as_posix()}"), db_path


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Safe, idempotent Phase 12A migration for user_login_history."
    )
    parser.add_argument(
        "--db-path",
        type=Path,
        default=DEFAULT_LOCAL_SQLITE,
        help="Target SQLite database path (defaults to backend/kerala_explorer.db).",
    )
    parser.add_argument(
        "--postgres",
        action="store_true",
        help="Target PostgreSQL from --env-file instead of local SQLite.",
    )
    parser.add_argument(
        "--env-file",
        type=Path,
        default=DEFAULT_ENV_CLOUD,
        help="Cloud env file path used only when --postgres is passed.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Inspect schema without applying changes.",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Apply schema migration (for --postgres, also requires --confirm-postgres).",
    )
    parser.add_argument(
        "--confirm-postgres",
        action="store_true",
        help="Explicit acknowledgement required to apply schema changes to production PostgreSQL.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(argv)

    if args.dry_run and args.apply:
        print("ERROR: Cannot combine --dry-run and --apply.", file=sys.stderr)
        return 2
    if not args.dry_run and not args.apply:
        print("ERROR: Specify either --dry-run or --apply.", file=sys.stderr)
        return 2
    if args.postgres and args.apply and not args.confirm_postgres:
        print(
            "ERROR: Production PostgreSQL migration refused without --confirm-postgres.",
            file=sys.stderr,
        )
        return 2

    target_engine, sqlite_path = _build_engine_for_args(args)
    try:
        pre_sqlite = _sqlite_health_and_counts(sqlite_path) if sqlite_path else None
        if pre_sqlite and (pre_sqlite["integrity"] != "ok" or pre_sqlite["fk_errors"] != 0):
            raise RuntimeError(f"Pre-migration SQLite health check failed: {pre_sqlite}")

        result = ensure_user_login_history_schema(target_engine, dry_run=args.dry_run)

        post_sqlite = _sqlite_health_and_counts(sqlite_path) if sqlite_path else None
        if pre_sqlite and post_sqlite:
            if post_sqlite["integrity"] != "ok" or post_sqlite["fk_errors"] != 0:
                raise RuntimeError(f"Post-migration SQLite health check failed: {post_sqlite}")
            if post_sqlite["counts"] != pre_sqlite["counts"]:
                raise RuntimeError(
                    f"Existing table counts changed unexpectedly: {pre_sqlite['counts']} -> {post_sqlite['counts']}"
                )

        print(
            json.dumps(
                {
                    "migration": result,
                    "pre_counts": pre_sqlite["counts"] if pre_sqlite else None,
                    "post_counts": post_sqlite["counts"] if post_sqlite else None,
                },
                indent=2,
            )
        )
        return 0
    finally:
        target_engine.dispose()


if __name__ == "__main__":
    raise SystemExit(main())
