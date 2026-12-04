"""Protected Admin Studio endpoints for AI-assisted destination content generation."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

try:
    from ..auth import AuthenticatedUser, require_admin
    from ..database import get_db
    from ..schemas import (
        AdminAIContentGenerateRequest,
        AdminAIContentGenerateResponse,
    )
    from ..services.admin_ai_content_service import (
        acquire_admin_ai_slot,
        generate_admin_destination_content,
    )
except ImportError:
    from auth import AuthenticatedUser, require_admin
    from database import get_db
    from schemas import (
        AdminAIContentGenerateRequest,
        AdminAIContentGenerateResponse,
    )
    from services.admin_ai_content_service import (
        acquire_admin_ai_slot,
        generate_admin_destination_content,
    )


def _apply_no_store_headers(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


router = APIRouter(
    prefix="/api/admin/ai",
    tags=["Admin AI"],
    dependencies=[Depends(require_admin), Depends(_apply_no_store_headers)],
)


@router.post("/content/generate", response_model=AdminAIContentGenerateResponse)
def generate_destination_ai_content(
    payload: AdminAIContentGenerateRequest,
    db: Session = Depends(get_db),
    admin: AuthenticatedUser = Depends(require_admin),
) -> AdminAIContentGenerateResponse:
    """Generate a review-ready AI draft for an existing destination without modifying the DB."""
    with acquire_admin_ai_slot(admin.clerk_id):
        return generate_admin_destination_content(db, request=payload)
