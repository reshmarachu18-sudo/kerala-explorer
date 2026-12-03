"""Administrator user management, login history, and user engagement analytics endpoints."""

from __future__ import annotations

from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response, status
from sqlalchemy.orm import Session

try:
    from ..auth import AuthenticatedUser, require_admin
    from ..database import get_db
    from ..schemas import (
        AdminLoginHistoryOut,
        AdminUserAnalyticsOut,
        AdminUserDetailOut,
        AdminUserListOut,
        AdminUserLoginHistoryListOut,
        AdminUserStatsOut,
    )
    from ..services.user_management_service import (
        get_admin_user_detail,
        get_admin_user_stats,
        get_user_analytics,
        get_user_login_history,
        list_all_login_history,
        list_admin_users,
    )
except ImportError:
    from auth import AuthenticatedUser, require_admin
    from database import get_db
    from schemas import (
        AdminLoginHistoryOut,
        AdminUserAnalyticsOut,
        AdminUserDetailOut,
        AdminUserListOut,
        AdminUserLoginHistoryListOut,
        AdminUserStatsOut,
    )
    from services.user_management_service import (
        get_admin_user_detail,
        get_admin_user_stats,
        get_user_analytics,
        get_user_login_history,
        list_all_login_history,
        list_admin_users,
    )


def _apply_no_store_headers(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


router = APIRouter(
    prefix="/api/admin",
    tags=["Admin Users & Analytics"],
    dependencies=[Depends(require_admin), Depends(_apply_no_store_headers)],
)


@router.get("/users/stats", response_model=AdminUserStatsOut)
def get_users_stats(
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminUserStatsOut:
    """Return aggregate user registration and session summary KPIs."""
    return get_admin_user_stats(db)


@router.get("/users", response_model=AdminUserListOut)
def get_users(
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=20, ge=1, le=100),
    sortBy: Literal[
        "created_at",
        "name",
        "email",
        "last_login_at",
        "last_active_at",
        "total_sessions",
        "total_conversations",
        "total_chat_messages",
    ] = Query(default="created_at"),
    sortOrder: Literal["asc", "desc"] = Query(default="desc"),
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminUserListOut:
    """Return paginated users with aggregated session, conversation, and message counts."""
    return list_admin_users(
        db,
        search=search,
        page=page,
        page_size=pageSize,
        sort_by=sortBy,
        sort_order=sortOrder,
    )


@router.get("/users/{user_id}", response_model=AdminUserDetailOut)
def get_user_detail(
    user_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminUserDetailOut:
    """Return one user's profile and aggregate engagement metrics without conversation text."""
    detail = get_admin_user_detail(db, user_id=user_id)
    if detail is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )
    return detail


@router.get("/users/{user_id}/login-history", response_model=AdminUserLoginHistoryListOut)
def get_single_user_login_history(
    user_id: int = Path(..., ge=1),
    startDate: date | None = Query(default=None),
    endDate: date | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminUserLoginHistoryListOut:
    """Return paginated newest-first login history for one user without Clerk session IDs."""
    history = get_user_login_history(
        db,
        user_id=user_id,
        start_date=startDate,
        end_date=endDate,
        page=page,
        page_size=pageSize,
    )
    if history is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )
    return history


@router.get("/login-history", response_model=AdminLoginHistoryOut)
def get_all_login_history(
    userId: int | None = Query(default=None, ge=1),
    search: str | None = Query(default=None, max_length=120),
    deviceType: str | None = Query(default=None, max_length=50),
    browser: str | None = Query(default=None, max_length=100),
    operatingSystem: str | None = Query(default=None, max_length=100),
    startDate: date | None = Query(default=None),
    endDate: date | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=20, ge=1, le=100),
    sortBy: Literal["login_at", "last_active_at", "logout_at", "user_name"] = Query(
        default="login_at"
    ),
    sortOrder: Literal["asc", "desc"] = Query(default="desc"),
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminLoginHistoryOut:
    """Return filtered, paginated login history across all users."""
    return list_all_login_history(
        db,
        user_id=userId,
        search=search,
        device_type=deviceType,
        browser=browser,
        operating_system=operatingSystem,
        start_date=startDate,
        end_date=endDate,
        page=page,
        page_size=pageSize,
        sort_by=sortBy,
        sort_order=sortOrder,
    )


@router.get("/analytics/users", response_model=AdminUserAnalyticsOut)
def get_users_analytics(
    startDate: date | None = Query(default=None),
    endDate: date | None = Query(default=None),
    db: Session = Depends(get_db),
    _admin: AuthenticatedUser = Depends(require_admin),
) -> AdminUserAnalyticsOut:
    """Return chart-ready user trends, device/browser/OS breakdowns, and engagement metrics."""
    return get_user_analytics(
        db,
        start_date=startDate,
        end_date=endDate,
    )
