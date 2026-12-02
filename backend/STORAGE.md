# Backend Image Storage Architecture & Production Guide

## Storage Configuration

Uploaded destination images are optimised and stored on disk as UUID-named WebP files (`{uuid4_hex}.webp`) under:

- Default directory: `backend/uploads/destinations/`
- Environment override: `UPLOAD_STORAGE_DIR` (relative paths resolve under `backend/`; absolute paths are supported for mounted persistent volumes in production).
- Maximum upload size: `MAX_IMAGE_UPLOAD_MB` (default: `10`) or `MAX_IMAGE_UPLOAD_BYTES` (default: `10485760`).
- Per-administrator upload rate limit: `MAX_UPLOAD_PER_MINUTE` (default: `30`).

SQLite (`destinations.image`) stores only relative managed media references (`/media/destinations/<uuid>.webp`) rather than binary blobs or hardcoded `localhost` hostnames.

## Production Persistent Storage Requirements

1. **Mount a persistent volume** at the `UPLOAD_STORAGE_DIR` path (for example, `/var/data/kerala-explorer/uploads`). Ephemeral container filesystems lose uploaded images across deployments or container restarts.
2. **Keep backups in sync**: back up `UPLOAD_STORAGE_DIR/destinations/` alongside `kerala_explorer.db` so database references and WebP media files remain consistent after disaster recovery.
3. **Exclude uploads from source control**: `backend/uploads/` and `uploads/` are git-ignored so administrator media changes never require code edits, Git pushes, or Next.js rebuilds.
4. **Reverse-proxy body limits**: ensure Nginx / Cloudflare / load balancers allow at least `12 MB` `client_max_body_size` to pass 10 MB multipart uploads cleanly to FastAPI.

## Future Cloud Object Storage Migration

`backend/storage.py` isolates persistence behind the `DestinationImageStorage` protocol (`ensure_ready`, `save_processed_webp`, `managed_reference_exists`, `resolve_managed_file`, `list_managed_images`). To migrate to Amazon S3, Cloudflare R2, or Google Cloud Storage later, implement a cloud storage adapter conforming to `DestinationImageStorage` and swap `get_image_storage()` without modifying SQLite schemas or router contracts.

## Safe Unused Image Reporting (Dry-Run)

- API endpoint (admin-only): `GET /api/admin/images/unused`
- CLI script (read-only dry-run): `backend/.venv/Scripts/python.exe backend/scripts/report_unused_images.py`

Neither destination edits nor destination deletions remove files automatically; manual cleanup requires explicit administrator action.
