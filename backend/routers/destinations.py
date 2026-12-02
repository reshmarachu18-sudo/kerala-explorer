"""Read-only database-backed destination retrieval and search endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

try:
    from ..auth import AuthenticatedUser, require_clerk_user
    from ..database import get_db
    from ..models import Destination
    from ..schemas import CategoryListOut, DestinationOut
    from .utils import apply_destination_filters, fetch_category_counts
except ImportError:
    from auth import AuthenticatedUser, require_clerk_user
    from database import get_db
    from models import Destination
    from schemas import CategoryListOut, DestinationOut
    from routers.utils import apply_destination_filters, fetch_category_counts

router = APIRouter(
    prefix="/api/destinations",
    tags=["Destinations"],
)


@router.get("", response_model=list[DestinationOut])
def list_destinations(
    search: str | None = Query(
        default=None,
        description="Case-insensitive partial search across name, slug, category, description, and district.",
    ),
    category: str | None = Query(
        default=None,
        description="Filter destinations by category name.",
    ),
    db: Session = Depends(get_db),
    _user: AuthenticatedUser = Depends(require_clerk_user),
) -> list[DestinationOut]:
    query = apply_destination_filters(
        db.query(Destination),
        search=search,
        category=category,
        include_card_description=False,
    )
    rows = query.order_by(Destination.id.asc()).all()
    return [DestinationOut.model_validate(row) for row in rows]


@router.get("/categories", response_model=CategoryListOut)
def list_destination_categories(
    db: Session = Depends(get_db),
    _user: AuthenticatedUser = Depends(require_clerk_user),
) -> CategoryListOut:
    categories = fetch_category_counts(db)
    total = sum(item.count for item in categories)
    return CategoryListOut(categories=categories, total=total)


@router.get("/{slug}", response_model=DestinationOut)
def get_destination_by_slug(
    slug: str,
    db: Session = Depends(get_db),
    _user: AuthenticatedUser = Depends(require_clerk_user),
) -> DestinationOut:
    cleaned_slug = slug.strip().lower()
    if not cleaned_slug:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Destination not found",
        )

    row = (
        db.query(Destination)
        .filter(func.lower(Destination.slug) == cleaned_slug)
        .first()
    )
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Destination not found",
        )

    return DestinationOut.model_validate(row)
