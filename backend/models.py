from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    Float,
    String,
    Text,
    DateTime,
    ForeignKey,
    Index,
    UniqueConstraint,
    JSON,
    func
)

try:
    from .database import Base
except ImportError:
    from database import Base


def _utc_now_naive() -> datetime:
    """Return timezone-naive UTC datetime matching existing SQLite/PostgreSQL columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    clerk_id = Column(String(255), unique=True, nullable=False)
    name = Column(String(150))
    email = Column(String(255))
    created_at = Column(DateTime, server_default=func.now())


class Destination(Base):
    __tablename__ = "destinations"

    id = Column(Integer, primary_key=True)

    name = Column(String(150), nullable=False)
    slug = Column(String(150), unique=True, nullable=False)

    district = Column(String(100))
    category = Column(String(100))
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    image = Column(String(500))
    card_description = Column(Text, nullable=True)
    description = Column(Text)
    introduction = Column(Text)

    highlights = Column(JSON, default=list)

    experiences = Column(Text)
    best_time = Column(String(150))
    duration = Column(String(100))

    getting_there = Column(Text)
    stay = Column(Text)

    itinerary = Column(JSON, default=list)

    tips = Column(Text)

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now()
    )


class SavedDestination(Base):
    __tablename__ = "saved_destinations"

    __table_args__ = (
        UniqueConstraint("user_id", "destination_id"),
    )

    id = Column(Integer, primary_key=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    destination_id = Column(
        Integer,
        ForeignKey("destinations.id", ondelete="CASCADE"),
        nullable=False
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )


class Itinerary(Base):
    __tablename__ = "itineraries"

    id = Column(Integer, primary_key=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    destination = Column(String(150), nullable=False)
    days = Column(Integer, nullable=False)
    budget = Column(String(100))
    travel_plan = Column(Text, nullable=False)

    created_at = Column(
        DateTime,
        server_default=func.now()
    )


class Conversation(Base):
    __tablename__ = "conversations"

    __table_args__ = (
        Index("ix_conversations_user_updated", "user_id", "updated_at"),
    )

    id = Column(Integer, primary_key=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    title = Column(String(120), nullable=False)

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now()
    )


class ChatHistory(Base):
    __tablename__ = "chat_history"

    __table_args__ = (
        Index("ix_chat_history_conversation_id", "conversation_id", "id"),
        Index("ix_chat_history_user_id", "user_id"),
    )

    id = Column(Integer, primary_key=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    conversation_id = Column(
        Integer,
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=True,
    )

    message = Column(Text, nullable=False)
    response = Column(Text, nullable=False)
    destination_refs = Column(JSON, nullable=True)

    created_at = Column(
        DateTime,
        server_default=func.now()
    )


class UserLoginHistory(Base):
    """Non-sensitive user authentication session history linked to Clerk sessions."""

    __tablename__ = "user_login_history"

    __table_args__ = (
        Index("ix_user_login_history_user_id", "user_id"),
        Index("ix_user_login_history_login_at", "login_at"),
        Index("ix_user_login_history_user_login_at", "user_id", "login_at"),
    )

    id = Column(Integer, primary_key=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )

    clerk_session_id = Column(String(255), unique=True, nullable=False)

    login_at = Column(
        DateTime,
        nullable=False,
        default=_utc_now_naive,
        server_default=func.now(),
    )

    logout_at = Column(DateTime, nullable=True)

    login_method = Column(String(100), nullable=True)
    device_type = Column(String(50), nullable=True)
    browser = Column(String(100), nullable=True)
    operating_system = Column(String(100), nullable=True)

    last_active_at = Column(
        DateTime,
        nullable=False,
        default=_utc_now_naive,
        onupdate=_utc_now_naive,
        server_default=func.now(),
    )
