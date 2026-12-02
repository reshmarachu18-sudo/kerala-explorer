"""Safe media-serving routes for approved managed destination images."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.responses import FileResponse, RedirectResponse

try:
    from ..storage import DestinationImageStorage, get_image_storage
except ImportError:
    from storage import DestinationImageStorage, get_image_storage

router = APIRouter(
    prefix="/media",
    tags=["Media"],
)


@router.get("/destinations/{filename}")
def serve_destination_image(
    filename: str,
    storage: DestinationImageStorage = Depends(get_image_storage),
) -> Response:
    """Serve approved UUID-named WebP files via local disk or public cloud redirect."""
    file_path = storage.resolve_managed_file(filename)
    if file_path is not None:
        return FileResponse(
            path=file_path,
            media_type="image/webp",
            headers={
                "Cache-Control": "public, max-age=31536000, immutable",
                "X-Content-Type-Options": "nosniff",
            },
        )

    public_url = storage.resolve_public_url(filename)
    if public_url is not None:
        return RedirectResponse(
            url=public_url,
            status_code=status.HTTP_307_TEMPORARY_REDIRECT,
            headers={
                "Cache-Control": "public, max-age=31536000, immutable",
                "X-Content-Type-Options": "nosniff",
            },
        )

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Image not found.",
    )
