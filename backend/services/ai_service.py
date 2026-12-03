"""Conversation orchestration, rate limiting, and persistence for Kerala Explorer AI."""

from __future__ import annotations

import os
import threading
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from dataclasses import dataclass

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

try:
    from ..models import ChatHistory, Conversation, User
    from ..schemas import AIDestinationMapRefOut
    from .ai_prompts import KERALA_TRAVEL_ASSISTANT_SYSTEM_PROMPT
    from .ai_providers.base import (
        AIProvider,
        AIProviderConfigError,
        AIProviderMessage,
        AIProviderRateLimitError,
        AIProviderResult,
        AIProviderTimeoutError,
        AIProviderUpstreamError,
    )
    from .ai_providers.gemini_provider import GeminiAIProvider
    from .clerk_profile_service import (
        resolve_initial_user_profile,
        sync_local_user_profile,
    )
    from .rag_service import (
        extract_verified_destinations_from_reply,
        format_rag_context_block,
        retrieve_relevant_destinations,
    )
except ImportError:
    from models import ChatHistory, Conversation, User
    from schemas import AIDestinationMapRefOut
    from services.ai_prompts import KERALA_TRAVEL_ASSISTANT_SYSTEM_PROMPT
    from services.ai_providers.base import (
        AIProvider,
        AIProviderConfigError,
        AIProviderMessage,
        AIProviderRateLimitError,
        AIProviderResult,
        AIProviderTimeoutError,
        AIProviderUpstreamError,
    )
    from services.ai_providers.gemini_provider import GeminiAIProvider
    from services.clerk_profile_service import (
        resolve_initial_user_profile,
        sync_local_user_profile,
    )
    from services.rag_service import (
        extract_verified_destinations_from_reply,
        format_rag_context_block,
        retrieve_relevant_destinations,
    )

DEFAULT_MAX_OUTPUT_TOKENS = 2048
DEFAULT_REQUEST_TIMEOUT_SECONDS = 45
DEFAULT_MAX_CONTEXT_TURNS = 10
DEFAULT_MAX_CONTEXT_CHARS = 16_000
DEFAULT_MAX_MESSAGE_CHARS = 2000
DEFAULT_USER_RATE_PER_MINUTE = 12
DEFAULT_GLOBAL_RATE_PER_MINUTE = 60
RATE_WINDOW_SECONDS = 60.0

_rate_lock = threading.Lock()
_user_request_buckets: dict[str, deque[float]] = defaultdict(deque)
_global_request_bucket: deque[float] = deque()
_in_flight_users: set[str] = set()
_provider_lock = threading.Lock()
_cached_provider: AIProvider | None = None
_cached_provider_signature: tuple[str, str, str] | None = None


def _parse_positive_int(env_name: str, default: int) -> int:
    raw = (os.getenv(env_name) or "").strip()
    if not raw:
        return default
    try:
        val = int(raw)
        return val if val > 0 else default
    except ValueError:
        return default


def get_ai_max_output_tokens() -> int:
    return min(8192, _parse_positive_int("AI_MAX_OUTPUT_TOKENS", DEFAULT_MAX_OUTPUT_TOKENS))


def get_ai_timeout_seconds() -> int:
    return min(120, _parse_positive_int("AI_REQUEST_TIMEOUT_SECONDS", DEFAULT_REQUEST_TIMEOUT_SECONDS))


def get_ai_max_context_turns() -> int:
    return min(25, _parse_positive_int("AI_MAX_CONTEXT_TURNS", DEFAULT_MAX_CONTEXT_TURNS))


def get_ai_max_context_chars() -> int:
    return _parse_positive_int("AI_MAX_CONTEXT_CHARS", DEFAULT_MAX_CONTEXT_CHARS)


def get_ai_provider() -> AIProvider:
    """Resolve and cache the configured AI provider adapter."""
    provider_name = (os.getenv("AI_PROVIDER") or "gemini").strip().lower()
    if not provider_name:
        raise AIProviderConfigError("AI provider is not configured.")

    if provider_name == "gemini":
        key = (os.getenv("GEMINI_API_KEY") or "").strip()
        model_env = os.getenv("GEMINI_MODEL")
        sig = ("gemini", key, "" if model_env is None else model_env)
        with _provider_lock:
            global _cached_provider, _cached_provider_signature
            if _cached_provider is None or _cached_provider_signature != sig:
                _cached_provider = GeminiAIProvider()
                _cached_provider_signature = sig
            return _cached_provider

    raise AIProviderConfigError(
        "Configured AI provider is not supported on this server."
    )


def reset_ai_runtime_state() -> None:
    """Clear cached AI provider and single-process rate-limit state (used in tests)."""
    with _provider_lock:
        global _cached_provider, _cached_provider_signature
        _cached_provider = None
        _cached_provider_signature = None
    with _rate_lock:
        _user_request_buckets.clear()
        _global_request_bucket.clear()
        _in_flight_users.clear()


@contextmanager
def acquire_user_ai_slot(clerk_id: str):
    """Enforce single-process per-user concurrency and per-user/global rate limits."""
    user_limit = _parse_positive_int("AI_USER_RATE_LIMIT_PER_MINUTE", DEFAULT_USER_RATE_PER_MINUTE)
    global_limit = _parse_positive_int("AI_GLOBAL_RATE_LIMIT_PER_MINUTE", DEFAULT_GLOBAL_RATE_PER_MINUTE)
    now = time.monotonic()

    with _rate_lock:
        if clerk_id in _in_flight_users:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="An AI request is already in progress for your account. Please wait for it to finish.",
            )

        while _global_request_bucket and (now - _global_request_bucket[0]) > RATE_WINDOW_SECONDS:
            _global_request_bucket.popleft()
        if len(_global_request_bucket) >= global_limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="The AI assistant is experiencing high demand. Please wait a moment and try again.",
            )

        user_bucket = _user_request_buckets[clerk_id]
        while user_bucket and (now - user_bucket[0]) > RATE_WINDOW_SECONDS:
            user_bucket.popleft()
        if len(user_bucket) >= user_limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="You have reached the per-minute message limit. Please wait a minute before sending more messages.",
            )

        _in_flight_users.add(clerk_id)
        _global_request_bucket.append(now)
        user_bucket.append(now)

    try:
        yield
    finally:
        with _rate_lock:
            _in_flight_users.discard(clerk_id)


def get_or_create_local_user(
    db: Session,
    clerk_id: str,
    *,
    verified_name: str | None = None,
    verified_email: str | None = None,
    allow_profile_refresh: bool = True,
    force_profile_refresh: bool = False,
    raise_on_db_error: bool = False,
) -> User:
    """Look up or safely create the local User row and sync verified Clerk profile fields."""
    existing = db.query(User).filter(User.clerk_id == clerk_id).first()
    if existing is not None:
        sync_local_user_profile(
            db,
            existing,
            verified_name=verified_name,
            verified_email=verified_email,
            allow_api_lookup=allow_profile_refresh,
            force_refresh=force_profile_refresh,
            raise_on_db_error=raise_on_db_error,
        )
        return existing

    initial_profile = resolve_initial_user_profile(
        clerk_id,
        verified_name=verified_name,
        verified_email=verified_email,
        allow_api_lookup=allow_profile_refresh,
    )
    new_user = User(
        clerk_id=clerk_id,
        name=initial_profile.name,
        email=initial_profile.email,
    )
    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return new_user
    except IntegrityError:
        db.rollback()
        winner = db.query(User).filter(User.clerk_id == clerk_id).first()
        if winner is not None:
            sync_local_user_profile(
                db,
                winner,
                verified_name=verified_name,
                verified_email=verified_email,
                allow_api_lookup=allow_profile_refresh,
                force_refresh=False,
            )
            return winner
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to resolve local user profile.",
        )
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to access user profile.",
        ) from exc


def derive_conversation_title(first_message: str) -> str:
    """Generate a concise conversation title from the user's opening prompt without calling an AI model."""
    cleaned = " ".join(first_message.split()).strip(" .,:;!?\"'")
    if not cleaned:
        return "Kerala Travel Plan"
    max_len = 80
    if len(cleaned) <= max_len:
        return cleaned
    truncated = cleaned[: max_len - 3].rsplit(" ", 1)[0].strip()
    if not truncated:
        truncated = cleaned[: max_len - 3]
    return f"{truncated}..."


def _load_bounded_context(
    db: Session,
    *,
    conversation_id: int,
    user_id: int,
) -> list[AIProviderMessage]:
    """Fetch bounded recent turns in chronological order respecting turn and character budgets."""
    max_turns = get_ai_max_context_turns()
    max_chars = get_ai_max_context_chars()

    recent_desc = (
        db.query(ChatHistory)
        .filter(
            ChatHistory.conversation_id == conversation_id,
            ChatHistory.user_id == user_id,
        )
        .order_by(ChatHistory.id.desc())
        .limit(max_turns)
        .all()
    )

    # Walk newest-to-oldest to enforce total character cap, then reverse to chronological order.
    selected: list[ChatHistory] = []
    running_chars = 0
    for row in recent_desc:
        turn_chars = len(row.message or "") + len(row.response or "")
        if selected and (running_chars + turn_chars) > max_chars:
            break
        selected.append(row)
        running_chars += turn_chars

    selected.reverse()
    messages: list[AIProviderMessage] = []
    for row in selected:
        messages.append(AIProviderMessage(role="user", content=row.message))
        messages.append(AIProviderMessage(role="assistant", content=row.response))
    return messages


@dataclass(frozen=True)
class ChatExecutionOutput:
    """Persisted result of a verified AI chat turn."""

    conversation: Conversation
    turn: ChatHistory
    provider: str
    model: str
    message_count: int
    destinations: list[AIDestinationMapRefOut]


def execute_travel_chat(
    db: Session,
    *,
    clerk_id: str,
    message: str,
    conversation_id: int | None,
    provider: AIProvider | None = None,
) -> ChatExecutionOutput:
    """Orchestrate auth ownership check, SQL RAG grounding, external AI call, and persistence."""
    local_user = get_or_create_local_user(db, clerk_id)

    history: list[AIProviderMessage] = []
    if conversation_id is not None:
        conv = (
            db.query(Conversation)
            .filter(
                Conversation.id == conversation_id,
                Conversation.user_id == local_user.id,
            )
            .first()
        )
        if conv is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found.",
            )
        history = _load_bounded_context(
            db,
            conversation_id=conv.id,
            user_id=local_user.id,
        )

    retrieved_destinations = retrieve_relevant_destinations(
        db,
        user_message=message,
        history=history,
    )
    rag_context_block = format_rag_context_block(retrieved_destinations)
    grounded_prompt = (
        f"{rag_context_block}\n\n"
        f"User Travel Question:\n{message}"
    )

    # Close read snapshot before awaiting the external AI request so SQLite holds zero write locks.
    db.rollback()

    try:
        active_provider = provider or get_ai_provider()
        ai_result: AIProviderResult = active_provider.generate_reply(
            system_instruction=KERALA_TRAVEL_ASSISTANT_SYSTEM_PROMPT,
            history=history,
            user_message=grounded_prompt,
            max_output_tokens=get_ai_max_output_tokens(),
            timeout_seconds=get_ai_timeout_seconds(),
        )
    except AIProviderConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except AIProviderRateLimitError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(exc),
        ) from exc
    except AIProviderTimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=str(exc),
        ) from exc
    except AIProviderUpstreamError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    reply_text = ai_result.text.strip()
    if not reply_text:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI assistant returned an empty response.",
        )

    try:
        verified_map_refs = extract_verified_destinations_from_reply(
            reply_text,
            retrieved_destinations,
            db,
        )
        stored_refs_payload = [
            {"id": ref.id, "order": ref.order} for ref in verified_map_refs
        ]

        if conversation_id is not None:
            target_conv = (
                db.query(Conversation)
                .filter(
                    Conversation.id == conversation_id,
                    Conversation.user_id == local_user.id,
                )
                .first()
            )
            if target_conv is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Conversation no longer exists.",
                )
        else:
            target_conv = Conversation(
                user_id=local_user.id,
                title=derive_conversation_title(message),
            )
            db.add(target_conv)
            db.flush()

        turn = ChatHistory(
            user_id=local_user.id,
            conversation_id=target_conv.id,
            message=message,
            response=reply_text,
            destination_refs=stored_refs_payload or None,
        )
        db.add(turn)
        target_conv.updated_at = func.now()
        db.commit()
        db.refresh(target_conv)
        db.refresh(turn)

        msg_count = (
            db.query(func.count(ChatHistory.id))
            .filter(ChatHistory.conversation_id == target_conv.id)
            .scalar()
            or 0
        )
    except HTTPException:
        db.rollback()
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save conversation message.",
        ) from exc

    return ChatExecutionOutput(
        conversation=target_conv,
        turn=turn,
        provider=ai_result.provider,
        model=ai_result.model,
        message_count=int(msg_count),
        destinations=verified_map_refs,
    )
