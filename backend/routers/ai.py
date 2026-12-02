"""Authenticated AI travel assistant API endpoints."""

from __future__ import annotations

import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

try:
    from ..auth import AuthenticatedUser, require_clerk_user
    from ..database import get_db
    from ..models import ChatHistory, Conversation, User
    from ..schemas import (
        AIChatMessageOut,
        AIChatRequest,
        AIChatResponseOut,
        AIConversationDeleteOut,
        AIConversationDetailOut,
        AIConversationListOut,
        AIConversationSummaryOut,
    )
    from ..services.ai_service import (
        acquire_user_ai_slot,
        execute_travel_chat,
        get_or_create_local_user,
    )
    from ..services.rag_service import resolve_stored_destination_refs
except ImportError:
    from auth import AuthenticatedUser, require_clerk_user
    from database import get_db
    from models import ChatHistory, Conversation, User
    from schemas import (
        AIChatMessageOut,
        AIChatRequest,
        AIChatResponseOut,
        AIConversationDeleteOut,
        AIConversationDetailOut,
        AIConversationListOut,
        AIConversationSummaryOut,
    )
    from services.ai_service import (
        acquire_user_ai_slot,
        execute_travel_chat,
        get_or_create_local_user,
    )
    from services.rag_service import resolve_stored_destination_refs

router = APIRouter(
    prefix="/api/ai",
    tags=["AI Travel Assistant"],
)


def _preview_text(text: str | None) -> str | None:
    if not text:
        return None
    collapsed = " ".join(text.split())
    if len(collapsed) <= 96:
        return collapsed
    return f"{collapsed[:93]}..."


def _to_conversation_summary(
    db: Session,
    conv: Conversation,
    *,
    message_count: int | None = None,
    last_message: str | None = None,
) -> AIConversationSummaryOut:
    count = message_count
    preview = _preview_text(last_message)
    if count is None:
        count = (
            db.query(func.count(ChatHistory.id))
            .filter(ChatHistory.conversation_id == conv.id)
            .scalar()
            or 0
        )
    if preview is None and count > 0:
        latest = (
            db.query(ChatHistory.message)
            .filter(ChatHistory.conversation_id == conv.id)
            .order_by(ChatHistory.id.desc())
            .first()
        )
        preview = _preview_text(latest[0] if latest else None)

    return AIConversationSummaryOut(
        id=conv.id,
        title=conv.title,
        createdAt=conv.created_at,
        updatedAt=conv.updated_at,
        messageCount=int(count),
        lastMessagePreview=preview,
    )


@router.post("/chat", response_model=AIChatResponseOut)
def chat_with_assistant(
    payload: AIChatRequest,
    db: Session = Depends(get_db),
    user: AuthenticatedUser = Depends(require_clerk_user),
) -> AIChatResponseOut:
    """Process an authenticated Kerala travel chat prompt and persist the turn."""
    with acquire_user_ai_slot(user.clerk_id):
        result = execute_travel_chat(
            db,
            clerk_id=user.clerk_id,
            message=payload.message,
            conversation_id=payload.conversationId,
        )

    return AIChatResponseOut(
        conversation=_to_conversation_summary(
            db,
            result.conversation,
            message_count=result.message_count,
            last_message=result.turn.message,
        ),
        turn=AIChatMessageOut(
            id=result.turn.id,
            conversationId=result.turn.conversation_id,
            message=result.turn.message,
            response=result.turn.response,
            destinations=result.destinations,
            createdAt=result.turn.created_at,
        ),
        provider=result.provider,
        model=result.model,
    )


@router.get("/conversations", response_model=AIConversationListOut)
def list_conversations(
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
    user: AuthenticatedUser = Depends(require_clerk_user),
) -> AIConversationListOut:
    """List only the authenticated user's conversations ordered by most recently updated."""
    local_user = db.query(User).filter(User.clerk_id == user.clerk_id).first()
    if local_user is None:
        return AIConversationListOut(
            items=[],
            total=0,
            page=1,
            pageSize=pageSize,
            totalPages=1,
        )

    base_q = db.query(Conversation).filter(Conversation.user_id == local_user.id)
    total = base_q.count()
    total_pages = max(1, math.ceil(total / pageSize)) if total > 0 else 1
    current_page = min(page, total_pages)
    offset = (current_page - 1) * pageSize

    rows = (
        base_q.order_by(Conversation.updated_at.desc(), Conversation.id.desc())
        .offset(offset)
        .limit(pageSize)
        .all()
    )

    conv_ids = [row.id for row in rows]
    counts_map: dict[int, int] = {}
    previews_map: dict[int, str | None] = {}
    if conv_ids:
        agg_rows = (
            db.query(
                ChatHistory.conversation_id,
                func.count(ChatHistory.id),
                func.max(ChatHistory.id),
            )
            .filter(ChatHistory.conversation_id.in_(conv_ids))
            .group_by(ChatHistory.conversation_id)
            .all()
        )
        max_ids: list[int] = []
        for cid, cnt, max_id in agg_rows:
            if cid is not None:
                counts_map[int(cid)] = int(cnt)
                if max_id is not None:
                    max_ids.append(int(max_id))
        if max_ids:
            last_rows = (
                db.query(ChatHistory.conversation_id, ChatHistory.message)
                .filter(ChatHistory.id.in_(max_ids))
                .all()
            )
            for cid, msg in last_rows:
                if cid is not None:
                    previews_map[int(cid)] = _preview_text(msg)

    items = [
        AIConversationSummaryOut(
            id=row.id,
            title=row.title,
            createdAt=row.created_at,
            updatedAt=row.updated_at,
            messageCount=counts_map.get(row.id, 0),
            lastMessagePreview=previews_map.get(row.id),
        )
        for row in rows
    ]

    return AIConversationListOut(
        items=items,
        total=total,
        page=current_page,
        pageSize=pageSize,
        totalPages=total_pages,
    )


@router.get("/conversations/{conversation_id}", response_model=AIConversationDetailOut)
def get_conversation_detail(
    conversation_id: int,
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
    user: AuthenticatedUser = Depends(require_clerk_user),
) -> AIConversationDetailOut:
    """Retrieve bounded chronological turns for a conversation owned by the caller."""
    local_user = get_or_create_local_user(db, user.clerk_id)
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

    total_messages = (
        db.query(func.count(ChatHistory.id))
        .filter(
            ChatHistory.conversation_id == conv.id,
            ChatHistory.user_id == local_user.id,
        )
        .scalar()
        or 0
    )

    recent_desc = (
        db.query(ChatHistory)
        .filter(
            ChatHistory.conversation_id == conv.id,
            ChatHistory.user_id == local_user.id,
        )
        .order_by(ChatHistory.id.desc())
        .limit(limit)
        .all()
    )
    recent_desc.reverse()

    last_msg = recent_desc[-1].message if recent_desc else None
    hydrated_messages = [
        AIChatMessageOut(
            id=m.id,
            conversationId=m.conversation_id,
            message=m.message,
            response=m.response,
            destinations=resolve_stored_destination_refs(db, m.destination_refs),
            createdAt=m.created_at,
        )
        for m in recent_desc
    ]
    return AIConversationDetailOut(
        conversation=_to_conversation_summary(
            db,
            conv,
            message_count=int(total_messages),
            last_message=last_msg,
        ),
        messages=hydrated_messages,
        totalMessages=int(total_messages),
        hasMore=int(total_messages) > len(recent_desc),
    )


@router.delete("/conversations/{conversation_id}", response_model=AIConversationDeleteOut)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    user: AuthenticatedUser = Depends(require_clerk_user),
) -> AIConversationDeleteOut:
    """Delete an entire conversation and its messages owned by the authenticated user."""
    local_user = db.query(User).filter(User.clerk_id == user.clerk_id).first()
    if local_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )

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

    try:
        db.query(ChatHistory).filter(
            ChatHistory.conversation_id == conv.id,
            ChatHistory.user_id == local_user.id,
        ).delete(synchronize_session=False)
        db.delete(conv)
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete conversation.",
        ) from exc

    return AIConversationDeleteOut(status="deleted", id=conversation_id)
