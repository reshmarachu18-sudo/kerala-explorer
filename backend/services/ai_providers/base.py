"""Abstract AI provider interface and shared error/message types."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal, Protocol


@dataclass(frozen=True)
class AIProviderMessage:
    """Single historical message turn passed to an AI provider."""

    role: Literal["user", "assistant"]
    content: str


@dataclass(frozen=True)
class AIProviderResult:
    """Normalised response returned by an AI provider adapter."""

    text: str
    provider: str
    model: str


class AIProviderError(Exception):
    """Base error raised when an AI provider call cannot complete."""


class AIProviderConfigError(AIProviderError):
    """Raised when AI provider credentials, provider selection, or model config are missing/invalid."""


class AIProviderRateLimitError(AIProviderError):
    """Raised when upstream AI quota or rate limits are exceeded."""


class AIProviderTimeoutError(AIProviderError):
    """Raised when the upstream AI request exceeds the configured timeout."""


class AIProviderUpstreamError(AIProviderError):
    """Raised for network, authentication, unavailable model, or malformed response errors."""


class AIProvider(Protocol):
    """Common interface enabling Gemini, OpenAI, Anthropic, or local model backends."""

    @property
    def provider_name(self) -> str: ...

    @property
    def model_name(self) -> str: ...

    def generate_reply(
        self,
        *,
        system_instruction: str,
        history: list[AIProviderMessage],
        user_message: str,
        max_output_tokens: int,
        timeout_seconds: int,
    ) -> AIProviderResult: ...
