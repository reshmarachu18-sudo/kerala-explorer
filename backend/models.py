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
