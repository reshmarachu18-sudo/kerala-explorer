"""Configurable storage and Pillow image optimisation for Kerala Explorer destinations."""

from __future__ import annotations

import os
import re
import tempfile
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from typing import Protocol
from urllib.parse import urlparse

import httpx
from fastapi import HTTPException, UploadFile, status
from PIL import Image, ImageOps, UnidentifiedImageError

try:
    from .database import is_postgres_url
except ImportError:
    from database import is_postgres_url

BACKEND_DIR = Path(__file__).resolve().parent

MANAGED_MEDIA_PREFIX = "/media/destinations/"
MANAGED_OBJECT_PREFIX = "destinations/"
MANAGED_FILENAME_REGEX = re.compile(r"^[0-9a-f]{32}\.webp$")

ALLOWED_SOURCE_FORMATS = {"JPEG", "PNG", "WEBP"}
DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB local default
DEFAULT_SERVERLESS_MAX_UPLOAD_BYTES = 4 * 1024 * 1024  # 4 MB safe ceiling inside Vercel 4.5 MB limit
MAX_SUPABASE_OBJECT_BYTES = 5 * 1024 * 1024  # 5 MB Supabase bucket ceiling
DEFAULT_MAX_IMAGE_PIXELS = 25_000_000  # 25 MP decompression-bomb ceiling
DEFAULT_MAX_SOURCE_DIMENSION = 12_000  # Max width or height before resizing
DEFAULT_MAX_LONGEST_EDGE = 1920
DEFAULT_WEBP_QUALITY = 85
READ_CHUNK_SIZE = 64 * 1024
DEFAULT_HTTP_TIMEOUT_SECONDS = 15.0


def _parse_bool_env(env_name: str) -> bool:
    return (os.getenv(env_name) or "").strip().lower() in {"1", "true", "yes", "on"}


def _parse_positive_int(env_name: str, default: int) -> int:
    raw = (os.getenv(env_name) or "").strip()
    if not raw:
        return default
    try:
        parsed = int(raw)
        return parsed if parsed > 0 else default
    except ValueError:
        return default


def get_max_upload_bytes() -> int:
    """Return configured max upload size in bytes (4 MB safe ceiling on Vercel/cloud, 10 MB locally)."""
    explicit_bytes = _parse_positive_int("MAX_IMAGE_UPLOAD_BYTES", 0)
    if explicit_bytes > 0:
        return explicit_bytes
    max_mb = _parse_positive_int("MAX_IMAGE_UPLOAD_MB", 0)
    if max_mb > 0:
        return max_mb * 1024 * 1024
    if _parse_bool_env("VERCEL") or select_storage_backend() == "supabase":
        return DEFAULT_SERVERLESS_MAX_UPLOAD_BYTES
    return DEFAULT_MAX_UPLOAD_BYTES


def get_upload_root_dir() -> Path:
    """Resolve configurable root upload storage directory."""
    configured = (os.getenv("UPLOAD_STORAGE_DIR") or "").strip()
    if configured:
        candidate = Path(configured)
        if not candidate.is_absolute():
            candidate = BACKEND_DIR / candidate
        return candidate.resolve()
    return (BACKEND_DIR / "uploads").resolve()


def get_destinations_upload_dir() -> Path:
    """Return resolved destination images storage directory."""
    return (get_upload_root_dir() / "destinations").resolve()


@dataclass(frozen=True)
class StoredImageResult:
    """Metadata returned after processing and persisting an uploaded destination image."""

    image_ref: str
    filename: str
    format: str
    width: int
    height: int
    size_bytes: int


@dataclass(frozen=True)
class ManagedImageInfo:
    """Descriptor for an approved WebP file present in managed storage."""

    filename: str
    image_ref: str
    size_bytes: int
    modified_at: datetime


class DestinationImageStorage(Protocol):
    """Storage interface supporting local disk in dev and Supabase Storage in cloud production."""

    def ensure_ready(self) -> None: ...

    def save_processed_webp(
        self,
        webp_bytes: bytes,
        *,
        width: int = 0,
        height: int = 0,
    ) -> StoredImageResult: ...

    def validate_managed_filename(self, filename: str) -> str: ...

    def is_valid_managed_reference(self, image_ref: str) -> bool: ...

    def managed_reference_exists(self, image_ref: str) -> bool: ...

    def resolve_managed_file(self, filename: str) -> Path | None: ...

    def resolve_public_url(self, filename: str) -> str | None: ...

    def list_managed_images(self) -> list[ManagedImageInfo]: ...


def validate_managed_webp_filename(filename: str) -> str:
    """Validate that a managed destination image filename matches <32-hex>.webp."""
    if not filename or "/" in filename or "\\" in filename or ".." in filename or "\x00" in filename:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )
    if not MANAGED_FILENAME_REGEX.fullmatch(filename):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )
    return filename


def is_valid_managed_webp_reference(image_ref: str) -> bool:
    if not image_ref.startswith(MANAGED_MEDIA_PREFIX):
        return False
    filename = image_ref[len(MANAGED_MEDIA_PREFIX) :]
    return bool(MANAGED_FILENAME_REGEX.fullmatch(filename))


class LocalDestinationImageStorage:
    """Local filesystem implementation storing UUID-named WebP files safely on disk."""

    def __init__(self, base_dir: Path | None = None) -> None:
        self._base_dir = base_dir.resolve() if base_dir is not None else None

    @property
    def destinations_dir(self) -> Path:
        if self._base_dir is not None:
            return self._base_dir
        return get_destinations_upload_dir()

    def ensure_ready(self) -> None:
        self.destinations_dir.mkdir(parents=True, exist_ok=True)

    def validate_managed_filename(self, filename: str) -> str:
        return validate_managed_webp_filename(filename)

    def is_valid_managed_reference(self, image_ref: str) -> bool:
        return is_valid_managed_webp_reference(image_ref)

    def resolve_public_url(self, filename: str) -> str | None:
        return None

    def resolve_managed_file(self, filename: str) -> Path | None:
        safe_name = self.validate_managed_filename(filename)
        root = self.destinations_dir
        if not root.exists():
            return None

        candidate = (root / safe_name).resolve()
        if not candidate.is_relative_to(root):
            return None
        if candidate.is_symlink() or not candidate.is_file():
            return None
        return candidate

    def managed_reference_exists(self, image_ref: str) -> bool:
        if not self.is_valid_managed_reference(image_ref):
            return False
        filename = image_ref[len(MANAGED_MEDIA_PREFIX) :]
        return self.resolve_managed_file(filename) is not None

    def save_processed_webp(
        self,
        webp_bytes: bytes,
        *,
        width: int = 0,
        height: int = 0,
    ) -> StoredImageResult:
        self.ensure_ready()
        filename = f"{uuid.uuid4().hex}.webp"
        target_path = (self.destinations_dir / filename).resolve()
        if not target_path.is_relative_to(self.destinations_dir):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Invalid storage destination.",
            )

        tmp_path: Path | None = None
        try:
            with tempfile.NamedTemporaryFile(
                mode="wb",
                dir=self.destinations_dir,
                prefix=".upload_",
                suffix=".tmp",
                delete=False,
            ) as tmp_file:
                tmp_path = Path(tmp_file.name)
                tmp_file.write(webp_bytes)
                tmp_file.flush()
                os.fsync(tmp_file.fileno())

            os.replace(tmp_path, target_path)
            tmp_path = None
        except OSError as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Unable to persist processed image.",
            ) from exc
        finally:
            if tmp_path is not None and tmp_path.exists():
                try:
                    tmp_path.unlink()
                except OSError:
                    pass

        return StoredImageResult(
            image_ref=f"{MANAGED_MEDIA_PREFIX}{filename}",
            filename=filename,
            format="webp",
            width=width,
            height=height,
            size_bytes=len(webp_bytes),
        )

    def list_managed_images(self) -> list[ManagedImageInfo]:
        root = self.destinations_dir
        if not root.exists():
            return []

        items: list[ManagedImageInfo] = []
        for entry in sorted(root.iterdir(), key=lambda p: p.name):
            if entry.is_symlink() or not entry.is_file():
                continue
            if not MANAGED_FILENAME_REGEX.fullmatch(entry.name):
                continue
            resolved = entry.resolve()
            if not resolved.is_relative_to(root):
                continue
            stat = entry.stat()
            items.append(
                ManagedImageInfo(
                    filename=entry.name,
                    image_ref=f"{MANAGED_MEDIA_PREFIX}{entry.name}",
                    size_bytes=stat.st_size,
                    modified_at=datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc),
                )
            )
        return items


class SupabaseDestinationImageStorage:
    """Supabase Storage REST adapter keeping /media/destinations/<uuid>.webp references portable."""

    def __init__(
        self,
        *,
        supabase_url: str,
        service_key: str,
        bucket: str,
        timeout_seconds: float = DEFAULT_HTTP_TIMEOUT_SECONDS,
        client: httpx.Client | None = None,
    ) -> None:
        cleaned_url = supabase_url.strip().rstrip("/")
        parsed = urlparse(cleaned_url)
        host = (parsed.hostname or "").lower()
        is_local = host in {"localhost", "127.0.0.1", "::1"}
        if parsed.scheme not in {"https", "http"} or not parsed.netloc:
            raise RuntimeError("Invalid SUPABASE_URL configuration.")
        if not is_local and parsed.scheme != "https":
            raise RuntimeError("SUPABASE_URL must use HTTPS in non-local environments.")

        cleaned_key = service_key.strip()
        cleaned_bucket = bucket.strip()
        if not cleaned_key or not cleaned_bucket:
            raise RuntimeError("Incomplete Supabase Storage configuration.")

        self.supabase_url = cleaned_url
        self._service_key = cleaned_key
        self.bucket = cleaned_bucket
        self.timeout_seconds = timeout_seconds
        self._client = client

    def _auth_headers(self, extra: dict[str, str] | None = None) -> dict[str, str]:
        """Support Supabase sb_secret_ keys and legacy JWT service_role keys safely."""
        headers: dict[str, str] = {"apikey": self._service_key}
        if not self._service_key.startswith("sb_secret_"):
            headers["Authorization"] = f"Bearer {self._service_key}"
        if extra:
            headers.update(extra)
        return headers

    def _request(self, method: str, path: str, **kwargs: object) -> httpx.Response:
        url = f"{self.supabase_url}{path}"
        headers = self._auth_headers(kwargs.pop("headers", None))  # type: ignore[arg-type]
        if self._client is not None:
            return self._client.request(method, url, headers=headers, timeout=self.timeout_seconds, **kwargs)
        with httpx.Client(timeout=self.timeout_seconds) as client:
            return client.request(method, url, headers=headers, **kwargs)

    def _object_key(self, filename: str) -> str:
        safe_name = self.validate_managed_filename(filename)
        return f"{MANAGED_OBJECT_PREFIX}{safe_name}"

    def _public_url_for_filename(self, filename: str) -> str:
        safe_name = self.validate_managed_filename(filename)
        return f"{self.supabase_url}/storage/v1/object/public/{self.bucket}/{MANAGED_OBJECT_PREFIX}{safe_name}"

    def ensure_ready(self) -> None:
        try:
            resp = self._request("GET", f"/storage/v1/bucket/{self.bucket}")
        except httpx.HTTPError as exc:
            raise RuntimeError("Unable to connect to Supabase Storage bucket.") from exc
        if resp.status_code != 200:
            raise RuntimeError(
                f"Supabase Storage bucket '{self.bucket}' check failed with status {resp.status_code}."
            )

    def validate_managed_filename(self, filename: str) -> str:
        return validate_managed_webp_filename(filename)

    def is_valid_managed_reference(self, image_ref: str) -> bool:
        return is_valid_managed_webp_reference(image_ref)

    def resolve_managed_file(self, filename: str) -> Path | None:
        return None

    def object_exists(self, filename: str) -> bool:
        object_key = self._object_key(filename)
        try:
            resp = self._request(
                "HEAD",
                f"/storage/v1/object/authenticated/{self.bucket}/{object_key}",
            )
            if resp.status_code == 200:
                return True
            if resp.status_code in {400, 404}:
                return False
            # Fallback to list check if HEAD is restricted by an intermediary proxy
            list_resp = self._request(
                "POST",
                f"/storage/v1/object/list/{self.bucket}",
                headers={"Content-Type": "application/json"},
                json={"prefix": MANAGED_OBJECT_PREFIX.rstrip("/"), "search": filename, "limit": 10},
            )
            if list_resp.status_code == 200 and isinstance(list_resp.json(), list):
                return any(item.get("name") == filename for item in list_resp.json())
            return False
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to verify image in cloud storage.",
            ) from exc

    def resolve_public_url(self, filename: str) -> str | None:
        safe_name = self.validate_managed_filename(filename)
        if not self.object_exists(safe_name):
            return None
        return self._public_url_for_filename(safe_name)

    def managed_reference_exists(self, image_ref: str) -> bool:
        if not self.is_valid_managed_reference(image_ref):
            return False
        filename = image_ref[len(MANAGED_MEDIA_PREFIX) :]
        return self.object_exists(filename)

    def save_processed_webp(
        self,
        webp_bytes: bytes,
        *,
        width: int = 0,
        height: int = 0,
    ) -> StoredImageResult:
        if len(webp_bytes) > MAX_SUPABASE_OBJECT_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail="Optimised WebP image exceeds the 5 MB cloud bucket limit.",
            )

        filename = f"{uuid.uuid4().hex}.webp"
        object_key = self._object_key(filename)
        try:
            resp = self._request(
                "POST",
                f"/storage/v1/object/{self.bucket}/{object_key}",
                headers={
                    "Content-Type": "image/webp",
                    "Cache-Control": "31536000",
                    "x-upsert": "false",
                },
                content=webp_bytes,
            )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to upload processed image to cloud storage.",
            ) from exc

        if resp.status_code not in {200, 201}:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Cloud storage rejected the processed image upload.",
            )

        return StoredImageResult(
            image_ref=f"{MANAGED_MEDIA_PREFIX}{filename}",
            filename=filename,
            format="webp",
            width=width,
            height=height,
            size_bytes=len(webp_bytes),
        )

    def list_managed_images(self) -> list[ManagedImageInfo]:
        items: list[ManagedImageInfo] = []
        offset = 0
        page_limit = 100
        prefix = MANAGED_OBJECT_PREFIX.rstrip("/")

        try:
            while True:
                resp = self._request(
                    "POST",
                    f"/storage/v1/object/list/{self.bucket}",
                    headers={"Content-Type": "application/json"},
                    json={
                        "prefix": prefix,
                        "limit": page_limit,
                        "offset": offset,
                        "sortBy": {"column": "name", "order": "asc"},
                    },
                )
                if resp.status_code != 200:
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail="Unable to list managed images from cloud storage.",
                    )
                batch = resp.json()
                if not isinstance(batch, list) or not batch:
                    break

                for entry in batch:
                    if not isinstance(entry, dict):
                        continue
                    name = str(entry.get("name") or "").strip()
                    if not MANAGED_FILENAME_REGEX.fullmatch(name):
                        continue
                    meta = entry.get("metadata") if isinstance(entry.get("metadata"), dict) else {}
                    size_val = meta.get("size")
                    size_bytes = int(size_val) if isinstance(size_val, (int, float)) else 0
                    updated_raw = entry.get("updated_at") or entry.get("created_at")
                    modified_at = datetime.now(timezone.utc)
                    if isinstance(updated_raw, str) and updated_raw.strip():
                        try:
                            modified_at = datetime.fromisoformat(updated_raw.replace("Z", "+00:00"))
                        except ValueError:
                            pass
                    items.append(
                        ManagedImageInfo(
                            filename=name,
                            image_ref=f"{MANAGED_MEDIA_PREFIX}{name}",
                            size_bytes=size_bytes,
                            modified_at=modified_at,
                        )
                    )

                if len(batch) < page_limit:
                    break
                offset += page_limit
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to list managed images from cloud storage.",
            ) from exc

        return sorted(items, key=lambda item: item.filename)


def select_storage_backend() -> str:
    """Resolve storage adapter ('local' or 'supabase') cleanly from environment."""
    explicit = (os.getenv("STORAGE_BACKEND") or "").strip().lower()
    if explicit:
        if explicit not in {"local", "supabase"}:
            raise RuntimeError(
                f"Invalid STORAGE_BACKEND '{explicit}'. Expected 'local' or 'supabase'."
            )
        return explicit

    db_url = (os.getenv("DATABASE_URL") or "").strip()
    has_supabase_env = any(
        (os.getenv(k) or "").strip()
        for k in ("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_STORAGE_BUCKET")
    )
    is_prod_runtime = _parse_bool_env("VERCEL") or (
        (os.getenv("ENVIRONMENT") or "").strip().lower() == "production"
    )
    if is_postgres_url(db_url) or is_prod_runtime or has_supabase_env:
        return "supabase"
    return "local"


def create_configured_storage() -> DestinationImageStorage:
    """Instantiate the configured storage adapter and fail securely on incomplete cloud settings."""
    backend = select_storage_backend()
    if backend == "local":
        return LocalDestinationImageStorage()

    supabase_url = (os.getenv("SUPABASE_URL") or "").strip()
    service_key = (
        os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_SECRET_KEY") or ""
    ).strip()
    bucket = (os.getenv("SUPABASE_STORAGE_BUCKET") or "").strip()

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
            "Incomplete cloud storage configuration; missing: "
            + ", ".join(missing)
            + ". Refusing to fall back to local filesystem storage."
        )

    return SupabaseDestinationImageStorage(
        supabase_url=supabase_url,
        service_key=service_key,
        bucket=bucket,
    )


default_storage: DestinationImageStorage = create_configured_storage()


def get_image_storage() -> DestinationImageStorage:
    """FastAPI dependency returning the active destination image storage backend."""
    return default_storage


def _matches_supported_magic_bytes(header: bytes) -> bool:
    """Check initial file signature bytes before invoking Pillow."""
    if len(header) < 12:
        return False
    # Reject explicit text/markup/executable signatures quickly.
    stripped_start = header.lstrip()[:16].lower()
    if stripped_start.startswith((b"<svg", b"<?xml", b"<html", b"<!doctype", b"mz")):
        return False
    if header.startswith(b"\xff\xd8\xff"):
        return True
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return True
    if header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        return True
    return False


async def read_upload_bytes_limited(upload: UploadFile, max_bytes: int) -> bytes:
    """Read uploaded multipart content in chunks while enforcing size ceiling."""
    total = 0
    chunks: list[bytes] = []
    while True:
        chunk = await upload.read(READ_CHUNK_SIZE)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            max_mb = max_bytes / (1024 * 1024)
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail=f"Uploaded image exceeds maximum allowed size of {max_mb:.0f} MB.",
            )
        chunks.append(chunk)

    raw = b"".join(chunks)
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    return raw


def optimise_image_to_webp(raw_bytes: bytes) -> tuple[bytes, int, int]:
    """Validate, EXIF-orient, resize (max 1920px, no upscaling), strip metadata, and encode WebP."""
    if not _matches_supported_magic_bytes(raw_bytes[:64]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported or invalid image file. Only JPEG, PNG, and WebP images are accepted.",
        )

    previous_limit = Image.MAX_IMAGE_PIXELS
    Image.MAX_IMAGE_PIXELS = DEFAULT_MAX_IMAGE_PIXELS
    try:
        # First pass: verify structural integrity without loading full pixel buffer.
        try:
            with Image.open(BytesIO(raw_bytes)) as probe:
                if probe.format not in ALLOWED_SOURCE_FORMATS:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Unsupported image format. Only JPEG, PNG, and WebP are allowed.",
                    )
                width, height = probe.size
                if (
                    width <= 0
                    or height <= 0
                    or width > DEFAULT_MAX_SOURCE_DIMENSION
                    or height > DEFAULT_MAX_SOURCE_DIMENSION
                    or (width * height) > DEFAULT_MAX_IMAGE_PIXELS
                ):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Image dimensions exceed safety limits.",
                    )
                probe.verify()
        except HTTPException:
            raise
        except Image.DecompressionBombError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image resolution exceeds decompression safety limits.",
            ) from exc
        except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Corrupted or unreadable image file.",
            ) from exc

        # Second pass: decode full pixel payload, transpose EXIF, resize, strip metadata.
        try:
            with Image.open(BytesIO(raw_bytes)) as img:
                img.load()
                oriented = ImageOps.exif_transpose(img)
                has_alpha = (
                    oriented.mode in ("RGBA", "LA")
                    or (oriented.mode == "P" and "transparency" in oriented.info)
                    or ("transparency" in oriented.info and oriented.mode != "RGB")
                )
                target_mode = "RGBA" if has_alpha else "RGB"
                converted = oriented.convert(target_mode)

                if max(converted.size) > DEFAULT_MAX_LONGEST_EDGE:
                    converted.thumbnail(
                        (DEFAULT_MAX_LONGEST_EDGE, DEFAULT_MAX_LONGEST_EDGE),
                        Image.Resampling.LANCZOS,
                    )

                out_width, out_height = converted.size
                # Reconstruct pixel buffer to guarantee zero EXIF/XMP/comment metadata carries over.
                clean_image = Image.frombytes(
                    target_mode,
                    (out_width, out_height),
                    converted.tobytes(),
                )
                out_buffer = BytesIO()
                clean_image.save(
                    out_buffer,
                    format="WEBP",
                    quality=DEFAULT_WEBP_QUALITY,
                    method=6,
                )
                return out_buffer.getvalue(), out_width, out_height
        except HTTPException:
            raise
        except Image.DecompressionBombError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image resolution exceeds decompression safety limits.",
            ) from exc
        except (UnidentifiedImageError, OSError, ValueError) as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to decode or process image file.",
            ) from exc
    finally:
        Image.MAX_IMAGE_PIXELS = previous_limit
