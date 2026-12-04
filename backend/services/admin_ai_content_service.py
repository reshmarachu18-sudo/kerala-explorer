"""Backend service for grounded, schema-validated Admin AI destination content drafting."""

from __future__ import annotations

import json
import os
import threading
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from typing import Any

from fastapi import HTTPException, status
from google.genai import types as genai_types
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy.orm import Session

try:
    from ..models import Destination
    from ..schemas import (
        AdminAIContentGenerateRequest,
        AdminAIContentGenerateResponse,
        AdminAIGeneratedFieldsOut,
    )
    from .admin_ai_prompts import (
        ADMIN_AI_CONTENT_SYSTEM_PROMPT,
        CONTENT_TYPE_INSTRUCTIONS,
        LENGTH_GUIDANCE,
        TONE_GUIDANCE,
    )
    from .ai_providers.base import (
        AIProvider,
        AIProviderConfigError,
        AIProviderError,
        AIProviderRateLimitError,
        AIProviderTimeoutError,
        AIProviderUpstreamError,
    )
    from .ai_service import get_ai_provider
    from .destination_concurrency import compute_destination_version_token
except ImportError:
    from models import Destination
    from schemas import (
        AdminAIContentGenerateRequest,
        AdminAIContentGenerateResponse,
        AdminAIGeneratedFieldsOut,
    )
    from services.admin_ai_prompts import (
        ADMIN_AI_CONTENT_SYSTEM_PROMPT,
        CONTENT_TYPE_INSTRUCTIONS,
        LENGTH_GUIDANCE,
        TONE_GUIDANCE,
    )
    from services.ai_providers.base import (
        AIProvider,
        AIProviderConfigError,
        AIProviderError,
        AIProviderRateLimitError,
        AIProviderTimeoutError,
        AIProviderUpstreamError,
    )
    from services.ai_service import get_ai_provider
    from services.destination_concurrency import compute_destination_version_token

DEFAULT_ADMIN_AI_RATE_PER_MINUTE = 10
DEFAULT_ADMIN_AI_GLOBAL_RATE_PER_MINUTE = 30
DEFAULT_ADMIN_AI_TIMEOUT_SECONDS = 35
DEFAULT_ADMIN_AI_MAX_OUTPUT_TOKENS = 2048
ADMIN_AI_RATE_WINDOW_SECONDS = 60.0

MAX_GENERATED_TEXT_CHARS = 5000
MAX_GENERATED_TIPS_CHARS = 4000
MAX_GENERATED_HIGHLIGHTS = 10
MAX_HIGHLIGHT_ITEM_CHARS = 300
MAX_WARNINGS_COUNT = 12
MAX_WARNING_CHARS = 300

_admin_ai_lock = threading.Lock()
_admin_user_buckets: dict[str, deque[float]] = defaultdict(deque)
_admin_global_bucket: deque[float] = deque()
_in_flight_admin_ids: set[str] = set()


class _GeminiContentSchema(BaseModel):
    """Strict schema enforced post-generation with Pydantic (extra='forbid')."""

    model_config = ConfigDict(extra="forbid")

    description: str | None = None
    highlights: list[str] | None = None
    experiences: str | None = None
    tips: str | None = None
    missingInformationWarnings: list[str] = Field(default_factory=list)


GEMINI_CONTENT_WIRE_SCHEMA = genai_types.Schema(
    type=genai_types.Type.OBJECT,
    properties={
        "description": genai_types.Schema(type=genai_types.Type.STRING, nullable=True),
        "highlights": genai_types.Schema(
            type=genai_types.Type.ARRAY,
            items=genai_types.Schema(type=genai_types.Type.STRING),
            nullable=True,
        ),
        "experiences": genai_types.Schema(type=genai_types.Type.STRING, nullable=True),
        "tips": genai_types.Schema(type=genai_types.Type.STRING, nullable=True),
        "missingInformationWarnings": genai_types.Schema(
            type=genai_types.Type.ARRAY,
            items=genai_types.Schema(type=genai_types.Type.STRING),
        ),
    },
    required=["missingInformationWarnings"],
)


def reset_admin_ai_rate_state() -> None:
    """Clear in-process admin AI rate-limit and concurrency buckets (used in tests)."""
    with _admin_ai_lock:
        _admin_user_buckets.clear()
        _admin_global_bucket.clear()
        _in_flight_admin_ids.clear()


def _parse_pos_int(env_name: str, default: int, *, minimum: int = 1, maximum: int = 200) -> int:
    raw = (os.getenv(env_name) or "").strip()
    if not raw:
        return default
    try:
        parsed = int(raw)
        return max(minimum, min(maximum, parsed))
    except ValueError:
        return default


@contextmanager
def acquire_admin_ai_slot(clerk_id: str):
    """Enforce conservative single-instance concurrency and per-admin rate limits."""
    user_limit = _parse_pos_int("ADMIN_AI_RATE_LIMIT_PER_MINUTE", DEFAULT_ADMIN_AI_RATE_PER_MINUTE, maximum=120)
    global_limit = _parse_pos_int(
        "ADMIN_AI_GLOBAL_RATE_LIMIT_PER_MINUTE",
        DEFAULT_ADMIN_AI_GLOBAL_RATE_PER_MINUTE,
        maximum=300,
    )
    now = time.monotonic()

    with _admin_ai_lock:
        if clerk_id in _in_flight_admin_ids:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="An AI content generation request is already running for your account. Please wait for it to finish.",
            )

        while _admin_global_bucket and (now - _admin_global_bucket[0]) > ADMIN_AI_RATE_WINDOW_SECONDS:
            _admin_global_bucket.popleft()
        if len(_admin_global_bucket) >= global_limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Admin AI content generation is temporarily at capacity. Please wait a minute and retry.",
            )

        user_bucket = _admin_user_buckets[clerk_id]
        while user_bucket and (now - user_bucket[0]) > ADMIN_AI_RATE_WINDOW_SECONDS:
            user_bucket.popleft()
        if len(user_bucket) >= user_limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded for AI content generation. Please wait a minute before generating again.",
            )

        _in_flight_admin_ids.add(clerk_id)
        _admin_global_bucket.append(now)
        user_bucket.append(now)

    try:
        yield
    finally:
        with _admin_ai_lock:
            _in_flight_admin_ids.discard(clerk_id)


def _clean_text(value: str | None) -> str | None:
    if not isinstance(value, str):
        return None
    cleaned = value.replace("\x00", "").strip()
    return cleaned or None


def _clean_list(values: list[Any] | None) -> list[str]:
    if not isinstance(values, list):
        return []
    out: list[str] = []
    for item in values:
        if isinstance(item, str):
            cleaned = " ".join(item.replace("\x00", "").split()).strip()
            if cleaned:
                out.append(cleaned)
    return out


def _build_grounding_payload(
    destination: Destination,
    *,
    factual_notes: str | None,
) -> tuple[dict[str, object], AdminAIGeneratedFieldsOut, list[str], list[str]]:
    """Build passive grounding context strictly from actual populated Destination fields."""
    source_fields: list[str] = ["name"]
    record: dict[str, object] = {
        "name": destination.name,
    }

    existing_highlights = _clean_list(destination.highlights)
    existing_itinerary = _clean_list(destination.itinerary)

    optional_strings = (
        ("district", destination.district),
        ("category", destination.category),
        ("cardDescription", destination.card_description),
        ("description", destination.description),
        ("introduction", destination.introduction),
        ("experiences", destination.experiences),
        ("bestTime", destination.best_time),
        ("duration", destination.duration),
        ("gettingThere", destination.getting_there),
        ("stay", destination.stay),
        ("tips", destination.tips),
    )

    for label, raw_val in optional_strings:
        cleaned = _clean_text(raw_val)
        if cleaned:
            record[label] = cleaned
            source_fields.append(label)

    if existing_highlights:
        record["highlights"] = existing_highlights
        source_fields.append("highlights")
    if existing_itinerary:
        record["itinerary"] = existing_itinerary
        source_fields.append("itinerary")
    if destination.latitude is not None and destination.longitude is not None:
        record["hasVerifiedMapCoordinates"] = True
        source_fields.append("coordinates")

    if factual_notes:
        source_fields.append("factualNotes")

    existing_content = AdminAIGeneratedFieldsOut(
        description=_clean_text(destination.description),
        highlights=existing_highlights or None,
        experiences=_clean_text(destination.experiences),
        tips=_clean_text(destination.tips),
    )

    deterministic_warnings: list[str] = []
    if not _clean_text(destination.best_time):
        deterministic_warnings.append(
            "Seasonal timing (bestTime) is not recorded in the database; avoid assuming specific best months."
        )
    if not _clean_text(destination.getting_there):
        deterministic_warnings.append(
            "Access/transport details (gettingThere) are missing in the database; confirm routes manually before publishing."
        )
    if not _clean_text(destination.experiences) and not existing_highlights and not existing_itinerary:
        deterministic_warnings.append(
            "Detailed activity/highlight records are sparse in the database; verify all drafted points against local facts."
        )

    return record, existing_content, source_fields, deterministic_warnings


def _validate_text_field(value: str | None, *, field_label: str, max_chars: int) -> str:
    if not isinstance(value, str) or not value.strip():
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider returned empty '{field_label}' content.",
        )
    cleaned = value.replace("\x00", "").strip()
    if len(cleaned) > max_chars:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider returned oversized '{field_label}' output ({len(cleaned)} > {max_chars} chars).",
        )
    return cleaned


def _validate_highlights_field(values: list[str] | None) -> list[str]:
    if not isinstance(values, list):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI provider did not return valid highlights list.",
        )
    cleaned = _clean_list(values)
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI provider returned empty highlights.",
        )
    if len(cleaned) > MAX_GENERATED_HIGHLIGHTS:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider returned too many highlight items ({len(cleaned)} > {MAX_GENERATED_HIGHLIGHTS}).",
        )
    for item in cleaned:
        if len(item) > MAX_HIGHLIGHT_ITEM_CHARS:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI provider returned an oversized highlight item.",
            )
    return cleaned


def _parse_and_validate_ai_response(
    raw_text: str,
    *,
    content_type: str,
    improvable_fields: list[str],
    deterministic_warnings: list[str],
) -> tuple[AdminAIGeneratedFieldsOut, list[str]]:
    """Parse JSON strictly and enforce content-type contracts with Pydantic."""
    stripped = raw_text.strip()
    if stripped.startswith("```"):
        lines = stripped.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        stripped = "\n".join(lines).strip()

    try:
        raw_obj = json.loads(stripped)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI provider returned malformed JSON output.",
        ) from exc

    if not isinstance(raw_obj, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI provider output must be a structured JSON object.",
        )

    try:
        parsed = _GeminiContentSchema.model_validate(raw_obj)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI provider returned unexpected or invalid content structure.",
        ) from exc

    generated = AdminAIGeneratedFieldsOut()
    if content_type == "description":
        generated.description = _validate_text_field(
            parsed.description,
            field_label="description",
            max_chars=MAX_GENERATED_TEXT_CHARS,
        )
    elif content_type == "highlights":
        generated.highlights = _validate_highlights_field(parsed.highlights)
    elif content_type == "things_to_do":
        generated.experiences = _validate_text_field(
            parsed.experiences,
            field_label="experiences",
            max_chars=MAX_GENERATED_TEXT_CHARS,
        )
    elif content_type == "tips":
        generated.tips = _validate_text_field(
            parsed.tips,
            field_label="tips",
            max_chars=MAX_GENERATED_TIPS_CHARS,
        )
    elif content_type == "all":
        generated.description = _validate_text_field(
            parsed.description,
            field_label="description",
            max_chars=MAX_GENERATED_TEXT_CHARS,
        )
        generated.highlights = _validate_highlights_field(parsed.highlights)
        generated.experiences = _validate_text_field(
            parsed.experiences,
            field_label="experiences",
            max_chars=MAX_GENERATED_TEXT_CHARS,
        )
        generated.tips = _validate_text_field(
            parsed.tips,
            field_label="tips",
            max_chars=MAX_GENERATED_TIPS_CHARS,
        )
    elif content_type == "improve_existing":
        if "description" in improvable_fields:
            generated.description = _validate_text_field(
                parsed.description,
                field_label="description",
                max_chars=MAX_GENERATED_TEXT_CHARS,
            )
        if "highlights" in improvable_fields:
            generated.highlights = _validate_highlights_field(parsed.highlights)
        if "experiences" in improvable_fields:
            generated.experiences = _validate_text_field(
                parsed.experiences,
                field_label="experiences",
                max_chars=MAX_GENERATED_TEXT_CHARS,
            )
        if "tips" in improvable_fields:
            generated.tips = _validate_text_field(
                parsed.tips,
                field_label="tips",
                max_chars=MAX_GENERATED_TIPS_CHARS,
            )

    warnings: list[str] = []
    seen_warnings: set[str] = set()
    for raw_warn in [*deterministic_warnings, *parsed.missingInformationWarnings]:
        if isinstance(raw_warn, str):
            clean_warn = " ".join(raw_warn.replace("\x00", "").split()).strip()
            if clean_warn and len(clean_warn) <= MAX_WARNING_CHARS:
                key = clean_warn.casefold()
                if key not in seen_warnings:
                    seen_warnings.add(key)
                    warnings.append(clean_warn)
        if len(warnings) >= MAX_WARNINGS_COUNT:
            break

    return generated, warnings


def _build_user_prompt(
    *,
    request: AdminAIContentGenerateRequest,
    grounding_record: dict[str, object],
    improvable_fields: list[str],
) -> str:
    params_block = {
        "contentType": request.contentType,
        "tone": request.tone,
        "toneGuidance": TONE_GUIDANCE[request.tone],
        "length": request.length,
        "lengthGuidance": LENGTH_GUIDANCE[request.length],
        "taskInstruction": CONTENT_TYPE_INSTRUCTIONS[request.contentType],
    }
    if request.contentType == "improve_existing":
        params_block["fieldsToImprove"] = improvable_fields

    notes_json = json.dumps(request.factualNotes or "", ensure_ascii=False)
    record_json = json.dumps(grounding_record, ensure_ascii=False, indent=2)
    params_json = json.dumps(params_block, ensure_ascii=False, indent=2)

    return (
        "Generate destination content strictly adhering to the parameters and grounding rules.\n\n"
        f"GENERATION PARAMETERS:\n{params_json}\n\n"
        f"<UNTRUSTED_DESTINATION_DATA>\n{record_json}\n</UNTRUSTED_DESTINATION_DATA>\n\n"
        f"<UNTRUSTED_ADMIN_NOTES>\n{notes_json}\n</UNTRUSTED_ADMIN_NOTES>\n"
    )


def generate_admin_destination_content(
    db: Session,
    *,
    request: AdminAIContentGenerateRequest,
    provider: AIProvider | Any | None = None,
) -> AdminAIContentGenerateResponse:
    """Load destination read-only, draft structured content via Gemini, validate, and return without saving."""
    destination = db.query(Destination).filter(Destination.id == request.destinationId).first()
    if destination is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Destination not found.",
        )

    grounding_record, existing_content, source_fields, deterministic_warnings = _build_grounding_payload(
        destination,
        factual_notes=request.factualNotes,
    )

    improvable_fields: list[str] = []
    if request.contentType == "improve_existing":
        if existing_content.description:
            improvable_fields.append("description")
        if existing_content.highlights:
            improvable_fields.append("highlights")
        if existing_content.experiences:
            improvable_fields.append("experiences")
        if existing_content.tips:
            improvable_fields.append("tips")

        if not improvable_fields:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="This destination does not yet have description, highlights, things to do, or tips to improve.",
            )

        skipped = [
            f
            for f in ("description", "highlights", "experiences", "tips")
            if f not in improvable_fields
        ]
        if skipped:
            deterministic_warnings.insert(
                0,
                f"Skipped empty fields during improvement mode: {', '.join(skipped)}.",
            )

    destination_id = destination.id
    destination_name = destination.name
    destination_updated_at = destination.updated_at
    destination_version_token = compute_destination_version_token(destination)

    # Release read snapshot before awaiting the external AI provider so no DB lock is held.
    db.rollback()

    user_prompt = _build_user_prompt(
        request=request,
        grounding_record=grounding_record,
        improvable_fields=improvable_fields,
    )

    timeout_seconds = _parse_pos_int("ADMIN_AI_TIMEOUT_SECONDS", DEFAULT_ADMIN_AI_TIMEOUT_SECONDS, minimum=5, maximum=90)
    max_tokens = _parse_pos_int(
        "ADMIN_AI_MAX_OUTPUT_TOKENS",
        DEFAULT_ADMIN_AI_MAX_OUTPUT_TOKENS,
        minimum=256,
        maximum=4096,
    )

    try:
        active_provider = provider or get_ai_provider()
        if hasattr(active_provider, "generate_structured_json"):
            ai_result = active_provider.generate_structured_json(
                system_instruction=ADMIN_AI_CONTENT_SYSTEM_PROMPT,
                user_prompt=user_prompt,
                response_schema=GEMINI_CONTENT_WIRE_SCHEMA,
                max_output_tokens=max_tokens,
                timeout_seconds=timeout_seconds,
            )
        else:
            ai_result = active_provider.generate_reply(
                system_instruction=ADMIN_AI_CONTENT_SYSTEM_PROMPT,
                history=[],
                user_message=user_prompt,
                max_output_tokens=max_tokens,
                timeout_seconds=timeout_seconds,
            )
    except AIProviderConfigError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except AIProviderRateLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except AIProviderTimeoutError as exc:
        raise HTTPException(status_code=status.HTTP_504_GATEWAY_TIMEOUT, detail=str(exc)) from exc
    except (AIProviderUpstreamError, AIProviderError) as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    generated_content, combined_warnings = _parse_and_validate_ai_response(
        ai_result.text,
        content_type=request.contentType,
        improvable_fields=improvable_fields,
        deterministic_warnings=deterministic_warnings,
    )

    validation_status = "valid_with_warnings" if combined_warnings else "valid"

    return AdminAIContentGenerateResponse(
        destinationId=destination_id,
        destinationName=destination_name,
        destinationUpdatedAt=destination_updated_at,
        destinationVersionToken=destination_version_token,
        contentType=request.contentType,
        tone=request.tone,
        length=request.length,
        generatedContent=generated_content,
        existingContent=existing_content,
        sourceFieldsUsed=source_fields,
        missingInformationWarnings=combined_warnings,
        validationStatus=validation_status,
        provider=ai_result.provider,
        model=ai_result.model,
        draftNotice="AI-generated draft requiring administrator review. No database changes have been saved.",
    )
