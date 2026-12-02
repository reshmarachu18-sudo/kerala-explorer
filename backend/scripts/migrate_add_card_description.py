"""Idempotent non-destructive migration to add and backfill destinations.card_description."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from sqlalchemy import inspect, text
from sqlalchemy.exc import SQLAlchemyError

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import SessionLocal, engine  # noqa: E402
from models import Destination  # noqa: E402

DEFAULT_JSON_PATH = BACKEND_DIR / "data" / "destinations.json"


def ensure_card_description_column(dry_run: bool = False) -> bool:
    """Ensure destinations.card_description column exists using SQLite ALTER TABLE. Returns True if added."""
    if engine.dialect.name != "sqlite":
        raise RuntimeError(
            f"SQLite-only migration script cannot run against dialect '{engine.dialect.name}'."
        )

    inspector = inspect(engine)
    if not inspector.has_table("destinations"):
        raise RuntimeError("Table 'destinations' does not exist.")

    columns = {col["name"] for col in inspector.get_columns("destinations")}
    if "card_description" in columns:
        return False

    if dry_run:
        print("[DRY-RUN] Would execute: ALTER TABLE destinations ADD COLUMN card_description TEXT")
        return True

    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE destinations ADD COLUMN card_description TEXT"))
    print("Schema updated: added 'card_description' column via ALTER TABLE.")
    return True


def migrate_card_descriptions(
    json_path: Path,
    dry_run: bool = False,
    force: bool = False,
) -> int:
    """Backfill destinations.card_description matched strictly by slug."""
    if engine.dialect.name != "sqlite":
        raise RuntimeError(
            f"SQLite-only migration script cannot run against dialect '{engine.dialect.name}'."
        )
    if not json_path.exists():
        raise FileNotFoundError(f"JSON file not found: {json_path}")

    with json_path.open("r", encoding="utf-8") as fh:
        records = json.load(fh)

    card_map: dict[str, str] = {}
    for item in records:
        slug = (item.get("slug") or "").strip()
        card_desc = (item.get("cardDescription") or "").strip()
        if slug and card_desc:
            card_map[slug] = card_desc

    col_added = ensure_card_description_column(dry_run=dry_run)
    if dry_run and col_added:
        print(f"[DRY-RUN] Column absent prior to migration; would backfill {len(card_map)} matching slug(s).")
        return 0

    db = SessionLocal()
    updated = 0
    skipped = 0
    missing_in_json = 0

    try:
        rows = db.query(Destination).order_by(Destination.id.asc()).all()
        for row in rows:
            target_card_desc = card_map.get(row.slug)
            if not target_card_desc:
                missing_in_json += 1
                continue

            if row.card_description is not None and row.card_description.strip() and not force:
                skipped += 1
                continue

            if row.card_description == target_card_desc:
                skipped += 1
                continue

            row.card_description = target_card_desc
            updated += 1

        if dry_run:
            db.rollback()
            print(f"[DRY-RUN] Would update={updated}, skipped={skipped}, missing_in_json={missing_in_json}.")
        else:
            db.commit()
            print(f"Backfill complete: updated={updated}, skipped={skipped}, missing_in_json={missing_in_json}.")
    except SQLAlchemyError as exc:
        db.rollback()
        print(f"MIGRATION ERROR - rolled back: {exc}")
        return 1
    finally:
        db.close()

    return 0


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Add card_description column to destinations and backfill from JSON."
    )
    parser.add_argument("--json-path", type=Path, default=DEFAULT_JSON_PATH)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument(
        "--force",
        action="store_true",
        help="Overwrite non-null card_description values with JSON values.",
    )
    args = parser.parse_args()
    return migrate_card_descriptions(
        json_path=args.json_path,
        dry_run=args.dry_run,
        force=args.force,
    )


if __name__ == "__main__":
    raise SystemExit(main())
