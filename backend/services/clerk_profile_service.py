"""Verified Clerk user profile resolution and throttled synchronisation service."""

from __future__ import annotations

import os
import threading
import time
from dataclasses import dataclass
from typing import Any

from clerk_backend_api import Clerk
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

try:
    from ..models import User
except ImportError:
    from models import User

PROFILE_REFRESH_TTL_SECONDS = 900  # 15 minutes for verified existing profiles
FAILURE_RETRY_COOLDOWN_SECONDS = 60  # Avoid hammering Clerk on transient outages
MAX_CACHE_ENTRIES = 2000
MAX_NAME_LENGTH = 150
MAX_EMAIL_LENGTH = 255

_PLACEHOLDER_NAMES = frozenset(
    {
        "unknown",
        "unknown name",
        "unnamed",
        "unnamed user",
        "name not provided",
        "null",
        "none",
        "n/a",
    }
)


@dataclass(frozen=True)
class ClerkUserProfile:
    """Normalized profile metadata sourced from verified Clerk claims or Clerk API."""

    name: str | None = None
    email: str | None = None
    updated_at_ms: int | None = None


@dataclass(frozen=True)
class _SyncCacheEntry:
    checked_at: float
    ttl_seconds: int


_cache_lock = threading.Lock()
_profile_sync_cache: dict[str, _SyncCacheEntry] = {}
_profile_watermarks_ms: dict[str, int] = {}


def reset_clerk_profile_cache() -> None:
    """Clear in-process Clerk profile sync cache and watermarks (used in tests)."""
    with _cache_lock:
        _profile_sync_cache.clear()
        _profile_watermarks_ms.clear()


def _clean_whitespace(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    collapsed = " ".join(value.split()).strip()
    return collapsed or None


def is_missing_or_placeholder_name(value: object) -> bool:
    """Return True when a stored or upstream name is NULL, empty, or a known placeholder."""
    cleaned = _clean_whitespace(value)
    if cleaned is None:
        return True
    return cleaned.casefold() in _PLACEHOLDER_NAMES


def normalize_email(value: object) -> str | None:
    """Normalize an email address without fabricating missing values."""
    cleaned = _clean_whitespace(value)
    if not cleaned or "@" not in cleaned:
        return None
    return cleaned[:MAX_EMAIL_LENGTH]


def combine_clerk_name(
    *,
    first_name: object = None,
    last_name: object = None,
    full_name: object = None,
) -> str | None:
    """Combine first/last/full name cleanly without extra whitespace or placeholder values."""
    first = _clean_whitespace(first_name)
    last = _clean_whitespace(last_name)
    parts = [part for part in (first, last) if part and not is_missing_or_placeholder_name(part)]
    if parts:
        return " ".join(parts)[:MAX_NAME_LENGTH]

    full = _clean_whitespace(full_name)
    if full and not is_missing_or_placeholder_name(full):
        return full[:MAX_NAME_LENGTH]

    return None


def _read_attr_or_key(obj: Any, key: str) -> Any:
    if isinstance(obj, dict):
        return obj.get(key)
    return getattr(obj, key, None)


def _is_email_entry_verified(entry: Any) -> bool:
    """Ensure email addresses with explicit unverified status are never treated as verified."""
    verification = _read_attr_or_key(entry, "verification")
    if verification is None:
        return True
    raw_status = _read_attr_or_key(verification, "status")
    if raw_status is None:
        return True
    status_val = getattr(raw_status, "value", raw_status)
    return str(status_val).strip().lower() == "verified"


def _normalize_updated_ms(raw_ts: Any) -> int | None:
    if isinstance(raw_ts, bool) or not isinstance(raw_ts, (int, float)):
        return None
    numeric = int(raw_ts)
    if numeric <= 0:
        return None
    if numeric < 10_000_000_000:
        return numeric * 1000
    return numeric


def is_stale_profile_event(clerk_id: str, updated_at_ms: int | None) -> bool:
    """Return True if an incoming profile event predates a newer known profile timestamp."""
    if not clerk_id or updated_at_ms is None:
        return False
    with _cache_lock:
        known = _profile_watermarks_ms.get(clerk_id)
        return known is not None and updated_at_ms < known


def record_profile_watermark(clerk_id: str, updated_at_ms: int | None) -> None:
    """Record highest observed Clerk profile updated_at timestamp for out-of-order protection."""
    if not clerk_id or updated_at_ms is None:
        return
    with _cache_lock:
        existing = _profile_watermarks_ms.get(clerk_id)
        if existing is not None and updated_at_ms <= existing:
            return
        if len(_profile_watermarks_ms) >= MAX_CACHE_ENTRIES and clerk_id not in _profile_watermarks_ms:
            oldest_key = next(iter(_profile_watermarks_ms))
            _profile_watermarks_ms.pop(oldest_key, None)
        _profile_watermarks_ms[clerk_id] = updated_at_ms


def extract_primary_clerk_email(user_obj: Any) -> str | None:
    """Resolve the verified primary email address from a Clerk User object or webhook payload."""
    if user_obj is None:
        return None

    direct_email = normalize_email(_read_attr_or_key(user_obj, "email"))
    primary_id = _clean_whitespace(_read_attr_or_key(user_obj, "primary_email_address_id"))
    email_entries = _read_attr_or_key(user_obj, "email_addresses")

    if isinstance(email_entries, list) and email_entries:
        if primary_id:
            for entry in email_entries:
                entry_id = _clean_whitespace(_read_attr_or_key(entry, "id"))
                if entry_id == primary_id:
                    if not _is_email_entry_verified(entry):
                        return None
                    matched = normalize_email(_read_attr_or_key(entry, "email_address"))
                    if matched:
                        return matched

        for entry in email_entries:
            if not _is_email_entry_verified(entry):
                continue
            fallback_email = normalize_email(_read_attr_or_key(entry, "email_address"))
            if fallback_email:
                return fallback_email

        return None

    return direct_email


def extract_profile_from_clerk_payload(user_obj: Any) -> ClerkUserProfile:
    """Extract normalized name, verified primary email, and updated_at from a Clerk object."""
    if user_obj is None:
        return ClerkUserProfile()

    name = combine_clerk_name(
        first_name=_read_attr_or_key(user_obj, "first_name"),
        last_name=_read_attr_or_key(user_obj, "last_name"),
        full_name=_read_attr_or_key(user_obj, "full_name") or _read_attr_or_key(user_obj, "name"),
    )
    email = extract_primary_clerk_email(user_obj)
    updated_at_ms = _normalize_updated_ms(_read_attr_or_key(user_obj, "updated_at"))
    return ClerkUserProfile(name=name, email=email, updated_at_ms=updated_at_ms)


def extract_profile_from_jwt_claims(payload: dict[str, Any] | None) -> ClerkUserProfile:
    """Extract optional name and email only when present inside verified JWT claims."""
    if not isinstance(payload, dict):
        return ClerkUserProfile()

    name = combine_clerk_name(
        first_name=payload.get("given_name") or payload.get("first_name"),
        last_name=payload.get("family_name") or payload.get("last_name"),
        full_name=payload.get("name") or payload.get("full_name"),
    )
    email = normalize_email(payload.get("email") or payload.get("email_address"))
    return ClerkUserProfile(name=name, email=email)


def fetch_clerk_user_profile_authoritative(clerk_id: str) -> tuple[str, ClerkUserProfile | None]:
    """Query Clerk Backend API and classify outcome as ok, not_found, unconfigured, or error."""
    cleaned_id = _clean_whitespace(clerk_id)
    secret_key = (os.getenv("CLERK_SECRET_KEY") or "").strip()
    if not cleaned_id or not secret_key:
        return "unconfigured", None

    try:
        with Clerk(bearer_auth=secret_key) as clerk_client:
            user_obj = clerk_client.users.get(user_id=cleaned_id)
    except Exception as exc:
        status_code = getattr(exc, "status_code", None)
        if status_code is None:
            raw_resp = getattr(exc, "raw_response", None)
            status_code = getattr(raw_resp, "status_code", None)
        if status_code == 404:
            return "not_found", None
        return "error", None

    if user_obj is None:
        return "not_found", None
    profile = extract_profile_from_clerk_payload(user_obj)
    record_profile_watermark(cleaned_id, profile.updated_at_ms)
    return "ok", profile


def fetch_clerk_user_profile(clerk_id: str) -> ClerkUserProfile | None:
    """Retrieve a user's profile securely from Clerk Backend API by verified clerk_id."""
    status_tag, profile = fetch_clerk_user_profile_authoritative(clerk_id)
    return profile if status_tag == "ok" else None


def _is_cache_fresh(clerk_id: str, now_mono: float) -> bool:
    with _cache_lock:
        entry = _profile_sync_cache.get(clerk_id)
        if entry is None:
            return False
        if (now_mono - entry.checked_at) < entry.ttl_seconds:
            return True
        _profile_sync_cache.pop(clerk_id, None)
        return False


def _mark_cache(clerk_id: str, now_mono: float, *, ttl_seconds: int) -> None:
    with _cache_lock:
        if len(_profile_sync_cache) >= MAX_CACHE_ENTRIES and clerk_id not in _profile_sync_cache:
            # Drop the oldest entry when cache reaches its serverless memory bound.
            oldest_key = min(
                _profile_sync_cache,
                key=lambda key: _profile_sync_cache[key].checked_at,
            )
            _profile_sync_cache.pop(oldest_key, None)
        _profile_sync_cache[clerk_id] = _SyncCacheEntry(
            checked_at=now_mono,
            ttl_seconds=ttl_seconds,
        )


def resolve_initial_user_profile(
    clerk_id: str,
    *,
    verified_name: str | None = None,
    verified_email: str | None = None,
    allow_api_lookup: bool = True,
) -> ClerkUserProfile:
    """Resolve name and primary email before creating a new local User row."""
    clean_jwt_name = (
        _clean_whitespace(verified_name)[:MAX_NAME_LENGTH]
        if verified_name and not is_missing_or_placeholder_name(verified_name)
        else None
    )
    clean_jwt_email = normalize_email(verified_email)

    if (clean_jwt_name and clean_jwt_email) or not allow_api_lookup:
        return ClerkUserProfile(name=clean_jwt_name, email=clean_jwt_email)

    now_mono = time.monotonic()
    api_profile = fetch_clerk_user_profile(clerk_id)
    if api_profile is None:
        _mark_cache(clerk_id, now_mono, ttl_seconds=FAILURE_RETRY_COOLDOWN_SECONDS)
        return ClerkUserProfile(name=clean_jwt_name, email=clean_jwt_email)

    _mark_cache(clerk_id, now_mono, ttl_seconds=PROFILE_REFRESH_TTL_SECONDS)
    return ClerkUserProfile(
        name=api_profile.name or clean_jwt_name,
        email=api_profile.email or clean_jwt_email,
    )


def apply_verified_profile_to_user(
    db: Session,
    local_user: User,
    *,
    profile: ClerkUserProfile,
    commit: bool = True,
    raise_on_db_error: bool = False,
) -> bool:
    """Apply verified profile attributes to an existing User without wiping valid names."""
    changed = False

    if profile.name and not is_missing_or_placeholder_name(profile.name):
        if local_user.name != profile.name:
            local_user.name = profile.name
            changed = True

    if profile.email and local_user.email != profile.email:
        local_user.email = profile.email
        changed = True

    if not changed:
        return False

    if not commit:
        return True

    try:
        db.commit()
        db.refresh(local_user)
        return True
    except SQLAlchemyError:
        db.rollback()
        if raise_on_db_error:
            raise
        return False


def sync_local_user_profile(
    db: Session,
    local_user: User,
    *,
    verified_name: str | None = None,
    verified_email: str | None = None,
    allow_api_lookup: bool = True,
    force_refresh: bool = False,
    raise_on_db_error: bool = False,
) -> bool:
    """Keep an existing local User aligned with Clerk profile without per-request API calls."""
    clean_jwt_name = (
        _clean_whitespace(verified_name)[:MAX_NAME_LENGTH]
        if verified_name and not is_missing_or_placeholder_name(verified_name)
        else None
    )
    clean_jwt_email = normalize_email(verified_email)

    jwt_updated = apply_verified_profile_to_user(
        db,
        local_user,
        profile=ClerkUserProfile(name=clean_jwt_name, email=clean_jwt_email),
        commit=True,
        raise_on_db_error=raise_on_db_error,
    )

    missing_name = is_missing_or_placeholder_name(local_user.name)
    missing_email = normalize_email(local_user.email) is None

    if not allow_api_lookup:
        return jwt_updated

    now_mono = time.monotonic()
    if not force_refresh and _is_cache_fresh(local_user.clerk_id, now_mono):
        return jwt_updated

    # Skip Clerk API if both fields came cleanly from verified JWT claims and refresh is unforced.
    if not force_refresh and clean_jwt_name and clean_jwt_email and not missing_name and not missing_email:
        _mark_cache(local_user.clerk_id, now_mono, ttl_seconds=PROFILE_REFRESH_TTL_SECONDS)
        return jwt_updated

    api_profile = fetch_clerk_user_profile(local_user.clerk_id)
    if api_profile is None:
        # Preserve any existing valid local name/email during transient Clerk API failures.
        _mark_cache(local_user.clerk_id, now_mono, ttl_seconds=FAILURE_RETRY_COOLDOWN_SECONDS)
        return jwt_updated

    _mark_cache(local_user.clerk_id, now_mono, ttl_seconds=PROFILE_REFRESH_TTL_SECONDS)
    api_updated = apply_verified_profile_to_user(
        db,
        local_user,
        profile=api_profile,
        commit=True,
    )
    return jwt_updated or api_updated
