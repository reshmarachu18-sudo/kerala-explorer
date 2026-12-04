"""Atomic optimistic concurrency utilities for Destination records across SQLite and PostgreSQL."""

from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import Text, cast
from sqlalchemy.orm import Session

try:
    from ..models import Destination
except ImportError:
    from models import Destination


def utc_now_naive() -> datetime:
    """Return high-precision timezone-naive UTC datetime for Destination updates."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _norm_dt(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt.isoformat(timespec="microseconds")


def _pick_attr(obj: Any, snake: str, camel: str) -> Any:
    if hasattr(obj, snake):
        return getattr(obj, snake)
    return getattr(obj, camel, None)


def compute_destination_version_token(row: Destination | Any) -> str:
    """Compute a deterministic SHA-256 version fingerprint over all Destination state fields."""
    payload = {
        "id": getattr(row, "id", None),
        "name": getattr(row, "name", None),
        "slug": getattr(row, "slug", None),
        "district": getattr(row, "district", None),
        "category": getattr(row, "category", None),
        "latitude": getattr(row, "latitude", None),
        "longitude": getattr(row, "longitude", None),
        "image": getattr(row, "image", None),
        "card_description": _pick_attr(row, "card_description", "cardDescription"),
        "description": getattr(row, "description", None),
        "introduction": getattr(row, "introduction", None),
        "highlights": list(getattr(row, "highlights", None) or []),
        "experiences": getattr(row, "experiences", None),
        "best_time": _pick_attr(row, "best_time", "bestTime"),
        "duration": getattr(row, "duration", None),
        "getting_there": _pick_attr(row, "getting_there", "gettingThere"),
        "stay": getattr(row, "stay", None),
        "itinerary": list(getattr(row, "itinerary", None) or []),
        "tips": getattr(row, "tips", None),
        "updated_at": _norm_dt(_pick_attr(row, "updated_at", "updatedAt")),
    }
    encoded = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def load_destination_with_raw_snapshot(
    db: Session,
    destination_id: int,
) -> tuple[Destination | None, dict[str, Any]]:
    """Load Destination (with row lock on PostgreSQL) and capture exact DB baseline values."""
    q = db.query(
        Destination,
        cast(Destination.highlights, Text).label("raw_highlights"),
        cast(Destination.itinerary, Text).label("raw_itinerary"),
        cast(Destination.updated_at, Text).label("raw_updated_at"),
    ).filter(Destination.id == destination_id)

    if db.get_bind().dialect.name == "postgresql":
        q = q.with_for_update()

    result = q.first()
    if result is None:
        return None, {}

    row, raw_highlights, raw_itinerary, raw_updated_at = result
    baseline = {
        "name": row.name,
        "slug": row.slug,
        "district": row.district,
        "category": row.category,
        "latitude": row.latitude,
        "longitude": row.longitude,
        "image": row.image,
        "card_description": row.card_description,
        "description": row.description,
        "introduction": row.introduction,
        "experiences": row.experiences,
        "best_time": row.best_time,
        "duration": row.duration,
        "getting_there": row.getting_there,
        "stay": row.stay,
        "tips": row.tips,
        "updated_at": row.updated_at,
        "raw_highlights": raw_highlights,
        "raw_itinerary": raw_itinerary,
        "raw_updated_at": raw_updated_at,
    }
    return row, baseline


def atomic_update_destination_if_unchanged(
    db: Session,
    *,
    destination_id: int,
    baseline: dict[str, Any],
    new_fields: dict[str, Any],
) -> int:
    """Perform an atomic conditional UPDATE matching the exact baseline snapshot."""
    is_pg = db.get_bind().dialect.name == "postgresql"
    updated_at_predicate = (
        Destination.updated_at.is_not_distinct_from(baseline["updated_at"])
        if is_pg
        else cast(Destination.updated_at, Text).is_not_distinct_from(baseline["raw_updated_at"])
    )
    query = db.query(Destination).filter(
        Destination.id == destination_id,
        Destination.name.is_not_distinct_from(baseline["name"]),
        Destination.slug.is_not_distinct_from(baseline["slug"]),
        Destination.district.is_not_distinct_from(baseline["district"]),
        Destination.category.is_not_distinct_from(baseline["category"]),
        Destination.latitude.is_not_distinct_from(baseline["latitude"]),
        Destination.longitude.is_not_distinct_from(baseline["longitude"]),
        Destination.image.is_not_distinct_from(baseline["image"]),
        Destination.card_description.is_not_distinct_from(baseline["card_description"]),
        Destination.description.is_not_distinct_from(baseline["description"]),
        Destination.introduction.is_not_distinct_from(baseline["introduction"]),
        Destination.experiences.is_not_distinct_from(baseline["experiences"]),
        Destination.best_time.is_not_distinct_from(baseline["best_time"]),
        Destination.duration.is_not_distinct_from(baseline["duration"]),
        Destination.getting_there.is_not_distinct_from(baseline["getting_there"]),
        Destination.stay.is_not_distinct_from(baseline["stay"]),
        Destination.tips.is_not_distinct_from(baseline["tips"]),
        updated_at_predicate,
        cast(Destination.highlights, Text).is_not_distinct_from(baseline["raw_highlights"]),
        cast(Destination.itinerary, Text).is_not_distinct_from(baseline["raw_itinerary"]),
    )
    return int(query.update(new_fields, synchronize_session=False))
