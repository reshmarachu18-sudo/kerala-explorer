"""Google Gemini AI provider implementation using the official google-genai SDK."""

from __future__ import annotations

import os
import threading

import httpx2
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

try:
    from .base import (
        AIProviderConfigError,
        AIProviderMessage,
        AIProviderRateLimitError,
        AIProviderResult,
        AIProviderTimeoutError,
        AIProviderUpstreamError,
    )
except ImportError:
    from services.ai_providers.base import (
        AIProviderConfigError,
        AIProviderMessage,
        AIProviderRateLimitError,
        AIProviderResult,
        AIProviderTimeoutError,
        AIProviderUpstreamError,
    )

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"


class GeminiAIProvider:
    """Thread-safe Gemini adapter reusing SDK clients per API key and timeout."""

    def __init__(self, api_key: str | None = None, model: str | None = None) -> None:
        resolved_key = (api_key if api_key is not None else (os.getenv("GEMINI_API_KEY") or "")).strip()
        if not resolved_key:
            raise AIProviderConfigError(
                "AI travel assistant is not configured. Missing Gemini API credentials."
            )

        if model is not None:
            resolved_model = model.strip()
        else:
            env_model = os.getenv("GEMINI_MODEL")
            resolved_model = DEFAULT_GEMINI_MODEL if env_model is None else env_model.strip()

        if not resolved_model:
            raise AIProviderConfigError(
                "AI travel assistant is not configured. No Gemini model is specified."
            )

        self._api_key = resolved_key
        self._model = resolved_model
        self._clients: dict[int, genai.Client] = {}
        self._lock = threading.Lock()

    @property
    def provider_name(self) -> str:
        return "gemini"

    @property
    def model_name(self) -> str:
        return self._model

    def _get_client(self, timeout_seconds: int) -> genai.Client:
        timeout_ms = max(1, int(timeout_seconds)) * 1000
        with self._lock:
            client = self._clients.get(timeout_ms)
            if client is None:
                client = genai.Client(
                    api_key=self._api_key,
                    http_options=types.HttpOptions(timeout=timeout_ms),
                )
                self._clients[timeout_ms] = client
            return client

    def _map_api_error(self, exc: genai_errors.APIError) -> Exception:
        code = getattr(exc, "code", None)
        status_text = str(getattr(exc, "status", "") or "").upper()
        msg_lower = str(exc).lower()

        if code == 429 or "RESOURCE_EXHAUSTED" in status_text or "quota" in msg_lower or "rate" in msg_lower:
            return AIProviderRateLimitError(
                "The AI service is temporarily busy or quota-limited. Please try again shortly."
            )
        if code in (401, 403) or "api_key" in msg_lower or "api key" in msg_lower or "permission" in msg_lower:
            return AIProviderUpstreamError(
                "AI provider authentication failed. Please check server credentials."
            )
        if code == 404 or "NOT_FOUND" in status_text:
            return AIProviderConfigError(
                "The configured AI model is unavailable. Please verify server AI model settings."
            )
        if code in (408, 504) or "DEADLINE_EXCEEDED" in status_text:
            return AIProviderTimeoutError(
                "The AI service took too long to respond. Please try again."
            )
        return AIProviderUpstreamError(
            "Unable to generate an AI response right now. Please try again."
        )

    def _call_model(
        self,
        *,
        contents: list[types.Content],
        config: types.GenerateContentConfig,
        timeout_seconds: int,
    ) -> AIProviderResult:
        client = self._get_client(timeout_seconds)
        try:
            response = client.models.generate_content(
                model=self._model,
                contents=contents,
                config=config,
            )
        except genai_errors.APIError as exc:
            raise self._map_api_error(exc) from exc
        except (TimeoutError, httpx2.TimeoutException) as exc:
            raise AIProviderTimeoutError(
                "The AI service timed out while generating a response. Please try again."
            ) from exc
        except (httpx2.HTTPError, OSError) as exc:
            raise AIProviderUpstreamError(
                "Unable to reach the external AI service right now. Please try again."
            ) from exc
        except Exception as exc:
            raise AIProviderUpstreamError(
                "Unexpected error while generating an AI response."
            ) from exc

        reply_text = (getattr(response, "text", None) or "").strip()
        if not reply_text:
            raise AIProviderUpstreamError(
                "The AI service returned an empty response. Please try again."
            )

        return AIProviderResult(
            text=reply_text,
            provider=self.provider_name,
            model=self._model,
        )

    def generate_reply(
        self,
        *,
        system_instruction: str,
        history: list[AIProviderMessage],
        user_message: str,
        max_output_tokens: int,
        timeout_seconds: int,
    ) -> AIProviderResult:
        contents: list[types.Content] = []
        for turn in history:
            role = "model" if turn.role == "assistant" else "user"
            contents.append(
                types.Content(
                    role=role,
                    parts=[types.Part.from_text(text=turn.content)],
                )
            )
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=user_message)],
            )
        )

        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            max_output_tokens=max(64, int(max_output_tokens)),
            temperature=0.7,
        )
        return self._call_model(
            contents=contents,
            config=config,
            timeout_seconds=timeout_seconds,
        )

    def generate_structured_json(
        self,
        *,
        system_instruction: str,
        user_prompt: str,
        response_schema: type | dict[str, object],
        max_output_tokens: int,
        timeout_seconds: int,
        temperature: float = 0.4,
    ) -> AIProviderResult:
        """Generate schema-constrained JSON output for admin content drafting workflows."""
        contents = [
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=user_prompt)],
            )
        ]
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            max_output_tokens=max(64, int(max_output_tokens)),
            temperature=temperature,
            response_mime_type="application/json",
            response_schema=response_schema,
        )
        return self._call_model(
            contents=contents,
            config=config,
            timeout_seconds=timeout_seconds,
        )
