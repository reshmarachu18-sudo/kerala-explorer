"""Authenticated administrator routes for Kerala Explorer destination management."""

from __future__ import annotations

import math
import os
import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

try:
    from ..auth import AuthenticatedUser, require_admin
    from ..database import get_db
    from ..models import Destination, SavedDestination
    from ..schemas import (
        AdminDeleteOut,
        AdminDestinationListOut,
        AdminImageUploadOut,
        AdminMeOut,
        AdminStatsOut,
        DestinationCreateInput,
        DestinationOut,
        DestinationUpdateInput,
        UnusedImagesReportOut,
        UnusedManagedImageOut,
    )
    from ..storage import (
        MANAGED_MEDIA_PREFIX,
        DestinationImageStorage,
        get_image_storage,
        get_max_upload_bytes,
        optimise_image_to_webp,
        read_upload_bytes_limited,
    )
    from ..services.destination_concurrency import (
        atomic_update_destination_if_unchanged,
        compute_destination_version_token,
        load_destination_with_raw_snapshot,
        utc_now_naive,
    )
    from .utils import apply_destination_filters, fetch_category_counts
except ImportError:
    from auth import AuthenticatedUser, require_admin
    from database import get_db
    from models import Destination, SavedDestination
    from schemas import (
        AdminDeleteOut,
        AdminDestinationListOut,
        AdminImageUploadOut,
        AdminMeOut,
        AdminStatsOut,
        DestinationCreateInput,
        DestinationOut,
        DestinationUpdateInput,
        UnusedImagesReportOut,
        UnusedManagedImageOut,
    )
    from storage import (
        MANAGED_MEDIA_PREFIX,
        DestinationImageStorage,
        get_image_storage,
        get_max_upload_bytes,
        optimise_image_to_webp,
        read_upload_bytes_limited,
    )
    from services.destination_concurrency import (
        atomic_update_destination_if_unchanged,
        compute_destination_version_token,
        load_destination_with_raw_snapshot,
        utc_now_naive,
    )
    from routers.utils import apply_destination_filters, fetch_category_counts

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"],
)

_UPLOAD_RATE_WINDOW_SECONDS = 60.0
_upload_timestamps: dict[str, deque[float]] = defaultdict(deque)


def _enforce_upload_rate_limit(clerk_id: str) -> None:
    """Apply a per-administrator sliding-window upload rate limit."""
    raw_limit = (os.getenv("MAX_UPLOAD_PER_MINUTE") or "").strip()
    try:
        max_per_min = int(raw_limit) if raw_limit else 30
    except ValueError:
        max_per_min = 30
    if max_per_min <= 0:
        return

    now = time.monotonic()
    bucket = _upload_timestamps[clerk_id]
    while bucket and (now - bucket[0]) > _UPLOAD_RATE_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= max_per_min:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Upload rate limit exceeded. Please wait a minute before uploading more images.",
        )
    bucket.append(now)


def _validate_managed_image_exists(
    image_ref: str | None,
    storage: DestinationImageStorage,
) -> None:
    """Verify that managed /media/destinations/ references correspond to stored WebP files."""
    if not image_ref:
        return
    if image_ref.startswith(MANAGED_MEDIA_PREFIX) and not storage.managed_reference_exists(image_ref):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Referenced destination image file was not found in managed storage.",
        )


def _canonicalize_category(db: Session, raw_category: str) -> str:
    """Match existing categories case-insensitively to prevent duplicate variants."""
    normalized = " ".join(raw_category.split())
    existing = (
        db.query(Destination.category)
        .filter(Destination.category.isnot(None))
        .filter(func.lower(Destination.category) == normalized.lower())
        .first()
    )
    if existing and existing[0]:
        return existing[0]
    return normalized


def _payload_to_db_fields(
    payload: DestinationCreateInput | DestinationUpdateInput,
    canonical_category: str,
) -> dict[str, object]:
    return {
        "name": payload.name,
        "district": payload.district,
        "category": canonical_category,
        "latitude": payload.latitude,
        "longitude": payload.longitude,
        "image": payload.image,
        "card_description": payload.cardDescription,
        "description": payload.description,
        "introduction": payload.introduction,
        "highlights": payload.highlights,
        "experiences": payload.experiences,
        "best_time": payload.bestTime,
        "duration": payload.duration,
        "getting_there": payload.gettingThere,
        "stay": payload.stay,
        "itinerary": payload.itinerary,
        "tips": payload.tips,
    }


@router.get("/me", response_model=AdminMeOut)
def get_admin_me(
    user: AuthenticatedUser = Depends(require_admin),
) -> AdminMeOut:
    return AdminMeOut(clerkId=user.clerk_id, isAdmin=True)


@router.get("/stats", response_model=AdminStatsOut)
def get_admin_stats(
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminStatsOut:
    total_destinations = db.query(func.count(Destination.id)).scalar() or 0
    category_counts = fetch_category_counts(db)

    recent_rows = (
        db.query(Destination)
        .order_by(Destination.updated_at.desc(), Destination.id.desc())
        .limit(5)
        .all()
    )

    return AdminStatsOut(
        totalDestinations=total_destinations,
        totalCategories=len(category_counts),
        categoryCounts=category_counts,
        recentDestinations=[DestinationOut.model_validate(row) for row in recent_rows],
    )


@router.get("/destinations", response_model=AdminDestinationListOut)
def list_admin_destinations(
    search: str | None = Query(default=None),
    category: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminDestinationListOut:
    query = apply_destination_filters(
        db.query(Destination),
        search=search,
        category=category,
        include_card_description=True,
    )

    total = query.count()
    total_pages = max(1, math.ceil(total / pageSize)) if total > 0 else 1
    current_page = min(page, total_pages)
    offset = (current_page - 1) * pageSize

    rows = (
        query.order_by(Destination.updated_at.desc(), Destination.id.desc())
        .offset(offset)
        .limit(pageSize)
        .all()
    )

    return AdminDestinationListOut(
        items=[DestinationOut.model_validate(row) for row in rows],
        total=total,
        page=current_page,
        pageSize=pageSize,
        totalPages=total_pages,
    )


@router.get("/destinations/{destination_id}", response_model=DestinationOut)
def get_admin_destination(
    destination_id: int,
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> DestinationOut:
    row = db.query(Destination).filter(Destination.id == destination_id).first()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Destination not found.",
        )
    return DestinationOut.model_validate(row)


@router.post(
    "/destinations",
    response_model=DestinationOut,
    status_code=status.HTTP_201_CREATED,
)
def create_admin_destination(
    payload: DestinationCreateInput,
    db: Session = Depends(get_db),
    storage: DestinationImageStorage = Depends(get_image_storage),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> DestinationOut:
    existing_slug = (
        db.query(Destination.id)
        .filter(func.lower(Destination.slug) == payload.slug.lower())
        .first()
    )
    if existing_slug is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A destination with slug '{payload.slug}' already exists.",
        )

    _validate_managed_image_exists(payload.image, storage)
    canonical_category = _canonicalize_category(db, payload.category)
    fields = _payload_to_db_fields(payload, canonical_category)
    fields["slug"] = payload.slug
    fields["updated_at"] = utc_now_naive()

    new_row = Destination(**fields)
    try:
        db.add(new_row)
        db.commit()
        db.refresh(new_row)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Destination slug conflict.",
        ) from exc
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save destination.",
        ) from exc

    return DestinationOut.model_validate(new_row)


@router.put("/destinations/{destination_id}", response_model=DestinationOut)
def update_admin_destination(
    destination_id: int,
    payload: DestinationUpdateInput,
    db: Session = Depends(get_db),
    storage: DestinationImageStorage = Depends(get_image_storage),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> DestinationOut:
    """Update an existing destination atomically with optimistic concurrency enforcement."""
    row, baseline = load_destination_with_raw_snapshot(db, destination_id)
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Destination not found.",
        )

    if payload.expectedVersion is not None:
        current_version = compute_destination_version_token(row)
        if payload.expectedVersion != current_version:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "This destination was modified by another administrator or process. "
                    "Reload the latest destination record before saving your changes."
                ),
            )

    target_slug = payload.slug if payload.slug is not None else row.slug
    if target_slug.lower() != row.slug.lower():
        conflict = (
            db.query(Destination.id)
            .filter(func.lower(Destination.slug) == target_slug.lower())
            .filter(Destination.id != destination_id)
            .first()
        )
        if conflict is not None:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A destination with slug '{target_slug}' already exists.",
            )

    _validate_managed_image_exists(payload.image, storage)
    canonical_category = _canonicalize_category(db, payload.category)
    fields = _payload_to_db_fields(payload, canonical_category)
    fields["slug"] = target_slug
    fields["updated_at"] = utc_now_naive()

    try:
        updated_rows = atomic_update_destination_if_unchanged(
            db,
            destination_id=destination_id,
            baseline=baseline,
            new_fields=fields,
        )
        if updated_rows != 1:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "Concurrent modification detected while saving this destination. "
                    "Reload the latest record and verify changes before retrying."
                ),
            )
        db.commit()
    except HTTPException:
        raise
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Destination slug conflict.",
        ) from exc
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update destination.",
        ) from exc

    db.expire_all()
    updated_row = db.query(Destination).filter(Destination.id == destination_id).first()
    if updated_row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Destination not found.",
        )
    return DestinationOut.model_validate(updated_row)


@router.delete("/destinations/{destination_id}", response_model=AdminDeleteOut)
def delete_admin_destination(
    destination_id: int,
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminDeleteOut:
    row = db.query(Destination).filter(Destination.id == destination_id).first()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Destination not found.",
        )

    saved_count = (
        db.query(func.count(SavedDestination.id))
        .filter(SavedDestination.destination_id == destination_id)
        .scalar()
        or 0
    )
    if saved_count > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot delete '{row.name}' because {saved_count} saved-destination "
                "user record(s) reference it."
            ),
        )

    deleted_slug = row.slug
    try:
        db.delete(row)
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete destination.",
        ) from exc

    return AdminDeleteOut(status="deleted", id=destination_id, slug=deleted_slug)


@router.post(
    "/images/upload",
    response_model=AdminImageUploadOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_admin_destination_image(
    file: UploadFile = File(...),
    admin: AuthenticatedUser = Depends(require_admin),
    storage: DestinationImageStorage = Depends(get_image_storage),
) -> AdminImageUploadOut:
    """Upload, validate, optimise to WebP, and persist a destination image."""
    _enforce_upload_rate_limit(admin.clerk_id)
    try:
        raw_bytes = await read_upload_bytes_limited(file, get_max_upload_bytes())
    finally:
        await file.close()

    webp_bytes, width, height = optimise_image_to_webp(raw_bytes)
    stored = storage.save_processed_webp(webp_bytes, width=width, height=height)

    return AdminImageUploadOut(
        imageRef=stored.image_ref,
        filename=stored.filename,
        format=stored.format,
        width=stored.width,
        height=stored.height,
        sizeBytes=stored.size_bytes,
    )


@router.get("/images/unused", response_model=UnusedImagesReportOut)
def get_unused_managed_images(
    db: Session = Depends(get_db),
    storage: DestinationImageStorage = Depends(get_image_storage),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> UnusedImagesReportOut:
    """Dry-run report of managed destination images not referenced in SQLite."""
    managed = storage.list_managed_images()
    referenced = {
        row[0].strip()
        for row in db.query(Destination.image).filter(Destination.image.isnot(None)).all()
        if row[0] and row[0].strip().startswith(MANAGED_MEDIA_PREFIX)
    }
    unused = [item for item in managed if item.image_ref not in referenced]

    return UnusedImagesReportOut(
        dryRun=True,
        totalManagedFiles=len(managed),
        referencedManagedFiles=len(managed) - len(unused),
        unusedCount=len(unused),
        totalUnusedBytes=sum(item.size_bytes for item in unused),
        unusedFiles=[
            UnusedManagedImageOut(
                filename=item.filename,
                imageRef=item.image_ref,
                sizeBytes=item.size_bytes,
                modifiedAt=item.modified_at,
            )
            for item in unused
        ],
    )
