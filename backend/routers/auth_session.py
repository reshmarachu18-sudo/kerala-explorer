"""Authenticated Clerk session tracking, logout confirmation, and verified webhook routes."""

from __future__ import annotations

import json
import os
import threading
import time

from clerk_backend_api import Clerk
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

try:
    from ..auth import AuthenticatedUser, require_clerk_user
    from ..database import get_db
    from ..schemas import AuthSessionLogoutOut, AuthSessionSyncOut, ClerkWebhookOut
    from ..services.ai_service import get_or_create_local_user
    from ..services.clerk_profile_service import (
        extract_profile_from_clerk_payload,
        fetch_clerk_user_profile_authoritative,
        is_stale_profile_event,
        record_profile_watermark,
    )
    from ..services.login_tracking_service import (
        record_authenticated_session,
        record_confirmed_logout,
        verify_clerk_webhook_signature,
    )
except ImportError:
    from auth import AuthenticatedUser, require_clerk_user
    from database import get_db
    from schemas import AuthSessionLogoutOut, AuthSessionSyncOut, ClerkWebhookOut
    from services.ai_service import get_or_create_local_user
    from services.clerk_profile_service import (
        extract_profile_from_clerk_payload,
        fetch_clerk_user_profile_authoritative,
        is_stale_profile_event,
        record_profile_watermark,
    )
    from services.login_tracking_service import (
        record_authenticated_session,
        record_confirmed_logout,
        verify_clerk_webhook_signature,
    )

router = APIRouter(
    prefix="/api/auth",
    tags=["Auth Session"],
)

_TERMINATION_EVENTS = frozenset({"session.ended", "session.removed", "session.revoked"})
_TERMINATED_SESSION_STATUSES = frozenset({"ended", "removed", "revoked", "expired", "abandoned"})
_WEBHOOK_REPLAY_TTL_SECONDS = 600
_MAX_SEEN_WEBHOOK_IDS = 5000
_webhook_replay_lock = threading.Lock()
_seen_webhook_ids: dict[str, float] = {}


def _is_duplicate_webhook_delivery(svix_id: str | None) -> bool:
    """Return True if this verified svix-id already succeeded recently in this instance."""
    cleaned = (svix_id or "").strip()
    if not cleaned:
        return False
    now = time.monotonic()
    with _webhook_replay_lock:
        expired = [k for k, seen_at in _seen_webhook_ids.items() if (now - seen_at) >= _WEBHOOK_REPLAY_TTL_SECONDS]
        for k in expired:
            _seen_webhook_ids.pop(k, None)
        return cleaned in _seen_webhook_ids


def _mark_webhook_delivery_processed(svix_id: str | None) -> None:
    """Record svix-id ONLY after database work succeeds so failed deliveries remain retryable."""
    cleaned = (svix_id or "").strip()
    if not cleaned:
        return
    now = time.monotonic()
    with _webhook_replay_lock:
        if len(_seen_webhook_ids) >= _MAX_SEEN_WEBHOOK_IDS and cleaned not in _seen_webhook_ids:
            oldest = min(_seen_webhook_ids, key=lambda key: _seen_webhook_ids[key])
            _seen_webhook_ids.pop(oldest, None)
        _seen_webhook_ids[cleaned] = now


def verify_clerk_session_terminated(*, clerk_id: str, session_id: str) -> tuple[bool, int | None, int | None]:
    """Query Clerk Backend API to verify that a session has truly terminated before setting logout_at."""
    secret_key = (os.getenv("CLERK_SECRET_KEY") or "").strip()
    if not secret_key or not clerk_id or not session_id:
        return False, None, None

    try:
        with Clerk(bearer_auth=secret_key) as clerk_client:
            session_obj = clerk_client.sessions.get(session_id=session_id)
    except Exception:
        return False, None, None

    if session_obj is None:
        return False, None, None
    if str(getattr(session_obj, "user_id", "") or "").strip() != clerk_id:
        return False, None, None

    status_val = str(getattr(session_obj, "status", "") or "").strip().lower()
    if status_val not in _TERMINATED_SESSION_STATUSES:
        return False, None, None

    created_at = getattr(session_obj, "created_at", None)
    updated_at = getattr(session_obj, "updated_at", None) or getattr(session_obj, "last_active_at", None)
    return (
        True,
        int(created_at) if isinstance(created_at, (int, float)) else None,
        int(updated_at) if isinstance(updated_at, (int, float)) else None,
    )


def track_verified_clerk_session(
    request: Request,
    db: Session = Depends(get_db),
    user: AuthenticatedUser = Depends(require_clerk_user),
) -> None:
    """Fail-safe dependency that records or updates verified Clerk session activity."""
    try:
        record_authenticated_session(
            db,
            clerk_id=user.clerk_id,
            clerk_session_id=user.session_id,
            verified_login_epoch=user.auth_time,
            login_method=user.login_method,
            user_agent=request.headers.get("user-agent"),
            verified_name=user.name,
            verified_email=user.email,
        )
    except Exception:
        # Tracking failures must never block or weaken authenticated requests.
        try:
            db.rollback()
        except Exception:
            pass


@router.post("/session/sync", response_model=AuthSessionSyncOut)
def sync_authenticated_session(
    request: Request,
    db: Session = Depends(get_db),
    user: AuthenticatedUser = Depends(require_clerk_user),
) -> AuthSessionSyncOut:
    """Register or throttle-update the caller's verified Clerk session."""
    try:
        result = record_authenticated_session(
            db,
            clerk_id=user.clerk_id,
            clerk_session_id=user.session_id,
            verified_login_epoch=user.auth_time,
            login_method=user.login_method,
            user_agent=request.headers.get("user-agent"),
            verified_name=user.name,
            verified_email=user.email,
        )
        return AuthSessionSyncOut(
            tracked=bool(result.get("tracked")),
            created=bool(result.get("created")),
            updated=bool(result.get("updated")),
            throttled=bool(result.get("throttled")),
        )
    except Exception:
        try:
            db.rollback()
        except Exception:
            pass
        return AuthSessionSyncOut(tracked=False, created=False, updated=False, throttled=False)


@router.post("/session/logout", response_model=AuthSessionLogoutOut)
def record_session_logout(
    db: Session = Depends(get_db),
    user: AuthenticatedUser = Depends(require_clerk_user),
) -> AuthSessionLogoutOut:
    """Record logout_at only after verifying with Clerk Backend API that the session ended."""
    if not user.session_id:
        return AuthSessionLogoutOut(loggedOut=False, updated=False)

    is_terminated, created_epoch, updated_epoch = verify_clerk_session_terminated(
        clerk_id=user.clerk_id,
        session_id=user.session_id,
    )
    if not is_terminated:
        return AuthSessionLogoutOut(loggedOut=False, updated=False)

    try:
        result = record_confirmed_logout(
            db,
            clerk_id=user.clerk_id,
            clerk_session_id=user.session_id,
            login_epoch=created_epoch,
            logout_epoch=updated_epoch,
        )
        return AuthSessionLogoutOut(
            loggedOut=bool(result.get("loggedOut")),
            updated=bool(result.get("updated")),
        )
    except Exception:
        try:
            db.rollback()
        except Exception:
            pass
        return AuthSessionLogoutOut(loggedOut=False, updated=False)


@router.post("/webhooks/clerk", response_model=ClerkWebhookOut)
async def handle_clerk_session_webhook(
    request: Request,
    db: Session = Depends(get_db),
) -> ClerkWebhookOut:
    """Verify Clerk/Svix webhook signature and handle session lifecycle events idempotently."""
    signing_secret = (os.getenv("CLERK_WEBHOOK_SIGNING_SECRET") or "").strip()
    if not signing_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Clerk webhook verification is not configured.",
        )

    raw_body = await request.body()
    is_valid = verify_clerk_webhook_signature(
        raw_body=raw_body,
        svix_id=request.headers.get("svix-id"),
        svix_timestamp=request.headers.get("svix-timestamp"),
        svix_signature=request.headers.get("svix-signature"),
        signing_secret=signing_secret,
    )
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid webhook signature.",
        )

    event_type_peek: str | None = None
    try:
        payload = json.loads(raw_body.decode("utf-8"))
        if isinstance(payload, dict) and payload.get("type"):
            event_type_peek = str(payload.get("type")).strip()
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON webhook payload.",
        ) from exc

    if not isinstance(payload, dict):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook payload structure.",
        )

    svix_id = request.headers.get("svix-id")
    if _is_duplicate_webhook_delivery(svix_id):
        return ClerkWebhookOut(
            received=True,
            processed=False,
            ignored=True,
            eventType=event_type_peek,
        )

    event_type = str(payload.get("type") or "").strip()
    data = payload.get("data")
    if not isinstance(data, dict):
        return ClerkWebhookOut(received=True, processed=False, ignored=True, eventType=event_type or None)

    session_id = str(data.get("id") or "").strip()
    clerk_user_id = str(data.get("user_id") or "").strip() or None

    if event_type in _TERMINATION_EVENTS and session_id:
        ts_val = data.get("updated_at") or payload.get("timestamp")
        created_val = data.get("created_at")
        try:
            res = record_confirmed_logout(
                db,
                clerk_id=clerk_user_id,
                clerk_session_id=session_id,
                login_epoch=created_val if isinstance(created_val, (int, float)) else None,
                logout_epoch=ts_val if isinstance(ts_val, (int, float)) else None,
                raise_on_db_error=True,
            )
        except SQLAlchemyError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database error recording session termination; retry permitted.",
            ) from exc

        _mark_webhook_delivery_processed(svix_id)
        return ClerkWebhookOut(
            received=True,
            processed=bool(res.get("loggedOut")),
            ignored=False,
            eventType=event_type,
        )

    if event_type == "session.created" and session_id and clerk_user_id:
        ts_val = data.get("created_at") or payload.get("timestamp")
        try:
            res = record_authenticated_session(
                db,
                clerk_id=clerk_user_id,
                clerk_session_id=session_id,
                verified_login_epoch=ts_val if isinstance(ts_val, (int, float)) else None,
                login_method=None,
                user_agent=None,
                raise_on_db_error=True,
            )
        except SQLAlchemyError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database error recording session creation; retry permitted.",
            ) from exc

        _mark_webhook_delivery_processed(svix_id)
        return ClerkWebhookOut(
            received=True,
            processed=bool(res.get("tracked")),
            ignored=False,
            eventType=event_type,
        )

    if event_type in {"user.created", "user.updated"}:
        webhook_clerk_id = str(data.get("id") or "").strip()
        if webhook_clerk_id:
            webhook_profile = extract_profile_from_clerk_payload(data)
            if is_stale_profile_event(webhook_clerk_id, webhook_profile.updated_at_ms):
                _mark_webhook_delivery_processed(svix_id)
                return ClerkWebhookOut(
                    received=True,
                    processed=False,
                    ignored=True,
                    eventType=event_type,
                )

            # Query authoritative Clerk user state across serverless instances so delayed user.updated
            # events never overwrite newer profile changes made elsewhere.
            auth_status, auth_profile = fetch_clerk_user_profile_authoritative(webhook_clerk_id)
            if auth_status == "error":
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Unable to retrieve authoritative user profile; retry permitted.",
                )

            effective_profile = webhook_profile
            if auth_status == "ok" and auth_profile is not None:
                if (
                    auth_profile.updated_at_ms is None
                    or webhook_profile.updated_at_ms is None
                    or auth_profile.updated_at_ms >= webhook_profile.updated_at_ms
                ):
                    effective_profile = auth_profile

            record_profile_watermark(webhook_clerk_id, effective_profile.updated_at_ms)
            try:
                get_or_create_local_user(
                    db,
                    webhook_clerk_id,
                    verified_name=effective_profile.name,
                    verified_email=effective_profile.email,
                    allow_profile_refresh=False,
                    raise_on_db_error=True,
                )
            except SQLAlchemyError as exc:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Database error syncing user profile; retry permitted.",
                ) from exc

            _mark_webhook_delivery_processed(svix_id)
            return ClerkWebhookOut(
                received=True,
                processed=True,
                ignored=False,
                eventType=event_type,
            )

    _mark_webhook_delivery_processed(svix_id)
    return ClerkWebhookOut(received=True, processed=False, ignored=True, eventType=event_type or None)
