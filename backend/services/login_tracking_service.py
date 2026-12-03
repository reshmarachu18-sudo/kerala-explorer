"""Secure Clerk session login, activity throttling, and confirmed logout tracking service."""

from __future__ import annotations

import base64
import hashlib
import hmac
import re
import time
from dataclasses import dataclass
from datetime import datetime, timezone

from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

try:
    from ..models import User, UserLoginHistory
    from .ai_service import get_or_create_local_user
except ImportError:
    from models import User, UserLoginHistory
    from services.ai_service import get_or_create_local_user

DEFAULT_ACTIVITY_THROTTLE_SECONDS = 300  # 5 minutes
DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300  # 5 minutes

_NON_BROWSER_UA_TOKENS = (
    "curl/",
    "python-httpx",
    "python-urllib",
    "python-requests",
    "undici",
    "node-fetch",
    "testclient",
    "wget/",
    "postmanruntime",
    "insomnia/",
    "bot",
    "crawler",
    "spider",
    "headless",
)


@dataclass(frozen=True)
class ClientMetadata:
    """Approximate browser-reported client metadata (nullable when unavailable)."""

    device_type: str | None = None
    browser: str | None = None
    operating_system: str | None = None


def utc_now_naive() -> datetime:
    """Return timezone-naive UTC datetime matching existing SQLAlchemy DateTime columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _epoch_to_utc_naive(epoch_value: int | float | None) -> datetime | None:
    if epoch_value is None or isinstance(epoch_value, bool):
        return None
    try:
        numeric = float(epoch_value)
    except (TypeError, ValueError):
        return None
    # Handle millisecond timestamps gracefully if provided in webhook payloads.
    if numeric > 10_000_000_000:
        numeric /= 1000.0
    if numeric <= 1_500_000_000:
        return None
    return datetime.fromtimestamp(numeric, tz=timezone.utc).replace(tzinfo=None)


def parse_client_metadata(user_agent: str | None) -> ClientMetadata:
    """Parse lightweight approximate device, browser, and OS labels from User-Agent."""
    ua = (user_agent or "").strip()
    if not ua or len(ua) < 8:
        return ClientMetadata()

    ua_lower = ua.lower()
    if any(token in ua_lower for token in _NON_BROWSER_UA_TOKENS):
        return ClientMetadata()

    # Reject synthetic non-browser tokens lacking standard browser/OS signatures.
    if not any(
        sig in ua_lower
        for sig in ("mozilla/", "chrome/", "safari/", "firefox/", "edg/", "opr/", "iphone", "ipad", "android", "windows", "mac os x", "linux")
    ):
        return ClientMetadata()

    # 1. Device type
    device_type: str | None = None
    if any(t in ua_lower for t in ("ipad", "tablet", "playbook", "silk/")):
        device_type = "Tablet"
    elif "android" in ua_lower and "mobile" not in ua_lower:
        device_type = "Tablet"
    elif any(m in ua_lower for m in ("iphone", "ipod", "windows phone", "blackberry", "opera mini")) or (
        "mobile" in ua_lower and ("android" in ua_lower or "safari" in ua_lower or "firefox" in ua_lower)
    ):
        device_type = "Mobile"
    elif any(d in ua_lower for d in ("windows nt", "macintosh", "mac os x", "x11", "linux", "cros")):
        device_type = "Desktop"

    # 2. Operating system (check mobile OS before macOS/Linux base tokens)
    operating_system: str | None = None
    if any(ios in ua_lower for ios in ("iphone", "ipad", "ipod")):
        operating_system = "iOS"
    elif "android" in ua_lower:
        operating_system = "Android"
    elif "windows nt" in ua_lower or "windows phone" in ua_lower:
        operating_system = "Windows"
    elif "cros" in ua_lower:
        operating_system = "ChromeOS"
    elif "macintosh" in ua_lower or "mac os x" in ua_lower:
        operating_system = "macOS"
    elif "linux" in ua_lower or "x11" in ua_lower:
        operating_system = "Linux"

    # 3. Browser name (specific derivatives first)
    browser: str | None = None
    if any(tok in ua_lower for tok in ("edg/", "edga/", "edgios/")):
        browser = "Edge"
    elif "opr/" in ua_lower or "opera/" in ua_lower:
        browser = "Opera"
    elif "samsungbrowser/" in ua_lower:
        browser = "Samsung Internet"
    elif any(tok in ua_lower for tok in ("crios/", "chrome/", "chromium/")):
        browser = "Chrome"
    elif any(tok in ua_lower for tok in ("fxios/", "firefox/")):
        browser = "Firefox"
    elif "safari/" in ua_lower and not any(
        tok in ua_lower for tok in ("chrome/", "crios/", "chromium/", "edg/", "opr/", "fxios/")
    ):
        browser = "Safari"

    return ClientMetadata(
        device_type=device_type,
        browser=browser,
        operating_system=operating_system,
    )


def get_session_record(db: Session, clerk_session_id: str) -> UserLoginHistory | None:
    """Fetch a single login history entry by its unique Clerk session ID."""
    cleaned = (clerk_session_id or "").strip()
    if not cleaned:
        return None
    return (
        db.query(UserLoginHistory)
        .filter(UserLoginHistory.clerk_session_id == cleaned)
        .first()
    )


def _apply_missing_metadata(
    record: UserLoginHistory,
    *,
    metadata: ClientMetadata,
    login_method: str | None,
) -> bool:
    """Backfill nullable metadata fields only when currently NULL and now reliably observed."""
    changed = False
    if record.device_type is None and metadata.device_type is not None:
        record.device_type = metadata.device_type
        changed = True
    if record.browser is None and metadata.browser is not None:
        record.browser = metadata.browser
        changed = True
    if record.operating_system is None and metadata.operating_system is not None:
        record.operating_system = metadata.operating_system
        changed = True
    if record.login_method is None and login_method is not None:
        record.login_method = login_method[:100]
        changed = True
    return changed


def record_authenticated_session(
    db: Session,
    *,
    clerk_id: str,
    clerk_session_id: str | None,
    verified_login_epoch: int | float | None = None,
    login_method: str | None = None,
    user_agent: str | None = None,
    verified_name: str | None = None,
    verified_email: str | None = None,
    throttle_seconds: int = DEFAULT_ACTIVITY_THROTTLE_SECONDS,
    now_override: datetime | None = None,
    raise_on_db_error: bool = False,
) -> dict[str, object]:
    """Record a new verified Clerk session or throttled activity update without duplicates."""
    cleaned_session_id = (clerk_session_id or "").strip()
    if not cleaned_session_id:
        return {"tracked": False, "created": False, "updated": False, "throttled": False}

    cleaned_clerk_id = (clerk_id or "").strip()
    if not cleaned_clerk_id:
        return {"tracked": False, "created": False, "updated": False, "throttled": False}

    now = now_override or utc_now_naive()
    metadata = parse_client_metadata(user_agent)
    cleaned_method = login_method.strip()[:100] if isinstance(login_method, str) and login_method.strip() else None

    existing = get_session_record(db, cleaned_session_id)
    local_user = get_or_create_local_user(
        db,
        cleaned_clerk_id,
        verified_name=verified_name,
        verified_email=verified_email,
        force_profile_refresh=(existing is None),
    )

    if existing is not None:
        # Ensure one user can never alter another user's session record.
        if existing.user_id != local_user.id:
            return {"tracked": False, "created": False, "updated": False, "throttled": False}

        # Never reopen or mutate activity timestamps for an already-terminated session.
        if existing.logout_at is not None:
            verified_login_at = _epoch_to_utc_naive(verified_login_epoch)
            # If an out-of-order termination webhook created the row first, allow verified
            # earlier login_at backfill without clearing logout_at or updating last_active_at.
            if verified_login_at is not None and verified_login_at < existing.login_at:
                existing.login_at = verified_login_at
                try:
                    db.commit()
                    return {"tracked": False, "created": False, "updated": True, "throttled": False}
                except SQLAlchemyError:
                    db.rollback()
            return {"tracked": False, "created": False, "updated": False, "throttled": False}

        meta_changed = _apply_missing_metadata(
            existing,
            metadata=metadata,
            login_method=cleaned_method,
        )
        elapsed = (now - existing.last_active_at).total_seconds() if existing.last_active_at else throttle_seconds
        should_update_activity = elapsed >= throttle_seconds

        if not meta_changed and not should_update_activity:
            return {"tracked": True, "created": False, "updated": False, "throttled": True}

        if should_update_activity:
            existing.last_active_at = now

        try:
            db.commit()
            return {"tracked": True, "created": False, "updated": True, "throttled": False}
        except SQLAlchemyError:
            db.rollback()
            if raise_on_db_error:
                raise
            return {"tracked": False, "created": False, "updated": False, "throttled": False}

    verified_login_at = _epoch_to_utc_naive(verified_login_epoch) or now
    new_record = UserLoginHistory(
        user_id=local_user.id,
        clerk_session_id=cleaned_session_id,
        login_at=verified_login_at,
        logout_at=None,
        login_method=cleaned_method,
        device_type=metadata.device_type,
        browser=metadata.browser,
        operating_system=metadata.operating_system,
        last_active_at=now,
    )

    try:
        db.add(new_record)
        db.commit()
        return {"tracked": True, "created": True, "updated": False, "throttled": False}
    except IntegrityError:
        # Concurrent request inserted the exact same clerk_session_id first; re-read safely.
        db.rollback()
        winner = get_session_record(db, cleaned_session_id)
        if winner is not None and winner.user_id == local_user.id:
            return {"tracked": True, "created": False, "updated": False, "throttled": True}
        return {"tracked": False, "created": False, "updated": False, "throttled": False}
    except SQLAlchemyError:
        db.rollback()
        if raise_on_db_error:
            raise
        return {"tracked": False, "created": False, "updated": False, "throttled": False}


def record_confirmed_logout(
    db: Session,
    *,
    clerk_id: str | None,
    clerk_session_id: str | None,
    login_epoch: int | float | None = None,
    logout_epoch: int | float | None = None,
    now_override: datetime | None = None,
    raise_on_db_error: bool = False,
) -> dict[str, object]:
    """Record confirmed logout_at timestamp only for the matching Clerk session and owner.

    Handles out-of-order termination events arriving before initial session creation.
    """
    cleaned_session_id = (clerk_session_id or "").strip()
    if not cleaned_session_id:
        return {"loggedOut": False, "updated": False}

    logout_ts = _epoch_to_utc_naive(logout_epoch) or now_override or utc_now_naive()
    existing = get_session_record(db, cleaned_session_id)

    if existing is None:
        cleaned_clerk_id = (clerk_id or "").strip()
        if not cleaned_clerk_id:
            return {"loggedOut": False, "updated": False}
        local_user = get_or_create_local_user(db, cleaned_clerk_id)
        login_ts = _epoch_to_utc_naive(login_epoch) or logout_ts
        if login_ts > logout_ts:
            login_ts = logout_ts

        terminated_record = UserLoginHistory(
            user_id=local_user.id,
            clerk_session_id=cleaned_session_id,
            login_at=login_ts,
            logout_at=logout_ts,
            last_active_at=logout_ts,
        )
        try:
            db.add(terminated_record)
            db.commit()
            return {"loggedOut": True, "updated": True}
        except IntegrityError:
            db.rollback()
            existing = get_session_record(db, cleaned_session_id)
            if existing is None or existing.user_id != local_user.id:
                return {"loggedOut": False, "updated": False}
        except SQLAlchemyError:
            db.rollback()
            if raise_on_db_error:
                raise
            return {"loggedOut": False, "updated": False}

    if clerk_id is not None:
        cleaned_clerk_id = clerk_id.strip()
        if not cleaned_clerk_id:
            return {"loggedOut": False, "updated": False}
        owner = db.query(User.id).filter(User.clerk_id == cleaned_clerk_id).first()
        if owner is None or owner[0] != existing.user_id:
            return {"loggedOut": False, "updated": False}

    if existing.logout_at is not None:
        return {"loggedOut": True, "updated": False}

    existing.logout_at = logout_ts
    if existing.last_active_at is None or logout_ts > existing.last_active_at:
        existing.last_active_at = logout_ts

    try:
        db.commit()
        return {"loggedOut": True, "updated": True}
    except SQLAlchemyError:
        db.rollback()
        if raise_on_db_error:
            raise
        return {"loggedOut": False, "updated": False}


def verify_clerk_webhook_signature(
    *,
    raw_body: bytes,
    svix_id: str | None,
    svix_timestamp: str | None,
    svix_signature: str | None,
    signing_secret: str,
    tolerance_seconds: int = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
    now_epoch: float | None = None,
) -> bool:
    """Verify Clerk/Svix HMAC-SHA256 webhook signatures cleanly using Python stdlib."""
    if not (svix_id and svix_timestamp and svix_signature and signing_secret):
        return False

    try:
        ts = int(svix_timestamp.strip())
    except ValueError:
        return False

    current = time.time() if now_epoch is None else now_epoch
    if abs(current - ts) > tolerance_seconds:
        return False

    secret_val = signing_secret.strip()
    if secret_val.startswith("whsec_"):
        secret_val = secret_val[len("whsec_") :]
    try:
        secret_bytes = base64.b64decode(secret_val)
    except Exception:
        return False
    if not secret_bytes:
        return False

    signed_payload = f"{svix_id.strip()}.{svix_timestamp.strip()}.".encode("utf-8") + raw_body
    expected_sig = base64.b64encode(
        hmac.new(secret_bytes, signed_payload, hashlib.sha256).digest()
    ).decode("ascii")

    # Svix header contains space-delimited versioned tokens like "v1,<b64> v1,<b64>".
    for token in re.split(r"\s+", svix_signature.strip()):
        if "," not in token:
            continue
        version, sig_b64 = token.split(",", 1)
        if version == "v1" and hmac.compare_digest(expected_sig, sig_b64.strip()):
            return True
    return False
