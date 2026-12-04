"""Pydantic request and response schemas for Kerala Explorer FastAPI endpoints."""

from __future__ import annotations

import math
import re
from datetime import datetime, timezone
from typing import Annotated, Any, Literal
from urllib.parse import urlparse

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator, model_validator

try:
    from .services.destination_concurrency import compute_destination_version_token
except ImportError:
    from services.destination_concurrency import compute_destination_version_token


def _ensure_utc_datetime(value: Any) -> Any:
    """Normalize naive UTC datetimes to explicit UTC ISO-8601 output."""
    if value is None or not isinstance(value, datetime):
        return value
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


UTCDatetime = Annotated[datetime, BeforeValidator(_ensure_utc_datetime)]

SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
SAFE_LOCAL_IMAGE_PATTERN = re.compile(r"^/[A-Za-z0-9._/-]+$")
VALID_IMAGE_EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg")


def generate_slug_from_name(name: str) -> str:
    """Convert a destination name into a lowercase URL-friendly slug."""
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug[:150].strip("-")


def _clean_optional_str(value: Any, max_len: int | None = None, field_name: str = "field") -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError(f"{field_name} must be a string.")
    cleaned = value.strip()
    if not cleaned:
        return None
    if max_len is not None and len(cleaned) > max_len:
        raise ValueError(f"{field_name} must be at most {max_len} characters.")
    return cleaned


def _clean_string_list(value: Any, field_name: str) -> list[str]:
    if value is None:
        return []
    if not isinstance(value, list):
        raise ValueError(f"{field_name} must be a JSON array of strings.")
    result: list[str] = []
    for item in value:
        if not isinstance(item, str):
            raise ValueError(f"All items in {field_name} must be strings.")
        cleaned = item.strip()
        if cleaned:
            result.append(cleaned)
    return result


def _validate_image_reference(value: Any) -> str | None:
    cleaned = _clean_optional_str(value, max_len=500, field_name="image")
    if cleaned is None:
        return None

    lower = cleaned.lower()
    if lower.startswith("javascript:") or lower.startswith("data:") or "<" in cleaned or ">" in cleaned:
        raise ValueError("Invalid image reference.")

    if cleaned.startswith("/"):
        if ".." in cleaned or "//" in cleaned or not SAFE_LOCAL_IMAGE_PATTERN.match(cleaned):
            raise ValueError("Local image path contains invalid characters.")
        if cleaned.startswith("/media/") and not re.fullmatch(
            r"^/media/destinations/[0-9a-f]{32}\.webp$", cleaned
        ):
            raise ValueError("Managed media image reference must match /media/destinations/<id>.webp.")
        if not lower.endswith(VALID_IMAGE_EXTENSIONS):
            raise ValueError("Local image path must end with .jpg, .jpeg, .png, .webp, .avif, or .svg.")
        return cleaned

    parsed = urlparse(cleaned)
    if parsed.scheme in ("http", "https") and parsed.netloc:
        return cleaned

    raise ValueError("Image must be a local public path starting with '/' or a valid http(s) URL.")


class DestinationOut(BaseModel):
    """Frontend-compatible representation of a Destination record."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    name: str
    slug: str
    district: str | None = None
    category: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    image: str | None = None
    cardDescription: str | None = Field(default=None, validation_alias="card_description")
    description: str | None = None
    introduction: str | None = None
    highlights: list[str] = Field(default_factory=list)
    experiences: str | None = None
    bestTime: str | None = Field(default=None, validation_alias="best_time")
    duration: str | None = None
    gettingThere: str | None = Field(default=None, validation_alias="getting_there")
    stay: str | None = None
    itinerary: list[str] = Field(default_factory=list)
    tips: str | None = None
    createdAt: datetime | None = Field(default=None, validation_alias="created_at")
    updatedAt: datetime | None = Field(default=None, validation_alias="updated_at")
    versionToken: str | None = None

    @field_validator("highlights", "itinerary", mode="before")
    @classmethod
    def normalize_json_list(cls, value: Any) -> list[str]:
        if value is None:
            return []
        if isinstance(value, list):
            return [str(item) for item in value]
        return []

    @model_validator(mode="after")
    def populate_version_token(self) -> "DestinationOut":
        if not self.versionToken:
            self.versionToken = compute_destination_version_token(self)
        return self


class CategoryCountOut(BaseModel):
    """Category name with its total destination count."""

    category: str
    count: int


class CategoryListOut(BaseModel):
    """Response payload for destination categories endpoint."""

    categories: list[CategoryCountOut]
    total: int


class AdminMeOut(BaseModel):
    """Verified administrator identity payload."""

    clerkId: str
    isAdmin: bool


class AdminStatsOut(BaseModel):
    """Live SQLite database statistics for the admin dashboard."""

    totalDestinations: int
    totalCategories: int
    categoryCounts: list[CategoryCountOut]
    recentDestinations: list[DestinationOut]


class AdminDestinationListOut(BaseModel):
    """Paginated destination listing response for the admin table."""

    items: list[DestinationOut]
    total: int
    page: int
    pageSize: int
    totalPages: int


class AdminDeleteOut(BaseModel):
    """Deletion confirmation payload."""

    status: str
    id: int
    slug: str


class AdminImageUploadOut(BaseModel):
    """Metadata returned after successful image upload and WebP optimisation."""

    imageRef: str
    filename: str
    format: str
    width: int
    height: int
    sizeBytes: int


class UnusedManagedImageOut(BaseModel):
    """Descriptor for a managed WebP file currently unreferenced by any destination."""

    filename: str
    imageRef: str
    sizeBytes: int
    modifiedAt: datetime


class UnusedImagesReportOut(BaseModel):
    """Dry-run lifecycle report of unused managed destination images."""

    dryRun: bool = True
    totalManagedFiles: int
    referencedManagedFiles: int
    unusedCount: int
    totalUnusedBytes: int
    unusedFiles: list[UnusedManagedImageOut]


class _DestinationWriteBase(BaseModel):
    """Shared validation for creating and updating destinations."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    name: str
    slug: str | None = None
    district: str | None = None
    category: str
    latitude: float | None = None
    longitude: float | None = None
    image: str | None = None
    cardDescription: str | None = None
    description: str | None = None
    introduction: str | None = None
    highlights: list[str] = Field(default_factory=list)
    experiences: str | None = None
    bestTime: str | None = None
    duration: str | None = None
    gettingThere: str | None = None
    stay: str | None = None
    itinerary: list[str] = Field(default_factory=list)
    tips: str | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: Any) -> str:
        if not isinstance(value, str):
            raise ValueError("Destination name must be a string.")
        cleaned = " ".join(value.split())
        if not cleaned:
            raise ValueError("Destination name is required.")
        if len(cleaned) > 150:
            raise ValueError("Destination name must be at most 150 characters.")
        return cleaned

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: Any) -> str:
        if not isinstance(value, str):
            raise ValueError("Category must be a string.")
        cleaned = " ".join(value.split())
        if not cleaned:
            raise ValueError("Category is required.")
        if len(cleaned) > 100:
            raise ValueError("Category must be at most 100 characters.")
        return cleaned

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value: Any) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Slug must be a string.")
        cleaned = value.strip().lower()
        if not cleaned:
            return None
        if len(cleaned) > 150:
            raise ValueError("Slug must be at most 150 characters.")
        if not SLUG_PATTERN.match(cleaned):
            raise ValueError("Slug must contain only lowercase letters, numbers, and single hyphens.")
        return cleaned

    @field_validator("district")
    @classmethod
    def validate_district(cls, value: Any) -> str | None:
        return _clean_optional_str(value, max_len=100, field_name="district")

    @field_validator("image")
    @classmethod
    def validate_image(cls, value: Any) -> str | None:
        return _validate_image_reference(value)

    @field_validator("bestTime")
    @classmethod
    def validate_best_time(cls, value: Any) -> str | None:
        return _clean_optional_str(value, max_len=150, field_name="bestTime")

    @field_validator("duration")
    @classmethod
    def validate_duration(cls, value: Any) -> str | None:
        return _clean_optional_str(value, max_len=100, field_name="duration")

    @field_validator(
        "cardDescription",
        "description",
        "introduction",
        "experiences",
        "gettingThere",
        "stay",
        "tips",
    )
    @classmethod
    def validate_text_fields(cls, value: Any) -> str | None:
        return _clean_optional_str(value, max_len=None, field_name="text field")

    @field_validator("highlights", mode="before")
    @classmethod
    def validate_highlights(cls, value: Any) -> list[str]:
        return _clean_string_list(value, "highlights")

    @field_validator("itinerary", mode="before")
    @classmethod
    def validate_itinerary(cls, value: Any) -> list[str]:
        return _clean_string_list(value, "itinerary")

    @field_validator("latitude")
    @classmethod
    def validate_latitude(cls, value: float | None) -> float | None:
        if value is None:
            return None
        if isinstance(value, bool) or not math.isfinite(value):
            raise ValueError("Latitude must be a valid finite number.")
        if value < -90.0 or value > 90.0:
            raise ValueError("Latitude must be between -90 and 90.")
        return round(float(value), 6)

    @field_validator("longitude")
    @classmethod
    def validate_longitude(cls, value: float | None) -> float | None:
        if value is None:
            return None
        if isinstance(value, bool) or not math.isfinite(value):
            raise ValueError("Longitude must be a valid finite number.")
        if value < -180.0 or value > 180.0:
            raise ValueError("Longitude must be between -180 and 180.")
        return round(float(value), 6)

    @model_validator(mode="after")
    def validate_coordinate_pair(self) -> "_DestinationWriteBase":
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError(
                "Both latitude and longitude must be provided together, or leave both empty."
            )
        return self


class DestinationCreateInput(_DestinationWriteBase):
    """Schema for creating a new destination (auto-generates slug from name when omitted)."""

    @model_validator(mode="after")
    def ensure_slug(self) -> "DestinationCreateInput":
        if not self.slug:
            generated = generate_slug_from_name(self.name)
            if not generated or not SLUG_PATTERN.match(generated):
                raise ValueError("Unable to generate a valid URL slug from the destination name.")
            self.slug = generated
        return self


class DestinationUpdateInput(_DestinationWriteBase):
    """Schema for updating an existing destination with optional optimistic concurrency token."""

    expectedVersion: str | None = Field(default=None, min_length=16, max_length=128)


MAX_AI_MESSAGE_CHARS = 2000


class AIChatRequest(BaseModel):
    """Validated user prompt request for the Kerala Explorer AI travel assistant."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    message: str
    conversationId: int | None = Field(default=None, ge=1)

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: Any) -> str:
        if not isinstance(value, str):
            raise ValueError("Message must be a text string.")
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Please enter a travel question before sending.")
        if len(cleaned) > MAX_AI_MESSAGE_CHARS:
            raise ValueError(
                f"Message exceeds the maximum length of {MAX_AI_MESSAGE_CHARS} characters."
            )
        return cleaned


class AIDestinationMapRefOut(BaseModel):
    """Database-verified destination marker metadata attached to an AI response."""

    id: int
    name: str
    slug: str
    category: str | None = None
    district: str | None = None
    image: str | None = None
    duration: str | None = None
    latitude: float
    longitude: float
    order: int


class AIChatMessageOut(BaseModel):
    """Single user prompt + AI assistant response turn."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    conversationId: int = Field(validation_alias="conversation_id")
    message: str
    response: str
    destinations: list[AIDestinationMapRefOut] = Field(default_factory=list)
    createdAt: datetime | None = Field(default=None, validation_alias="created_at")


class AIConversationSummaryOut(BaseModel):
    """Summary metadata for a user conversation."""

    id: int
    title: str
    createdAt: datetime | None = None
    updatedAt: datetime | None = None
    messageCount: int = 0
    lastMessagePreview: str | None = None


class AIChatResponseOut(BaseModel):
    """Response returned by POST /api/ai/chat."""

    conversation: AIConversationSummaryOut
    turn: AIChatMessageOut
    provider: str
    model: str


class AIConversationListOut(BaseModel):
    """Paginated list of the authenticated user's conversations."""

    items: list[AIConversationSummaryOut]
    total: int
    page: int
    pageSize: int
    totalPages: int


class AIConversationDetailOut(BaseModel):
    """Conversation metadata with bounded chronological messages."""

    conversation: AIConversationSummaryOut
    messages: list[AIChatMessageOut]
    totalMessages: int
    hasMore: bool


class AIConversationDeleteOut(BaseModel):
    """Deletion confirmation payload for a conversation."""

    status: str
    id: int


class AuthSessionSyncOut(BaseModel):
    """Non-sensitive acknowledgement for authenticated Clerk session tracking."""

    tracked: bool
    created: bool
    updated: bool
    throttled: bool


class AuthSessionLogoutOut(BaseModel):
    """Acknowledgement for confirmed session logout tracking."""

    loggedOut: bool
    updated: bool


class ClerkWebhookOut(BaseModel):
    """Acknowledgement for verified Clerk session lifecycle webhook delivery."""

    received: bool
    processed: bool
    ignored: bool = False
    eventType: str | None = None


class AdminUserSummaryOut(BaseModel):
    """Summary row for an application user in the admin user management table."""

    id: int
    name: str | None = None
    email: str | None = None
    createdAt: UTCDatetime | None = None
    firstLoginAt: UTCDatetime | None = None
    lastLoginAt: UTCDatetime | None = None
    lastActiveAt: UTCDatetime | None = None
    totalSessions: int = 0
    totalConversations: int = 0
    totalChatMessages: int = 0
    latestDeviceType: str | None = None


class AdminUserListOut(BaseModel):
    """Paginated response for GET /api/admin/users."""

    items: list[AdminUserSummaryOut]
    total: int
    page: int
    pageSize: int
    totalPages: int
    sortBy: str
    sortOrder: str


class AdminUserStatsOut(BaseModel):
    """Aggregate KPI summary for GET /api/admin/users/stats."""

    totalUsers: int
    newUsersToday: int
    newUsersLast7Days: int
    newUsersLast30Days: int
    totalSessions: int
    sessionsToday: int
    recentlyActiveUsers: int
    recentlyActiveWindowMinutes: int
    usersWithLoginHistory: int
    usersWithoutLoginHistory: int
    reportingTimezone: str


class AdminUserDetailOut(BaseModel):
    """Detailed profile and engagement counts for a single application user."""

    id: int
    name: str | None = None
    email: str | None = None
    createdAt: UTCDatetime | None = None
    loginSessionCount: int = 0
    firstLoginAt: UTCDatetime | None = None
    lastLoginAt: UTCDatetime | None = None
    lastActiveAt: UTCDatetime | None = None
    conversationCount: int = 0
    chatMessageCount: int = 0
    savedDestinationCount: int = 0
    savedItineraryCount: int = 0
    latestDeviceType: str | None = None


class AdminLoginHistoryItemOut(BaseModel):
    """Sanitized login session entry for a single user (no session IDs or secrets)."""

    id: int
    loginAt: UTCDatetime
    logoutAt: UTCDatetime | None = None
    lastActiveAt: UTCDatetime
    loginMethod: str | None = None
    deviceType: str | None = None
    browser: str | None = None
    operatingSystem: str | None = None


class AdminUserLoginHistoryListOut(BaseModel):
    """Paginated login history response for GET /api/admin/users/{id}/login-history."""

    userId: int
    items: list[AdminLoginHistoryItemOut]
    total: int
    page: int
    pageSize: int
    totalPages: int


class AdminLoginHistoryEntryOut(BaseModel):
    """Sanitized global login record with associated user name and email."""

    id: int
    userId: int
    userName: str | None = None
    userEmail: str | None = None
    loginAt: UTCDatetime
    logoutAt: UTCDatetime | None = None
    lastActiveAt: UTCDatetime
    loginMethod: str | None = None
    deviceType: str | None = None
    browser: str | None = None
    operatingSystem: str | None = None


class AdminLoginHistoryOut(BaseModel):
    """Paginated response for GET /api/admin/login-history."""

    items: list[AdminLoginHistoryEntryOut]
    total: int
    page: int
    pageSize: int
    totalPages: int
    sortBy: str
    sortOrder: str


class TrendPointOut(BaseModel):
    """Time-series bucket with explicit period label and observed integer count."""

    period: str
    count: int


class DistributionItemOut(BaseModel):
    """Categorical breakdown item with count and percentage share."""

    label: str
    count: int
    percentage: float


class AdminUserEngagementSummaryOut(BaseModel):
    """Database-wide engagement ratios across local application users."""

    totalUsers: int
    usersWithSessions: int
    usersWithConversations: int
    totalSessions: int
    totalConversations: int
    totalChatMessages: int
    avgSessionsPerActiveUser: float
    avgMessagesPerConversation: float
    recentlyActiveUsers: int


class AdminUserAnalyticsOut(BaseModel):
    """Structured chart-ready analytics payload for GET /api/admin/analytics/users."""

    startDate: str
    endDate: str
    reportingTimezone: str
    recentlyActiveWindowMinutes: int
    dailyLoginTrends: list[TrendPointOut]
    dailyActiveUsersObserved: list[TrendPointOut]
    monthlyRegistrationTrends: list[TrendPointOut]
    deviceDistribution: list[DistributionItemOut]
    browserDistribution: list[DistributionItemOut]
    operatingSystemDistribution: list[DistributionItemOut]
    loginMethodDistribution: list[DistributionItemOut]
    totalConversations: int
    totalChatMessages: int
    engagementSummary: AdminUserEngagementSummaryOut
    notes: list[str]


AIContentType = Literal[
    "description",
    "highlights",
    "things_to_do",
    "tips",
    "improve_existing",
    "all",
]
AIContentTone = Literal["informative", "professional", "friendly", "travel_editorial"]
AIContentLength = Literal["short", "medium", "detailed"]

MAX_ADMIN_AI_NOTES_CHARS = 1200


class AdminAIContentGenerateRequest(BaseModel):
    """Strict validated request for POST /api/admin/ai/content/generate."""

    model_config = ConfigDict(extra="forbid")

    destinationId: int = Field(..., ge=1)
    contentType: AIContentType
    tone: AIContentTone = "informative"
    length: AIContentLength = "medium"
    factualNotes: str | None = Field(default=None, max_length=MAX_ADMIN_AI_NOTES_CHARS)

    @field_validator("factualNotes")
    @classmethod
    def clean_factual_notes(cls, value: Any) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("factualNotes must be a string.")
        cleaned = value.replace("\x00", "").strip()
        if not cleaned:
            return None
        if len(cleaned) > MAX_ADMIN_AI_NOTES_CHARS:
            raise ValueError(
                f"factualNotes must be at most {MAX_ADMIN_AI_NOTES_CHARS} characters."
            )
        return cleaned


class AdminAIGeneratedFieldsOut(BaseModel):
    """Supported editable destination content fields returned by Admin AI Studio."""

    model_config = ConfigDict(extra="forbid")

    description: str | None = None
    highlights: list[str] | None = None
    experiences: str | None = None
    tips: str | None = None


class AdminAIContentGenerateResponse(BaseModel):
    """Structured review-ready AI draft response without automatic DB persistence."""

    model_config = ConfigDict(extra="forbid")

    destinationId: int
    destinationName: str
    destinationUpdatedAt: UTCDatetime | None = None
    destinationVersionToken: str | None = None
    contentType: AIContentType
    tone: AIContentTone
    length: AIContentLength
    generatedContent: AdminAIGeneratedFieldsOut
    existingContent: AdminAIGeneratedFieldsOut
    sourceFieldsUsed: list[str]
    missingInformationWarnings: list[str]
    validationStatus: Literal["valid", "valid_with_warnings"]
    provider: str
    model: str
    draftNotice: str
