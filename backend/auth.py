"""Server-side Clerk session verification for FastAPI endpoints."""

from __future__ import annotations

import base64
import os
from dataclasses import dataclass
from pathlib import Path

import httpx
from clerk_backend_api.security import authenticate_request
from clerk_backend_api.security.types import AuthenticateRequestOptions
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request, status

try:
    from .services.clerk_profile_service import extract_profile_from_jwt_claims
except ImportError:
    from services.clerk_profile_service import extract_profile_from_jwt_claims

BACKEND_DIR = Path(__file__).resolve().parent
ROOT_DIR = BACKEND_DIR.parent

# Load backend/.env first if present, then root .env.local / .env without overriding process env.
load_dotenv(BACKEND_DIR / ".env", override=False)
load_dotenv(ROOT_DIR / ".env.local", override=False)
load_dotenv(ROOT_DIR / ".env", override=False)

DEFAULT_ALLOWED_PARTIES = {
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://localhost:3000",
    "https://127.0.0.1:3000",
    "https://kerala-explorer-rouge.vercel.app",
}


@dataclass(frozen=True)
class AuthenticatedUser:
    """Verified Clerk identity extracted exclusively from a verified session JWT."""

    clerk_id: str
    session_id: str | None = None
    auth_time: int | None = None
    login_method: str | None = None
    name: str | None = None
    email: str | None = None


def _derive_expected_issuer() -> str | None:
    """Derive the Clerk issuer URL from CLERK_ISSUER or NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY."""
    explicit_issuer = (os.getenv("CLERK_ISSUER") or "").strip().rstrip("/")
    if explicit_issuer:
        return explicit_issuer

    publishable_key = (os.getenv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY") or "").strip()
    parts = publishable_key.split("_", 2)
    if len(parts) != 3:
        return None

    encoded = parts[2]
    encoded += "=" * (-len(encoded) % 4)
    try:
        decoded = base64.b64decode(encoded).decode("utf-8").rstrip("$").strip()
    except Exception:
        return None

    if not decoded:
        return None
    return decoded if decoded.startswith("https://") else f"https://{decoded}"


def _get_allowed_parties() -> set[str]:
    """Return allowed browser origins for Clerk `azp` validation when present."""
    parties = set(DEFAULT_ALLOWED_PARTIES)
    frontend_url = (os.getenv("FRONTEND_URL") or "").strip().rstrip("/")
    if frontend_url:
        parties.add(frontend_url)

    extra_parties = os.getenv("CLERK_AUTHORIZED_PARTIES") or ""
    for item in extra_parties.split(","):
        cleaned = item.strip().rstrip("/")
        if cleaned:
            parties.add(cleaned)
    return parties


def _get_clerk_secret_key() -> str:
    secret_key = (os.getenv("CLERK_SECRET_KEY") or "").strip()
    if not secret_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Clerk authentication is not configured on the backend.",
        )
    return secret_key


def _to_httpx_request(request: Request) -> httpx.Request:
    """Adapt a Starlette/FastAPI Request to an httpx.Request for Clerk's authenticate_request."""
    return httpx.Request(
        method=request.method,
        url=str(request.url),
        headers=dict(request.headers),
    )


def require_clerk_user(request: Request) -> AuthenticatedUser:
    """Verify Clerk session JWT cryptographically via Clerk Backend API / JWKS."""
    secret_key = _get_clerk_secret_key()

    auth_header = request.headers.get("authorization")
    if auth_header is not None and not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header format.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    options = AuthenticateRequestOptions(
        secret_key=secret_key,
        accepts_token=["session_token"],
        clock_skew_in_ms=5000,
    )

    try:
        request_state = authenticate_request(_to_httpx_request(request), options)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unable to verify authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    if not request_state.is_signed_in or not request_state.payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = request_state.payload
    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token missing verified user subject.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    expected_issuer = _derive_expected_issuer()
    token_issuer = (payload.get("iss") or "").rstrip("/")
    if expected_issuer and token_issuer and token_issuer != expected_issuer:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token issuer mismatch.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Validate azp when minted for a browser origin without rejecting server-issued session tokens.
    azp = payload.get("azp")
    if azp is not None:
        normalized_azp = str(azp).rstrip("/")
        if normalized_azp not in _get_allowed_parties():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication token authorized party is not permitted.",
                headers={"WWW-Authenticate": "Bearer"},
            )

    session_id = payload.get("sid")
    raw_auth_time = payload.get("auth_time")
    auth_time: int | None = None
    if isinstance(raw_auth_time, (int, float)) and not isinstance(raw_auth_time, bool):
        if raw_auth_time > 1_500_000_000:
            auth_time = int(raw_auth_time)

    raw_amr = payload.get("amr")
    login_method: str | None = None
    if isinstance(raw_amr, list):
        cleaned_methods = [str(m).strip() for m in raw_amr if isinstance(m, str) and m.strip()]
        if cleaned_methods:
            login_method = ", ".join(cleaned_methods)[:100]

    jwt_profile = extract_profile_from_jwt_claims(payload)

    return AuthenticatedUser(
        clerk_id=subject.strip(),
        session_id=session_id.strip() if isinstance(session_id, str) and session_id.strip() else None,
        auth_time=auth_time,
        login_method=login_method,
        name=jwt_profile.name,
        email=jwt_profile.email,
    )


def get_admin_clerk_user_ids() -> set[str]:
    """Read authorized administrator Clerk user IDs from backend environment only."""
    raw = os.getenv("ADMIN_CLERK_USER_IDS") or ""
    return {item.strip() for item in raw.split(",") if item.strip()}


def require_admin(
    user: AuthenticatedUser = Depends(require_clerk_user),
) -> AuthenticatedUser:
    """Ensure the verified Clerk user is in the server-side ADMIN_CLERK_USER_IDS allowlist."""
    admin_ids = get_admin_clerk_user_ids()
    if not admin_ids or user.clerk_id not in admin_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator privileges required.",
        )
    return user
