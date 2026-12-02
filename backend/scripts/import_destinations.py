"""Reusable SQLAlchemy migration script to import destinations from UTF-8 JSON into SQLite."""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

from sqlalchemy import inspect
from sqlalchemy.exc import SQLAlchemyError

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import SessionLocal, engine  # noqa: E402
from models import Destination  # noqa: E402

DEFAULT_JSON_PATH = BACKEND_DIR / "data" / "destinations.json"
SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")

EXPECTED_DB_COLUMNS = {
    "id",
    "name",
    "slug",
    "district",
    "category",
    "image",
    "card_description",
    "description",
    "introduction",
    "highlights",
    "experiences",
    "best_time",
    "duration",
    "getting_there",
    "stay",
    "itinerary",
    "tips",
    "created_at",
    "updated_at",
}

REQUIRED_STR_FIELDS: list[tuple[str, str, int | None]] = [
    ("slug", "slug", 150),
    ("name", "name", 150),
    ("category", "category", 100),
    ("image", "image", 500),
    ("description", "description", None),
    ("introduction", "introduction", None),
    ("experiences", "experiences", None),
    ("bestTime", "best_time", 150),
    ("duration", "duration", 100),
    ("gettingThere", "getting_there", None),
    ("stay", "stay", None),
    ("tips", "tips", None),
]

REQUIRED_JSON_LIST_FIELDS: list[str] = ["highlights", "itinerary"]


def verify_schema() -> None:
    """Verify that the destinations table and all 18 expected columns exist without altering schema."""
    inspector = inspect(engine)
    if not inspector.has_table("destinations"):
        raise RuntimeError("Database table 'destinations' does not exist. Run backend startup first.")

    existing_cols = {col["name"] for col in inspector.get_columns("destinations")}
    missing_cols = EXPECTED_DB_COLUMNS - existing_cols
    if missing_cols:
        raise RuntimeError(f"Database table 'destinations' is missing required columns: {sorted(missing_cols)}")


def validate_and_map_record(raw: Any, index: int, seen_slugs: set[str]) -> tuple[dict[str, Any] | None, list[str]]:
    """Validate one raw JSON destination object and map camelCase keys to snake_case DB columns."""
    errors: list[str] = []
    if not isinstance(raw, dict):
        return None, [f"Record #{index}: expected JSON object, got {type(raw).__name__}"]

    mapped: dict[str, Any] = {}
    label = raw.get("slug") or raw.get("name") or f"index {index}"

    for src_key, db_col, max_len in REQUIRED_STR_FIELDS:
        val = raw.get(src_key)
        if not isinstance(val, str) or not val.strip():
            errors.append(f"[{label}] Missing or empty required string field '{src_key}'")
            continue
        cleaned = val.strip()
        if max_len is not None and len(cleaned) > max_len:
            errors.append(f"[{label}] Field '{src_key}' exceeds max length {max_len} (got {len(cleaned)})")
        mapped[db_col] = cleaned

    slug = mapped.get("slug", "")
    if slug:
        if not SLUG_PATTERN.match(slug):
            errors.append(f"[{label}] Invalid slug format: '{slug}'")
        elif slug in seen_slugs:
            errors.append(f"[{label}] Duplicate slug detected in input JSON: '{slug}'")
        else:
            seen_slugs.add(slug)

    district = raw.get("district")
    if district is not None:
        if not isinstance(district, str):
            errors.append(f"[{label}] Optional field 'district' must be string or null")
        else:
            cleaned_district = district.strip() or None
            if cleaned_district and len(cleaned_district) > 100:
                errors.append(f"[{label}] Field 'district' exceeds max length 100")
            mapped["district"] = cleaned_district
    else:
        mapped["district"] = None

    card_desc = raw.get("cardDescription")
    if card_desc is not None:
        if not isinstance(card_desc, str):
            errors.append(f"[{label}] Optional field 'cardDescription' must be string or null")
        else:
            mapped["card_description"] = card_desc.strip() or None
    else:
        mapped["card_description"] = None

    for list_field in REQUIRED_JSON_LIST_FIELDS:
        val = raw.get(list_field)
        if not isinstance(val, list) or len(val) == 0:
            errors.append(f"[{label}] Required JSON list field '{list_field}' must be a non-empty list")
            continue
        if not all(isinstance(item, str) and item.strip() for item in val):
            errors.append(f"[{label}] All items in '{list_field}' must be non-empty strings")
            continue
        try:
            round_tripped = json.loads(json.dumps([item.strip() for item in val], ensure_ascii=False))
        except (TypeError, ValueError) as exc:
            errors.append(f"[{label}] Field '{list_field}' is not valid JSON: {exc}")
            continue
        mapped[list_field] = round_tripped

    if errors:
        return None, errors
    return mapped, []


def load_json_records(json_path: Path) -> list[Any]:
    """Load destination records from UTF-8 JSON file."""
    if not json_path.exists():
        raise FileNotFoundError(f"JSON data file not found: {json_path}")
    with json_path.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, list):
        raise ValueError(f"Expected JSON array at root of {json_path}")
    return data


def run_migration(json_path: Path, dry_run: bool = False, update_existing: bool = False) -> int:
    """Validate and migrate destination records into SQLite via SQLAlchemy."""
    verify_schema()
    raw_records = load_json_records(json_path)

    seen_slugs: set[str] = set()
    mapped_records: list[dict[str, Any]] = []
    validation_errors: list[str] = []

    for idx, raw in enumerate(raw_records):
        mapped, errs = validate_and_map_record(raw, idx, seen_slugs)
        if errs:
            validation_errors.extend(errs)
        elif mapped is not None:
            mapped_records.append(mapped)

    if validation_errors:
        print(f"VALIDATION FAILED ({len(validation_errors)} error(s)):")
        for err in validation_errors:
            print(f"  - {err}")
        return 1

    category_counts = Counter(rec["category"] for rec in mapped_records)
    mode_label = "DRY-RUN" if dry_run else "LIVE MIGRATION"
    print(f"=== Kerala Explorer Destination Migration ({mode_label}) ===")
    print(f"Source JSON : {json_path}")
    print(f"Total valid : {len(mapped_records)} record(s)")
    print(f"Categories  : {dict(category_counts)}")

    db = SessionLocal()
    inserted_count = 0
    updated_count = 0
    skipped_count = 0
    failed_count = 0

    try:
        existing_by_slug = {
            row.slug: row for row in db.query(Destination).all()
        }

        for rec in mapped_records:
            slug = rec["slug"]
            existing = existing_by_slug.get(slug)
            if existing is not None:
                if update_existing:
                    for key, value in rec.items():
                        setattr(existing, key, value)
                    updated_count += 1
                else:
                    skipped_count += 1
                continue

            db.add(Destination(**rec))
            inserted_count += 1

        if dry_run:
            db.flush()
            db.rollback()
            print("Dry-run flush succeeded; transaction rolled back (0 rows modified in SQLite).")
        else:
            db.commit()
            print("Transaction committed successfully.")

    except SQLAlchemyError as exc:
        db.rollback()
        failed_count = len(mapped_records) - skipped_count
        print(f"DATABASE ERROR - Transaction rolled back: {exc}")
        return 1
    finally:
        db.close()

    print(
        f"Summary     : would_insert/inserted={inserted_count}, "
        f"updated={updated_count}, skipped={skipped_count}, failed={failed_count}"
    )
    return 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Import Kerala Explorer destinations from UTF-8 JSON into SQLite."
    )
    parser.add_argument(
        "--json-path",
        type=Path,
        default=DEFAULT_JSON_PATH,
        help="Path to structured UTF-8 destinations JSON file.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate and flush inside a transaction, then roll back without writing.",
    )
    parser.add_argument(
        "--update-existing",
        action="store_true",
        help="Update records whose slug already exists instead of skipping them.",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    raise SystemExit(
        run_migration(
            json_path=args.json_path,
            dry_run=args.dry_run,
            update_existing=args.update_existing,
        )
    )
