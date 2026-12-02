"""Shared SQLAlchemy query helpers for destination routers."""

from __future__ import annotations

from sqlalchemy import func, or_
from sqlalchemy.orm import Query

try:
    from ..models import Destination
    from ..schemas import CategoryCountOut
except ImportError:
    from models import Destination
    from schemas import CategoryCountOut


def escape_like(value: str) -> str:
    """Escape SQL LIKE wildcard characters so user input is treated literally."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def apply_destination_filters(
    query: Query,
    search: str | None = None,
    category: str | None = None,
    include_card_description: bool = False,
) -> Query:
    """Apply case-insensitive category and parameterized partial keyword filters."""
    cleaned_category = (category or "").strip()
    if cleaned_category and cleaned_category.lower() != "all":
        query = query.filter(func.lower(Destination.category) == cleaned_category.lower())

    cleaned_search = (search or "").strip()
    if cleaned_search:
        pattern = f"%{escape_like(cleaned_search)}%"
        clauses = [
            Destination.name.ilike(pattern, escape="\\"),
            Destination.slug.ilike(pattern, escape="\\"),
            func.coalesce(Destination.category, "").ilike(pattern, escape="\\"),
            func.coalesce(Destination.description, "").ilike(pattern, escape="\\"),
            func.coalesce(Destination.district, "").ilike(pattern, escape="\\"),
        ]
        if include_card_description:
            clauses.append(
                func.coalesce(Destination.card_description, "").ilike(pattern, escape="\\")
            )
        query = query.filter(or_(*clauses))

    return query


def fetch_category_counts(db) -> list[CategoryCountOut]:
    """Query distinct destination categories and their counts ordered alphabetically."""
    grouped = (
        db.query(Destination.category, func.count(Destination.id))
        .filter(Destination.category.isnot(None))
        .group_by(Destination.category)
        .order_by(Destination.category.asc())
        .all()
    )
    return [
        CategoryCountOut(category=cat, count=count)
        for cat, count in grouped
        if cat is not None
    ]
