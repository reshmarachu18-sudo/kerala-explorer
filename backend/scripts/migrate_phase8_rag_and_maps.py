"""Idempotent Phase 8 schema migration: destination coordinates and chat_history.destination_refs."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from sqlalchemy import Engine, inspect, text
from sqlalchemy.exc import SQLAlchemyError

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import Base, engine  # noqa: E402
import models  # noqa: E402, F401


def ensure_phase8_schema(target_engine: Engine, dry_run: bool = False) -> dict[str, object]:
    """Ensure destinations.latitude/longitude and chat_history.destination_refs exist."""
    if target_engine.dialect.name != "sqlite":
        raise RuntimeError(
            f"SQLite-only migration script cannot run against dialect '{target_engine.dialect.name}'."
        )

    inspector = inspect(target_engine)
    actions: list[str] = []

    if inspector.has_table("destinations"):
        dest_cols = {col["name"] for col in inspector.get_columns("destinations")}
        if "latitude" not in dest_cols:
            actions.append("alter_table:destinations.add_latitude")
            if not dry_run:
                with target_engine.begin() as conn:
                    conn.execute(text("ALTER TABLE destinations ADD COLUMN latitude REAL"))
        if "longitude" not in dest_cols:
            actions.append("alter_table:destinations.add_longitude")
            if not dry_run:
                with target_engine.begin() as conn:
                    conn.execute(text("ALTER TABLE destinations ADD COLUMN longitude REAL"))

    if inspector.has_table("chat_history"):
        chat_cols = {col["name"] for col in inspector.get_columns("chat_history")}
        if "destination_refs" not in chat_cols:
            actions.append("alter_table:chat_history.add_destination_refs")
            if not dry_run:
                with target_engine.begin() as conn:
                    conn.execute(text("ALTER TABLE chat_history ADD COLUMN destination_refs JSON"))

    if dry_run:
        return {"dryRun": True, "actions": actions}

    with target_engine.connect() as conn:
        integrity = conn.execute(text("PRAGMA integrity_check")).fetchall()
        fk_check = conn.execute(text("PRAGMA foreign_key_check")).fetchall()

    return {
        "dryRun": False,
        "actions": actions,
        "integrity": [list(r) for r in integrity],
        "fkCheck": [list(r) for r in fk_check],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Migrate Phase 8 destination coordinates and chat refs.")
    parser.add_argument("--dry-run", action="store_true", help="Inspect schema without writing.")
    args = parser.parse_args()

    try:
        if engine.dialect.name != "sqlite":
            raise RuntimeError(
                f"SQLite-only migration script cannot run against dialect '{engine.dialect.name}'."
            )
        Base.metadata.create_all(bind=engine, checkfirst=True)
        result = ensure_phase8_schema(engine, dry_run=args.dry_run)
        print("PHASE8_MIGRATION:", result)
        return 0
    except (SQLAlchemyError, RuntimeError) as exc:
        print(f"Migration failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
