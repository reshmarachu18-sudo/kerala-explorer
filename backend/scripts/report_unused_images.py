"""Dry-run reporting script for unused managed destination images.

Never modifies or deletes files or database records; prints a JSON summary of
managed WebP files in backend/uploads/destinations/ that are not referenced by
any row in destinations.image.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import SessionLocal  # noqa: E402
from models import Destination  # noqa: E402
from storage import MANAGED_MEDIA_PREFIX, default_storage  # noqa: E402


def build_unused_report() -> dict[str, object]:
    managed_files = default_storage.list_managed_images()
    with SessionLocal() as db:
        referenced = {
            row[0].strip()
            for row in db.query(Destination.image).filter(Destination.image.isnot(None)).all()
            if row[0] and row[0].strip().startswith(MANAGED_MEDIA_PREFIX)
        }

    unused = [item for item in managed_files if item.image_ref not in referenced]
    return {
        "dryRun": True,
        "totalManagedFiles": len(managed_files),
        "referencedManagedFiles": len(managed_files) - len(unused),
        "unusedCount": len(unused),
        "totalUnusedBytes": sum(item.size_bytes for item in unused),
        "unusedFiles": [
            {
                "filename": item.filename,
                "imageRef": item.image_ref,
                "sizeBytes": item.size_bytes,
                "modifiedAt": item.modified_at.isoformat(),
            }
            for item in unused
        ],
    }


if __name__ == "__main__":
    print(json.dumps(build_unused_report(), indent=2))
