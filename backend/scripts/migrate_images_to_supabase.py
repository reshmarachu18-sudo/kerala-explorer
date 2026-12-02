"""Safe WebP image migration tool from local uploads to Supabase Storage.

Usage examples:
  Inspect source WebP checksums & dry-run against Supabase Storage (.env.cloud):
    backend/.venv/Scripts/python.exe backend/scripts/migrate_images_to_supabase.py --dry-run

  Upload missing WebP files after explicit user approval:
    backend/.venv/Scripts/python.exe backend/scripts/migrate_images_to_supabase.py --apply --confirm-upload
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import httpx
from dotenv import dotenv_values

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from storage import (  # noqa: E402
    MANAGED_FILENAME_REGEX,
    MANAGED_MEDIA_PREFIX,
    MANAGED_OBJECT_PREFIX,
    SupabaseDestinationImageStorage,
)

DEFAULT_SOURCE_DIR = BACKEND_DIR / "uploads" / "destinations"
DEFAULT_BACKUP_DIR = Path(
    r"C:\Users\user\kerala-explorer-backups\pre_cloud_20261202_115004\uploads\destinations"
)
DEFAULT_ENV_CLOUD = BACKEND_DIR / ".env.cloud"


def _sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _collect_local_webp_assets(source_dir: Path, backup_dir: Path | None) -> list[dict[str, Any]]:
    resolved = source_dir.resolve()
    if not resolved.exists() or not resolved.is_dir():
        raise FileNotFoundError(f"Source image directory not found: {resolved}")

    assets: list[dict[str, Any]] = []
    for entry in sorted(resolved.iterdir(), key=lambda p: p.name):
        if entry.is_symlink() or not entry.is_file():
            continue
        if not MANAGED_FILENAME_REGEX.fullmatch(entry.name):
            continue
        raw = entry.read_bytes()
        if not (len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"):
            raise RuntimeError(f"File '{entry.name}' does not have valid WebP header bytes.")
        digest = _sha256_hex(raw)

        backup_match: bool | None = None
        if backup_dir is not None and backup_dir.exists():
            bak_file = backup_dir / entry.name
            if bak_file.is_file():
                bak_bytes = bak_file.read_bytes()
                backup_match = len(bak_bytes) == len(raw) and _sha256_hex(bak_bytes) == digest
            else:
                backup_match = False

        assets.append(
            {
                "filename": entry.name,
                "image_ref": f"{MANAGED_MEDIA_PREFIX}{entry.name}",
                "object_path": f"{MANAGED_OBJECT_PREFIX}{entry.name}",
                "path": entry,
                "size_bytes": len(raw),
                "sha256": digest,
                "backup_parity": backup_match,
                "_bytes": raw,
            }
        )
    return assets


def _build_supabase_storage_from_env(env_path: Path) -> SupabaseDestinationImageStorage:
    if not env_path.exists():
        raise FileNotFoundError(f"Cloud environment file not found: {env_path}")
    vals = dotenv_values(env_path)
    supabase_url = str(vals.get("SUPABASE_URL") or "").strip()
    service_key = str(
        vals.get("SUPABASE_SERVICE_ROLE_KEY") or vals.get("SUPABASE_SECRET_KEY") or ""
    ).strip()
    bucket = str(vals.get("SUPABASE_STORAGE_BUCKET") or "").strip()

    missing = [
        name
        for name, val in (
            ("SUPABASE_URL", supabase_url),
            ("SUPABASE_SERVICE_ROLE_KEY", service_key),
            ("SUPABASE_STORAGE_BUCKET", bucket),
        )
        if not val
    ]
    if missing:
        raise RuntimeError(
            f"Incomplete cloud storage configuration in {env_path.name}; missing: {', '.join(missing)}"
        )

    return SupabaseDestinationImageStorage(
        supabase_url=supabase_url,
        service_key=service_key,
        bucket=bucket,
    )


def _inspect_bucket_metadata(storage: SupabaseDestinationImageStorage) -> dict[str, Any]:
    resp = storage._request("GET", f"/storage/v1/bucket/{storage.bucket}")
    if resp.status_code != 200:
        raise RuntimeError(
            f"Unable to inspect bucket '{storage.bucket}' (HTTP {resp.status_code})."
        )
    data = resp.json()
    return {
        "bucket": data.get("name"),
        "public": data.get("public"),
        "file_size_limit": data.get("file_size_limit"),
        "allowed_mime_types": data.get("allowed_mime_types"),
    }


def _fetch_existing_object_bytes(
    storage: SupabaseDestinationImageStorage,
    object_key: str,
) -> bytes | None:
    resp = storage._request(
        "GET",
        f"/storage/v1/object/authenticated/{storage.bucket}/{object_key}",
    )
    if resp.status_code == 200:
        return resp.content
    if resp.status_code in {400, 404}:
        return None
    raise RuntimeError(
        f"Unexpected HTTP {resp.status_code} checking remote object '{object_key}'."
    )


def inspect_migration_plan(
    storage: SupabaseDestinationImageStorage,
    assets: list[dict[str, Any]],
) -> dict[str, Any]:
    bucket_info = _inspect_bucket_metadata(storage)
    size_limit = bucket_info.get("file_size_limit")

    plan_items: list[dict[str, Any]] = []
    conflicts: list[dict[str, Any]] = []

    for asset in assets:
        if isinstance(size_limit, int) and asset["size_bytes"] > size_limit:
            conflicts.append(
                {
                    "filename": asset["filename"],
                    "reason": "exceeds_bucket_size_limit",
                    "size_bytes": asset["size_bytes"],
                    "file_size_limit": size_limit,
                }
            )
            continue

        remote_bytes = _fetch_existing_object_bytes(storage, asset["object_path"])
        if remote_bytes is None:
            action = "planned_upload"
            remote_sha = None
            remote_size = None
        else:
            remote_sha = _sha256_hex(remote_bytes)
            remote_size = len(remote_bytes)
            if remote_size == asset["size_bytes"] and remote_sha == asset["sha256"]:
                action = "identical_skip"
            else:
                action = "conflict"
                conflicts.append(
                    {
                        "filename": asset["filename"],
                        "reason": "checksum_or_size_mismatch",
                        "local_size": asset["size_bytes"],
                        "remote_size": remote_size,
                        "local_sha256": asset["sha256"],
                        "remote_sha256": remote_sha,
                    }
                )

        plan_items.append(
            {
                "filename": asset["filename"],
                "image_ref": asset["image_ref"],
                "object_path": asset["object_path"],
                "size_bytes": asset["size_bytes"],
                "sha256": asset["sha256"],
                "backup_parity": asset["backup_parity"],
                "remote_exists": remote_bytes is not None,
                "remote_size_bytes": remote_size,
                "remote_sha256": remote_sha,
                "action": action,
            }
        )

    return {
        "bucket": bucket_info,
        "items": plan_items,
        "conflicts": conflicts,
        "summary": {
            "total_local_files": len(assets),
            "planned_upload": sum(1 for i in plan_items if i["action"] == "planned_upload"),
            "identical_skip": sum(1 for i in plan_items if i["action"] == "identical_skip"),
            "conflicts": len(conflicts),
        },
    }


def apply_image_migration(
    storage: SupabaseDestinationImageStorage,
    assets: list[dict[str, Any]],
) -> dict[str, Any]:
    plan = inspect_migration_plan(storage, assets)
    if plan["conflicts"]:
        raise RuntimeError(
            f"Aborting upload due to {len(plan['conflicts'])} conflict(s): {plan['conflicts']}"
        )

    asset_by_name = {a["filename"]: a for a in assets}
    results: list[dict[str, Any]] = []

    for item in plan["items"]:
        fname = item["filename"]
        asset = asset_by_name[fname]
        if item["action"] == "identical_skip":
            results.append({"filename": fname, "status": "skipped_identical"})
            continue

        resp = storage._request(
            "POST",
            f"/storage/v1/object/{storage.bucket}/{asset['object_path']}",
            headers={
                "Content-Type": "image/webp",
                "Cache-Control": "31536000",
                "x-upsert": "false",
            },
            content=asset["_bytes"],
        )
        if resp.status_code not in {200, 201}:
            raise RuntimeError(
                f"Upload failed for '{fname}' with HTTP {resp.status_code}."
            )

        # Verify uploaded object via public retrieval URL (exact size + SHA-256 parity)
        public_url = storage._public_url_for_filename(fname)
        verify_resp = httpx.get(public_url, timeout=storage.timeout_seconds)
        if verify_resp.status_code != 200:
            raise RuntimeError(
                f"Post-upload public retrieval check failed for '{fname}' (HTTP {verify_resp.status_code})."
            )
        remote_bytes = verify_resp.content
        remote_sha = _sha256_hex(remote_bytes)
        if len(remote_bytes) != asset["size_bytes"] or remote_sha != asset["sha256"]:
            raise RuntimeError(
                f"Post-upload parity mismatch for '{fname}': "
                f"local=({asset['size_bytes']}, {asset['sha256']}), "
                f"remote=({len(remote_bytes)}, {remote_sha})"
            )

        results.append(
            {
                "filename": fname,
                "object_path": asset["object_path"],
                "size_bytes": len(remote_bytes),
                "sha256": remote_sha,
                "public_status": verify_resp.status_code,
                "status": "uploaded_and_verified",
            }
        )

    return {"uploaded": results}


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Safely migrate existing local managed WebP images to Supabase Storage."
    )
    parser.add_argument(
        "--source-dir",
        type=Path,
        default=DEFAULT_SOURCE_DIR,
        help="Local managed WebP directory (read-only source).",
    )
    parser.add_argument(
        "--backup-dir",
        type=Path,
        default=DEFAULT_BACKUP_DIR,
        help="Pre-cloud backup directory for source checksum verification.",
    )
    parser.add_argument(
        "--env-file",
        type=Path,
        default=DEFAULT_ENV_CLOUD,
        help="Explicit cloud env file containing Supabase Storage credentials.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Verify checksums and inspect bucket state without uploading files.",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Upload missing WebP objects to Supabase Storage (requires --confirm-upload).",
    )
    parser.add_argument(
        "--confirm-upload",
        action="store_true",
        help="Explicit confirmation required alongside --apply.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(argv)
    if args.apply and args.dry_run:
        print("ERROR: Cannot combine --dry-run and --apply.", file=sys.stderr)
        return 2
    if not args.apply and not args.dry_run:
        print("ERROR: Specify either --dry-run or (--apply --confirm-upload).", file=sys.stderr)
        return 2
    if args.apply and not args.confirm_upload:
        print("ERROR: Upload refused without explicit --confirm-upload acknowledgement.", file=sys.stderr)
        return 2

    assets = _collect_local_webp_assets(args.source_dir, args.backup_dir)
    storage = _build_supabase_storage_from_env(args.env_file)
    storage.ensure_ready()

    if args.dry_run:
        plan = inspect_migration_plan(storage, assets)
        print(json.dumps({"mode": "dry-run", **plan}, indent=2))
        return 3 if plan["conflicts"] else 0

    result = apply_image_migration(storage, assets)
    print(json.dumps({"mode": "apply", **result}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
