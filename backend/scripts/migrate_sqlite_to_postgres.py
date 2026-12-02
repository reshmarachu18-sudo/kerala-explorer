"""Safe SQLite-to-PostgreSQL migration tool with dry-run, conflict detection, and parity checks.

Usage examples:
  Inspect source backup & dry-run against Supabase (.env.cloud):
    backend/.venv/Scripts/python.exe backend/scripts/migrate_sqlite_to_postgres.py --dry-run

  Commit migration after explicit approval:
    backend/.venv/Scripts/python.exe backend/scripts/migrate_sqlite_to_postgres.py --apply --confirm-transfer
"""

from __future__ import annotations

import argparse
import json
import os
import sqlite3
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import Any

from dotenv import dotenv_values
from sqlalchemy import Engine, create_engine, inspect, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import Base, create_configured_engine, is_postgres_url  # noqa: E402
import models  # noqa: E402

DEFAULT_SOURCE_DB = Path(
    r"C:\Users\user\kerala-explorer-backups\pre_cloud_20261202_115004\database\kerala_explorer.db"
)
DEFAULT_ENV_CLOUD = BACKEND_DIR / ".env.cloud"

# Strict parent-to-child FK dependency order.
MIGRATION_MODELS: tuple[tuple[str, Any], ...] = (
    ("users", models.User),
    ("destinations", models.Destination),
    ("conversations", models.Conversation),
    ("chat_history", models.ChatHistory),
    ("saved_destinations", models.SavedDestination),
    ("itineraries", models.Itinerary),
)


def _build_readonly_sqlite_engine(source_path: Path) -> Engine:
    resolved = source_path.resolve()
    if not resolved.exists() or not resolved.is_file():
        raise FileNotFoundError(f"Source SQLite database not found: {resolved}")

    uri = f"file:{resolved.as_posix()}?mode=ro"

    def _connect() -> sqlite3.Connection:
        return sqlite3.connect(uri, uri=True)

    return create_engine("sqlite://", creator=_connect)


def _check_source_sqlite_health(source_path: Path) -> dict[str, Any]:
    uri = f"file:{source_path.resolve().as_posix()}?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    try:
        integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
        fk_errors = conn.execute("PRAGMA foreign_key_check").fetchall()
        if integrity != "ok":
            raise RuntimeError(f"Source SQLite integrity check failed: {integrity}")
        if fk_errors:
            raise RuntimeError(f"Source SQLite foreign key check found {len(fk_errors)} violation(s).")
        return {"integrity": integrity, "fk_errors": len(fk_errors)}
    finally:
        conn.close()


def _normalize_value(value: Any) -> Any:
    """Normalize SQLite and PostgreSQL field values for reliable equality checks."""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.replace(tzinfo=None).isoformat(timespec="microseconds")
    if isinstance(value, (dict, list)):
        return json.dumps(value, sort_keys=True, ensure_ascii=False)
    if isinstance(value, float):
        return round(value, 10)
    return value


def _extract_model_row(instance: Any, column_names: list[str]) -> dict[str, Any]:
    return {col: getattr(instance, col) for col in column_names}


def _summarize_source_categories(source_rows: dict[str, list[dict[str, Any]]]) -> dict[str, Any]:
    """Produce non-sensitive aggregate counts & taxonomy summaries."""
    dest_rows = source_rows.get("destinations", [])
    categories = Counter((row.get("category") or "Unknown") for row in dest_rows)
    districts = Counter((row.get("district") or "Unknown") for row in dest_rows)
    coords_present = sum(
        1 for row in dest_rows if row.get("latitude") is not None and row.get("longitude") is not None
    )
    local_media_images = sum(
        1 for row in dest_rows if str(row.get("image") or "").startswith("/media/")
    )
    static_images = sum(
        1 for row in dest_rows if str(row.get("image") or "").startswith("/destinations/")
    )
    other_images = len(dest_rows) - local_media_images - static_images
    chat_with_refs = sum(
        1 for row in source_rows.get("chat_history", []) if row.get("destination_refs") is not None
    )
    return {
        "counts": {name: len(rows) for name, rows in source_rows.items()},
        "destinations_with_coordinates": coords_present,
        "destination_image_paths": {
            "media_prefix": local_media_images,
            "destinations_prefix": static_images,
            "other_image_paths": other_images,
        },
        "destination_categories": dict(sorted(categories.items())),
        "destination_district_count": len(districts),
        "chat_history_with_destination_refs": chat_with_refs,
    }


def _load_source_rows(source_engine: Engine) -> dict[str, list[dict[str, Any]]]:
    data: dict[str, list[dict[str, Any]]] = {}
    with Session(source_engine) as session:
        for table_name, model_cls in MIGRATION_MODELS:
            col_names = [col.name for col in model_cls.__table__.columns]
            records = session.execute(select(model_cls).order_by(model_cls.id)).scalars().all()
            data[table_name] = [_extract_model_row(rec, col_names) for rec in records]
    return data


def _build_target_engine_from_env(env_cloud_path: Path, explicit_target_url: str | None) -> Engine:
    if explicit_target_url:
        raw_url = explicit_target_url.strip()
    else:
        if not env_cloud_path.exists():
            raise FileNotFoundError(f"Cloud environment file not found: {env_cloud_path}")
        cloud_vals = dotenv_values(env_cloud_path)
        raw_url = str(cloud_vals.get("DATABASE_URL") or "").strip()
        if not raw_url:
            raise RuntimeError(f"DATABASE_URL is missing or empty in {env_cloud_path.name}.")
        for pool_key in ("DB_POOL_SIZE", "DB_MAX_OVERFLOW", "DB_POOL_RECYCLE", "DB_USE_NULL_POOL"):
            if cloud_vals.get(pool_key) and pool_key not in os.environ:
                os.environ[pool_key] = str(cloud_vals[pool_key])
    return create_configured_engine(raw_url)


def _rows_match(source_row: dict[str, Any], target_row: dict[str, Any], col_names: list[str]) -> list[str]:
    """Return list of column names whose values differ between source and target."""
    mismatched: list[str] = []
    for col in col_names:
        if _normalize_value(source_row.get(col)) != _normalize_value(target_row.get(col)):
            mismatched.append(col)
    return mismatched


def _inspect_target_plan(
    target_engine: Engine,
    source_rows: dict[str, list[dict[str, Any]]],
) -> dict[str, Any]:
    insp = inspect(target_engine)
    existing_tables = set(insp.get_table_names())
    missing_tables = [name for name, _ in MIGRATION_MODELS if name not in existing_tables]

    plan: dict[str, Any] = {
        "missing_tables": missing_tables,
        "tables": {},
        "conflicts": [],
    }
    if missing_tables:
        return plan

    with target_engine.connect() as conn:
        for table_name, model_cls in MIGRATION_MODELS:
            table = model_cls.__table__
            col_names = [col.name for col in table.columns]
            src_list = source_rows[table_name]
            tgt_records = conn.execute(select(table).order_by(table.c.id)).mappings().all()
            tgt_by_id = {row["id"]: dict(row) for row in tgt_records}

            # Detect unique-key collisions across distinct primary keys
            tgt_by_slug = (
                {row["slug"]: row["id"] for row in tgt_records}
                if table_name == "destinations"
                else {}
            )
            tgt_by_clerk = (
                {row["clerk_id"]: row["id"] for row in tgt_records}
                if table_name == "users"
                else {}
            )

            to_insert = 0
            identical_skip = 0
            conflicts = 0

            for src_row in src_list:
                row_id = src_row["id"]
                if row_id in tgt_by_id:
                    diff_cols = _rows_match(src_row, tgt_by_id[row_id], col_names)
                    if not diff_cols:
                        identical_skip += 1
                    else:
                        conflicts += 1
                        plan["conflicts"].append(
                            {
                                "table": table_name,
                                "id": row_id,
                                "reason": "field_mismatch",
                                "columns": diff_cols,
                            }
                        )
                else:
                    if table_name == "destinations" and src_row["slug"] in tgt_by_slug:
                        conflicts += 1
                        plan["conflicts"].append(
                            {
                                "table": table_name,
                                "id": row_id,
                                "reason": "unique_slug_collision",
                                "other_id": tgt_by_slug[src_row["slug"]],
                            }
                        )
                        continue
                    if table_name == "users" and src_row["clerk_id"] in tgt_by_clerk:
                        conflicts += 1
                        plan["conflicts"].append(
                            {
                                "table": table_name,
                                "id": row_id,
                                "reason": "unique_clerk_id_collision",
                                "other_id": tgt_by_clerk[src_row["clerk_id"]],
                            }
                        )
                        continue
                    to_insert += 1

            extra_target_rows = len(set(tgt_by_id.keys()) - {r["id"] for r in src_list})
            plan["tables"][table_name] = {
                "source_count": len(src_list),
                "target_existing_count": len(tgt_records),
                "planned_insert": to_insert,
                "identical_skip": identical_skip,
                "conflicts": conflicts,
                "extra_target_rows": extra_target_rows,
            }

    return plan


def _apply_migration(
    target_engine: Engine,
    source_rows: dict[str, list[dict[str, Any]]],
) -> dict[str, Any]:
    plan = _inspect_target_plan(target_engine, source_rows)
    if plan["missing_tables"]:
        raise RuntimeError(
            f"Target schema is missing table(s): {plan['missing_tables']}. Create schema before migrating."
        )
    if plan["conflicts"]:
        raise RuntimeError(
            f"Aborting migration due to {len(plan['conflicts'])} conflict(s): {plan['conflicts'][:5]}"
        )

    inserted_counts: dict[str, int] = {}
    with target_engine.begin() as conn:
        for table_name, model_cls in MIGRATION_MODELS:
            table = model_cls.__table__
            existing_ids = {
                row[0] for row in conn.execute(select(table.c.id)).all()
            }
            rows_to_insert = [r for r in source_rows[table_name] if r["id"] not in existing_ids]
            if rows_to_insert:
                conn.execute(table.insert(), rows_to_insert)
            inserted_counts[table_name] = len(rows_to_insert)

            if target_engine.dialect.name == "postgresql":
                # Synchronize SERIAL/IDENTITY sequence cleanly for both populated and empty tables.
                conn.execute(
                    text(
                        f"SELECT setval("
                        f"pg_get_serial_sequence(:tbl, 'id'), "
                        f"COALESCE((SELECT MAX(id) FROM {table_name}), 1), "
                        f"(SELECT COUNT(*) > 0 FROM {table_name}))"
                    ),
                    {"tbl": f"public.{table_name}"},
                )

    parity = verify_field_level_parity(target_engine, source_rows)
    if not parity["all_matched"]:
        raise RuntimeError(f"Post-migration parity verification failed: {parity['mismatches']}")

    return {"inserted": inserted_counts, "parity": parity}


def verify_field_level_parity(
    target_engine: Engine,
    source_rows: dict[str, list[dict[str, Any]]],
) -> dict[str, Any]:
    """Compare every row and every column between source SQLite and target DB."""
    mismatches: list[dict[str, Any]] = []
    table_counts: dict[str, dict[str, int]] = {}

    with target_engine.connect() as conn:
        for table_name, model_cls in MIGRATION_MODELS:
            table = model_cls.__table__
            col_names = [col.name for col in table.columns]
            src_list = source_rows[table_name]
            tgt_records = conn.execute(select(table).order_by(table.c.id)).mappings().all()
            tgt_by_id = {row["id"]: dict(row) for row in tgt_records}

            table_counts[table_name] = {
                "source": len(src_list),
                "target": len(tgt_records),
            }

            if len(src_list) != len(tgt_records):
                mismatches.append(
                    {"table": table_name, "reason": "count_mismatch", "source": len(src_list), "target": len(tgt_records)}
                )

            for src_row in src_list:
                row_id = src_row["id"]
                if row_id not in tgt_by_id:
                    mismatches.append({"table": table_name, "id": row_id, "reason": "missing_in_target"})
                    continue
                diff_cols = _rows_match(src_row, tgt_by_id[row_id], col_names)
                if diff_cols:
                    mismatches.append(
                        {"table": table_name, "id": row_id, "reason": "field_mismatch", "columns": diff_cols}
                    )

    return {
        "all_matched": len(mismatches) == 0,
        "table_counts": table_counts,
        "mismatches": mismatches,
    }


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Safely migrate Kerala Explorer data from read-only SQLite to PostgreSQL."
    )
    parser.add_argument(
        "--source-db",
        type=Path,
        default=DEFAULT_SOURCE_DB,
        help="Path to source SQLite database (opened strictly read-only).",
    )
    parser.add_argument(
        "--env-file",
        type=Path,
        default=DEFAULT_ENV_CLOUD,
        help="Path to cloud env file containing DATABASE_URL (never auto-loaded during local dev).",
    )
    parser.add_argument(
        "--target-url",
        type=str,
        default=None,
        help="Optional explicit target DB URL (primarily for isolated local verification tests).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Inspect source data and target state/conflicts without writing any records.",
    )
    parser.add_argument(
        "--source-only",
        action="store_true",
        help="With --dry-run, inspect only the read-only SQLite source without connecting to target DB.",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Write migrated records to target PostgreSQL (requires --confirm-transfer).",
    )
    parser.add_argument(
        "--confirm-transfer",
        action="store_true",
        help="Explicit safety confirmation required alongside --apply.",
    )
    parser.add_argument(
        "--allow-non-postgres-target",
        action="store_true",
        help="Allow non-PostgreSQL target engine ONLY for isolated local test-harness runs.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(argv)

    if args.apply and args.dry_run:
        print("ERROR: Cannot combine --dry-run and --apply.", file=sys.stderr)
        return 2
    if not args.apply and not args.dry_run:
        print("ERROR: Specify either --dry-run or (--apply --confirm-transfer).", file=sys.stderr)
        return 2
    if args.apply and not args.confirm_transfer:
        print(
            "ERROR: Live migration refused without explicit --confirm-transfer acknowledgement.",
            file=sys.stderr,
        )
        return 2

    source_health = _check_source_sqlite_health(args.source_db)
    source_engine = _build_readonly_sqlite_engine(args.source_db)
    try:
        source_rows = _load_source_rows(source_engine)
    finally:
        source_engine.dispose()

    summary = _summarize_source_categories(source_rows)
    print(json.dumps({"source_health": source_health, "source_summary": summary}, indent=2))

    if args.dry_run and args.source_only:
        print("DRY-RUN (--source-only): source read-only inspection succeeded; zero target writes performed.")
        return 0

    try:
        target_engine = _build_target_engine_from_env(args.env_file, args.target_url)
    except Exception as exc:
        print(f"ERROR: Could not initialize target engine: {exc}", file=sys.stderr)
        return 1

    try:
        if not args.allow_non_postgres_target and not is_postgres_url(str(target_engine.url)):
            print(
                f"ERROR: Target dialect '{target_engine.dialect.name}' is not PostgreSQL.",
                file=sys.stderr,
            )
            return 2

        with target_engine.connect() as conn:
            conn.execute(text("SELECT 1"))

        if args.dry_run:
            plan = _inspect_target_plan(target_engine, source_rows)
            print(json.dumps({"mode": "dry-run", "target_dialect": target_engine.dialect.name, "plan": plan}, indent=2))
            if plan["conflicts"] or plan["missing_tables"]:
                return 3
            return 0

        result = _apply_migration(target_engine, source_rows)
        print(json.dumps({"mode": "apply", "target_dialect": target_engine.dialect.name, "result": result}, indent=2))
        return 0
    except SQLAlchemyError as exc:
        # Emit exception class and sanitized first line without echoing any connection URLs.
        first_line = str(exc).splitlines()[0] if str(exc) else exc.__class__.__name__
        print(f"DATABASE ERROR ({exc.__class__.__name__}): {first_line}", file=sys.stderr)
        return 1
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    finally:
        target_engine.dispose()


if __name__ == "__main__":
    raise SystemExit(main())
