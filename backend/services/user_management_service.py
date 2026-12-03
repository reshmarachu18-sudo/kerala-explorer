"""Database-level user management, login history, and analytics queries for admins."""

from __future__ import annotations

import math
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException, status
from sqlalchemy import Select, case, distinct, func, literal, or_, union
from sqlalchemy.orm import Session

try:
    from ..models import ChatHistory, Conversation, Itinerary, SavedDestination, User, UserLoginHistory
    from ..routers.utils import escape_like
    from ..schemas import (
        AdminLoginHistoryEntryOut,
        AdminLoginHistoryItemOut,
        AdminLoginHistoryOut,
        AdminUserAnalyticsOut,
        AdminUserDetailOut,
        AdminUserEngagementSummaryOut,
        AdminUserListOut,
        AdminUserLoginHistoryListOut,
        AdminUserStatsOut,
        AdminUserSummaryOut,
        DistributionItemOut,
        TrendPointOut,
    )
except ImportError:
    from models import ChatHistory, Conversation, Itinerary, SavedDestination, User, UserLoginHistory
    from routers.utils import escape_like
    from schemas import (
        AdminLoginHistoryEntryOut,
        AdminLoginHistoryItemOut,
        AdminLoginHistoryOut,
        AdminUserAnalyticsOut,
        AdminUserDetailOut,
        AdminUserEngagementSummaryOut,
        AdminUserListOut,
        AdminUserLoginHistoryListOut,
        AdminUserStatsOut,
        AdminUserSummaryOut,
        DistributionItemOut,
        TrendPointOut,
    )

REPORTING_TIMEZONE_NAME = "Asia/Kolkata"
try:
    REPORTING_TZ = ZoneInfo(REPORTING_TIMEZONE_NAME)
except Exception:
    REPORTING_TZ = timezone(timedelta(hours=5, minutes=30))

RECENTLY_ACTIVE_WINDOW_MINUTES = 15
DEFAULT_ANALYTICS_DAYS = 30
MAX_ANALYTICS_RANGE_DAYS = 90
MAX_HISTORY_RANGE_DAYS = 365


def _utc_now_naive(now_utc: datetime | None = None) -> datetime:
    if now_utc is None:
        return datetime.now(timezone.utc).replace(tzinfo=None)
    if now_utc.tzinfo is not None:
        return now_utc.astimezone(timezone.utc).replace(tzinfo=None)
    return now_utc


def _ist_date_from_utc_naive(dt_utc: datetime) -> date:
    return dt_utc.replace(tzinfo=timezone.utc).astimezone(REPORTING_TZ).date()


def ist_date_range_to_utc_bounds(start_date: date, end_date: date) -> tuple[datetime, datetime]:
    """Convert inclusive Asia/Kolkata calendar dates to [utc_start, utc_end_exclusive) naive UTC."""
    start_ist = datetime.combine(start_date, time.min, tzinfo=REPORTING_TZ)
    end_exclusive_ist = datetime.combine(end_date + timedelta(days=1), time.min, tzinfo=REPORTING_TZ)
    utc_start = start_ist.astimezone(timezone.utc).replace(tzinfo=None)
    utc_end_exclusive = end_exclusive_ist.astimezone(timezone.utc).replace(tzinfo=None)
    return utc_start, utc_end_exclusive


def validate_date_range(
    start_date: date | None,
    end_date: date | None,
    *,
    max_days: int,
    default_days: int | None = None,
) -> tuple[date | None, date | None]:
    """Validate optional/default IST date ranges cleanly without silent overflow."""
    today_ist = _ist_date_from_utc_naive(_utc_now_naive())
    if start_date is None and end_date is None:
        if default_days is None:
            return None, None
        end_d = today_ist
        start_d = end_d - timedelta(days=default_days - 1)
        return start_d, end_d

    resolved_end = end_date or today_ist
    resolved_start = start_date or (
        resolved_end - timedelta(days=(default_days - 1) if default_days else max_days)
    )

    if resolved_start > resolved_end:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="startDate must not be after endDate.",
        )

    span_days = (resolved_end - resolved_start).days + 1
    if span_days > max_days:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Date range cannot exceed {max_days} days.",
        )

    return resolved_start, resolved_end


def _sql_ist_day_expr(db: Session, column):
    """Return a SQL expression yielding YYYY-MM-DD in Asia/Kolkata for SQLite or PostgreSQL."""
    dialect = db.get_bind().dialect.name
    if dialect == "postgresql":
        return func.to_char(func.timezone(REPORTING_TIMEZONE_NAME, func.timezone("UTC", column)), "YYYY-MM-DD")
    return func.date(column, "+330 minutes")


def _sql_ist_month_expr(db: Session, column):
    """Return a SQL expression yielding YYYY-MM in Asia/Kolkata for SQLite or PostgreSQL."""
    dialect = db.get_bind().dialect.name
    if dialect == "postgresql":
        return func.to_char(func.timezone(REPORTING_TIMEZONE_NAME, func.timezone("UTC", column)), "YYYY-MM")
    return func.strftime("%Y-%m", column, "+330 minutes")


def _apply_nullable_label_filter(query, column, raw_value: str | None):
    cleaned = (raw_value or "").strip()
    if not cleaned or cleaned.lower() == "all":
        return query
    if cleaned.lower() == "unknown":
        return query.filter(or_(column.is_(None), func.trim(column) == ""))
    return query.filter(func.lower(column) == cleaned.lower())


def list_admin_users(
    db: Session,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> AdminUserListOut:
    """List paginated users with aggregated session, conversation, and message metrics."""
    login_agg = (
        db.query(
            UserLoginHistory.user_id.label("user_id"),
            func.count(UserLoginHistory.id).label("total_sessions"),
            func.min(UserLoginHistory.login_at).label("first_login_at"),
            func.max(UserLoginHistory.login_at).label("last_login_at"),
            func.max(UserLoginHistory.last_active_at).label("last_active_at"),
        )
        .group_by(UserLoginHistory.user_id)
        .subquery("login_agg")
    )

    conv_agg = (
        db.query(
            Conversation.user_id.label("user_id"),
            func.count(Conversation.id).label("total_conversations"),
        )
        .group_by(Conversation.user_id)
        .subquery("conv_agg")
    )

    chat_agg = (
        db.query(
            ChatHistory.user_id.label("user_id"),
            func.count(ChatHistory.id).label("total_chat_messages"),
        )
        .group_by(ChatHistory.user_id)
        .subquery("chat_agg")
    )

    ranked_devices = (
        db.query(
            UserLoginHistory.user_id.label("user_id"),
            UserLoginHistory.device_type.label("device_type"),
            func.row_number()
            .over(
                partition_by=UserLoginHistory.user_id,
                order_by=(UserLoginHistory.login_at.desc(), UserLoginHistory.id.desc()),
            )
            .label("rn"),
        )
        .subquery("ranked_devices")
    )
    latest_device = (
        db.query(
            ranked_devices.c.user_id.label("user_id"),
            ranked_devices.c.device_type.label("latest_device_type"),
        )
        .filter(ranked_devices.c.rn == 1)
        .subquery("latest_device")
    )

    base_q = db.query(User)
    cleaned_search = (search or "").strip()
    if cleaned_search:
        pattern = f"%{escape_like(cleaned_search)}%"
        base_q = base_q.filter(
            or_(
                func.coalesce(User.name, "").ilike(pattern, escape="\\"),
                func.coalesce(User.email, "").ilike(pattern, escape="\\"),
            )
        )

    total = base_q.count()
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    current_page = min(page, total_pages)
    offset = (current_page - 1) * page_size

    total_sessions_col = func.coalesce(login_agg.c.total_sessions, 0)
    total_conversations_col = func.coalesce(conv_agg.c.total_conversations, 0)
    total_messages_col = func.coalesce(chat_agg.c.total_chat_messages, 0)

    sort_expressions = {
        "created_at": User.created_at,
        "name": func.lower(func.coalesce(User.name, "")),
        "email": func.lower(func.coalesce(User.email, "")),
        "last_login_at": login_agg.c.last_login_at,
        "last_active_at": login_agg.c.last_active_at,
        "total_sessions": total_sessions_col,
        "total_conversations": total_conversations_col,
        "total_chat_messages": total_messages_col,
    }
    sort_expr = sort_expressions[sort_by]
    order_clause = (
        sort_expr.asc().nullslast()
        if sort_order == "asc"
        else sort_expr.desc().nullslast()
    )

    rows_query = (
        db.query(
            User.id,
            User.name,
            User.email,
            User.created_at,
            login_agg.c.first_login_at,
            login_agg.c.last_login_at,
            login_agg.c.last_active_at,
            total_sessions_col.label("total_sessions"),
            total_conversations_col.label("total_conversations"),
            total_messages_col.label("total_chat_messages"),
            latest_device.c.latest_device_type,
        )
        .outerjoin(login_agg, User.id == login_agg.c.user_id)
        .outerjoin(conv_agg, User.id == conv_agg.c.user_id)
        .outerjoin(chat_agg, User.id == chat_agg.c.user_id)
        .outerjoin(latest_device, User.id == latest_device.c.user_id)
    )
    if cleaned_search:
        pattern = f"%{escape_like(cleaned_search)}%"
        rows_query = rows_query.filter(
            or_(
                func.coalesce(User.name, "").ilike(pattern, escape="\\"),
                func.coalesce(User.email, "").ilike(pattern, escape="\\"),
            )
        )

    rows = (
        rows_query.order_by(order_clause, User.id.asc())
        .offset(offset)
        .limit(page_size)
        .all()
    )

    items = [
        AdminUserSummaryOut(
            id=row.id,
            name=row.name,
            email=row.email,
            createdAt=row.created_at,
            firstLoginAt=row.first_login_at,
            lastLoginAt=row.last_login_at,
            lastActiveAt=row.last_active_at,
            totalSessions=int(row.total_sessions or 0),
            totalConversations=int(row.total_conversations or 0),
            totalChatMessages=int(row.total_chat_messages or 0),
            latestDeviceType=row.latest_device_type,
        )
        for row in rows
    ]

    return AdminUserListOut(
        items=items,
        total=total,
        page=current_page,
        pageSize=page_size,
        totalPages=total_pages,
        sortBy=sort_by,
        sortOrder=sort_order,
    )


def get_admin_user_stats(
    db: Session,
    *,
    now_utc: datetime | None = None,
) -> AdminUserStatsOut:
    """Compute user registration and session summary statistics with Asia/Kolkata day boundaries."""
    resolved_now = _utc_now_naive(now_utc)
    today_ist = _ist_date_from_utc_naive(resolved_now)
    today_start_utc, today_end_utc = ist_date_range_to_utc_bounds(today_ist, today_ist)
    last7_start_utc, _ = ist_date_range_to_utc_bounds(today_ist - timedelta(days=6), today_ist)
    last30_start_utc, _ = ist_date_range_to_utc_bounds(today_ist - timedelta(days=29), today_ist)
    recent_cutoff = resolved_now - timedelta(minutes=RECENTLY_ACTIVE_WINDOW_MINUTES)

    user_row = db.query(
        func.count(User.id).label("total_users"),
        func.coalesce(
            func.sum(case((User.created_at >= today_start_utc, 1), else_=0)),
            0,
        ).label("new_today"),
        func.coalesce(
            func.sum(case((User.created_at >= last7_start_utc, 1), else_=0)),
            0,
        ).label("new_7"),
        func.coalesce(
            func.sum(case((User.created_at >= last30_start_utc, 1), else_=0)),
            0,
        ).label("new_30"),
    ).one()

    sess_row = db.query(
        func.count(UserLoginHistory.id).label("total_sessions"),
        func.coalesce(
            func.sum(
                case(
                    (
                        (UserLoginHistory.login_at >= today_start_utc)
                        & (UserLoginHistory.login_at < today_end_utc),
                        1,
                    ),
                    else_=0,
                )
            ),
            0,
        ).label("sessions_today"),
        func.count(distinct(UserLoginHistory.user_id)).label("users_with_history"),
    ).one()

    recently_active_users = (
        db.query(func.count(distinct(UserLoginHistory.user_id)))
        .filter(
            UserLoginHistory.logout_at.is_(None),
            UserLoginHistory.last_active_at >= recent_cutoff,
        )
        .scalar()
        or 0
    )

    total_users = int(user_row.total_users or 0)
    users_with_history = int(sess_row.users_with_history or 0)
    users_without_history = max(0, total_users - users_with_history)

    return AdminUserStatsOut(
        totalUsers=total_users,
        newUsersToday=int(user_row.new_today or 0),
        newUsersLast7Days=int(user_row.new_7 or 0),
        newUsersLast30Days=int(user_row.new_30 or 0),
        totalSessions=int(sess_row.total_sessions or 0),
        sessionsToday=int(sess_row.sessions_today or 0),
        recentlyActiveUsers=int(recently_active_users),
        recentlyActiveWindowMinutes=RECENTLY_ACTIVE_WINDOW_MINUTES,
        usersWithLoginHistory=users_with_history,
        usersWithoutLoginHistory=users_without_history,
        reportingTimezone=REPORTING_TIMEZONE_NAME,
    )


def get_admin_user_detail(db: Session, *, user_id: int) -> AdminUserDetailOut | None:
    """Return profile and aggregate engagement metrics for one user without private content."""
    user_row = db.query(User).filter(User.id == user_id).first()
    if user_row is None:
        return None

    sess_stats = (
        db.query(
            func.count(UserLoginHistory.id).label("cnt"),
            func.min(UserLoginHistory.login_at).label("first_login"),
            func.max(UserLoginHistory.login_at).label("last_login"),
            func.max(UserLoginHistory.last_active_at).label("last_active"),
        )
        .filter(UserLoginHistory.user_id == user_id)
        .one()
    )

    latest_device_row = (
        db.query(UserLoginHistory.device_type)
        .filter(UserLoginHistory.user_id == user_id)
        .order_by(UserLoginHistory.login_at.desc(), UserLoginHistory.id.desc())
        .first()
    )

    conv_count = db.query(func.count(Conversation.id)).filter(Conversation.user_id == user_id).scalar() or 0
    chat_count = db.query(func.count(ChatHistory.id)).filter(ChatHistory.user_id == user_id).scalar() or 0
    saved_count = db.query(func.count(SavedDestination.id)).filter(SavedDestination.user_id == user_id).scalar() or 0
    itinerary_count = db.query(func.count(Itinerary.id)).filter(Itinerary.user_id == user_id).scalar() or 0

    return AdminUserDetailOut(
        id=user_row.id,
        name=user_row.name,
        email=user_row.email,
        createdAt=user_row.created_at,
        loginSessionCount=int(sess_stats.cnt or 0),
        firstLoginAt=sess_stats.first_login,
        lastLoginAt=sess_stats.last_login,
        lastActiveAt=sess_stats.last_active,
        conversationCount=int(conv_count),
        chatMessageCount=int(chat_count),
        savedDestinationCount=int(saved_count),
        savedItineraryCount=int(itinerary_count),
        latestDeviceType=latest_device_row[0] if latest_device_row else None,
    )


def get_user_login_history(
    db: Session,
    *,
    user_id: int,
    start_date: date | None = None,
    end_date: date | None = None,
    page: int = 1,
    page_size: int = 20,
) -> AdminUserLoginHistoryListOut | None:
    """Return newest-first paginated login history for a verified user ID."""
    exists = db.query(User.id).filter(User.id == user_id).first()
    if exists is None:
        return None

    start_d, end_d = validate_date_range(
        start_date,
        end_date,
        max_days=MAX_HISTORY_RANGE_DAYS,
        default_days=None,
    )

    q = db.query(UserLoginHistory).filter(UserLoginHistory.user_id == user_id)
    if start_d is not None and end_d is not None:
        utc_start, utc_end = ist_date_range_to_utc_bounds(start_d, end_d)
        q = q.filter(UserLoginHistory.login_at >= utc_start, UserLoginHistory.login_at < utc_end)

    total = q.count()
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    current_page = min(page, total_pages)
    offset = (current_page - 1) * page_size

    rows = (
        q.order_by(UserLoginHistory.login_at.desc(), UserLoginHistory.id.desc())
        .offset(offset)
        .limit(page_size)
        .all()
    )

    return AdminUserLoginHistoryListOut(
        userId=user_id,
        items=[
            AdminLoginHistoryItemOut(
                id=row.id,
                loginAt=row.login_at,
                logoutAt=row.logout_at,
                lastActiveAt=row.last_active_at,
                loginMethod=row.login_method,
                deviceType=row.device_type,
                browser=row.browser,
                operatingSystem=row.operating_system,
            )
            for row in rows
        ],
        total=total,
        page=current_page,
        pageSize=page_size,
        totalPages=total_pages,
    )


def list_all_login_history(
    db: Session,
    *,
    user_id: int | None = None,
    search: str | None = None,
    device_type: str | None = None,
    browser: str | None = None,
    operating_system: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    page: int = 1,
    page_size: int = 20,
    sort_by: str = "login_at",
    sort_order: str = "desc",
) -> AdminLoginHistoryOut:
    """List global paginated login records joined with associated user names and emails."""
    start_d, end_d = validate_date_range(
        start_date,
        end_date,
        max_days=MAX_HISTORY_RANGE_DAYS,
        default_days=None,
    )

    q = (
        db.query(
            UserLoginHistory.id,
            UserLoginHistory.user_id,
            User.name.label("user_name"),
            User.email.label("user_email"),
            UserLoginHistory.login_at,
            UserLoginHistory.logout_at,
            UserLoginHistory.last_active_at,
            UserLoginHistory.login_method,
            UserLoginHistory.device_type,
            UserLoginHistory.browser,
            UserLoginHistory.operating_system,
        )
        .join(User, UserLoginHistory.user_id == User.id)
    )

    if user_id is not None:
        q = q.filter(UserLoginHistory.user_id == user_id)

    cleaned_search = (search or "").strip()
    if cleaned_search:
        pattern = f"%{escape_like(cleaned_search)}%"
        q = q.filter(
            or_(
                func.coalesce(User.name, "").ilike(pattern, escape="\\"),
                func.coalesce(User.email, "").ilike(pattern, escape="\\"),
            )
        )

    q = _apply_nullable_label_filter(q, UserLoginHistory.device_type, device_type)
    q = _apply_nullable_label_filter(q, UserLoginHistory.browser, browser)
    q = _apply_nullable_label_filter(q, UserLoginHistory.operating_system, operating_system)

    if start_d is not None and end_d is not None:
        utc_start, utc_end = ist_date_range_to_utc_bounds(start_d, end_d)
        q = q.filter(UserLoginHistory.login_at >= utc_start, UserLoginHistory.login_at < utc_end)

    total = q.count()
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    current_page = min(page, total_pages)
    offset = (current_page - 1) * page_size

    sort_expressions = {
        "login_at": UserLoginHistory.login_at,
        "last_active_at": UserLoginHistory.last_active_at,
        "logout_at": UserLoginHistory.logout_at,
        "user_name": func.lower(func.coalesce(User.name, "")),
    }
    sort_expr = sort_expressions[sort_by]
    order_clause = (
        sort_expr.asc().nullslast()
        if sort_order == "asc"
        else sort_expr.desc().nullslast()
    )

    rows = (
        q.order_by(order_clause, UserLoginHistory.id.desc())
        .offset(offset)
        .limit(page_size)
        .all()
    )

    return AdminLoginHistoryOut(
        items=[
            AdminLoginHistoryEntryOut(
                id=row.id,
                userId=row.user_id,
                userName=row.user_name,
                userEmail=row.user_email,
                loginAt=row.login_at,
                logoutAt=row.logout_at,
                lastActiveAt=row.last_active_at,
                loginMethod=row.login_method,
                deviceType=row.device_type,
                browser=row.browser,
                operatingSystem=row.operating_system,
            )
            for row in rows
        ],
        total=total,
        page=current_page,
        pageSize=page_size,
        totalPages=total_pages,
        sortBy=sort_by,
        sortOrder=sort_order,
    )


def _query_distribution(
    db: Session,
    column,
    *,
    utc_start: datetime,
    utc_end: datetime,
) -> list[DistributionItemOut]:
    label_expr = func.coalesce(func.nullif(func.trim(column), ""), literal("Unknown"))
    rows = (
        db.query(label_expr.label("label"), func.count(UserLoginHistory.id).label("cnt"))
        .filter(UserLoginHistory.login_at >= utc_start, UserLoginHistory.login_at < utc_end)
        .group_by(label_expr)
        .order_by(func.count(UserLoginHistory.id).desc(), label_expr.asc())
        .all()
    )
    total = sum(int(r.cnt) for r in rows)
    if total <= 0:
        return []
    return [
        DistributionItemOut(
            label=str(r.label),
            count=int(r.cnt),
            percentage=round((int(r.cnt) / total) * 100.0, 1),
        )
        for r in rows
    ]


def _month_range_keys(start_d: date, end_d: date) -> list[str]:
    keys: list[str] = []
    year, month = start_d.year, start_d.month
    while (year, month) <= (end_d.year, end_d.month):
        keys.append(f"{year:04d}-{month:02d}")
        if month == 12:
            year += 1
            month = 1
        else:
            month += 1
    return keys


def get_user_analytics(
    db: Session,
    *,
    start_date: date | None = None,
    end_date: date | None = None,
    now_utc: datetime | None = None,
) -> AdminUserAnalyticsOut:
    """Compute chart-ready trends, distributions, and engagement metrics strictly from DB aggregates."""
    resolved_now = _utc_now_naive(now_utc)
    start_d, end_d = validate_date_range(
        start_date,
        end_date,
        max_days=MAX_ANALYTICS_RANGE_DAYS,
        default_days=DEFAULT_ANALYTICS_DAYS,
    )
    assert start_d is not None and end_d is not None
    utc_start, utc_end = ist_date_range_to_utc_bounds(start_d, end_d)

    # 1. Daily recorded login counts (Asia/Kolkata day buckets)
    login_day_expr = _sql_ist_day_expr(db, UserLoginHistory.login_at)
    login_day_rows = (
        db.query(login_day_expr.label("day"), func.count(UserLoginHistory.id).label("cnt"))
        .filter(UserLoginHistory.login_at >= utc_start, UserLoginHistory.login_at < utc_end)
        .group_by(login_day_expr)
        .all()
    )
    login_by_day = {str(r.day): int(r.cnt) for r in login_day_rows}

    # 2. Observed daily unique active users from explicit login_at and last_active_at events
    active_day_expr = _sql_ist_day_expr(db, UserLoginHistory.last_active_at)
    login_events_q: Select = (
        db.query(
            login_day_expr.label("day"),
            UserLoginHistory.user_id.label("user_id"),
        )
        .filter(UserLoginHistory.login_at >= utc_start, UserLoginHistory.login_at < utc_end)
    )
    active_events_q: Select = (
        db.query(
            active_day_expr.label("day"),
            UserLoginHistory.user_id.label("user_id"),
        )
        .filter(UserLoginHistory.last_active_at >= utc_start, UserLoginHistory.last_active_at < utc_end)
    )
    observed_union = union(login_events_q, active_events_q).subquery("observed_daily_user_events")
    dau_rows = (
        db.query(
            observed_union.c.day,
            func.count(distinct(observed_union.c.user_id)).label("cnt"),
        )
        .group_by(observed_union.c.day)
        .all()
    )
    dau_by_day = {str(r.day): int(r.cnt) for r in dau_rows}

    day_keys: list[str] = []
    cur_d = start_d
    while cur_d <= end_d:
        day_keys.append(cur_d.isoformat())
        cur_d += timedelta(days=1)

    daily_login_trends = [TrendPointOut(period=k, count=login_by_day.get(k, 0)) for k in day_keys]
    daily_active_observed = [TrendPointOut(period=k, count=dau_by_day.get(k, 0)) for k in day_keys]

    # 3. Monthly registration trends covering every month inside [start_d, end_d]
    reg_month_expr = _sql_ist_month_expr(db, User.created_at)
    month_start_d = date(start_d.year, start_d.month, 1)
    month_utc_start, _ = ist_date_range_to_utc_bounds(month_start_d, end_d)
    reg_rows = (
        db.query(reg_month_expr.label("month"), func.count(User.id).label("cnt"))
        .filter(User.created_at >= month_utc_start, User.created_at < utc_end)
        .group_by(reg_month_expr)
        .all()
    )
    reg_by_month = {str(r.month): int(r.cnt) for r in reg_rows}
    monthly_reg_trends = [
        TrendPointOut(period=mk, count=reg_by_month.get(mk, 0))
        for mk in _month_range_keys(start_d, end_d)
    ]

    # 4. Distributions across sessions in [start_d, end_d]
    device_dist = _query_distribution(db, UserLoginHistory.device_type, utc_start=utc_start, utc_end=utc_end)
    browser_dist = _query_distribution(db, UserLoginHistory.browser, utc_start=utc_start, utc_end=utc_end)
    os_dist = _query_distribution(db, UserLoginHistory.operating_system, utc_start=utc_start, utc_end=utc_end)
    method_dist = _query_distribution(db, UserLoginHistory.login_method, utc_start=utc_start, utc_end=utc_end)

    # 5. Engagement summary across local DB users
    total_users = int(db.query(func.count(User.id)).scalar() or 0)
    users_with_sessions = int(db.query(func.count(distinct(UserLoginHistory.user_id))).scalar() or 0)
    total_sessions = int(db.query(func.count(UserLoginHistory.id)).scalar() or 0)
    users_with_convs = int(db.query(func.count(distinct(Conversation.user_id))).scalar() or 0)
    total_conversations = int(db.query(func.count(Conversation.id)).scalar() or 0)
    total_messages = int(db.query(func.count(ChatHistory.id)).scalar() or 0)

    recent_cutoff = resolved_now - timedelta(minutes=RECENTLY_ACTIVE_WINDOW_MINUTES)
    recently_active_users = int(
        db.query(func.count(distinct(UserLoginHistory.user_id)))
        .filter(
            UserLoginHistory.logout_at.is_(None),
            UserLoginHistory.last_active_at >= recent_cutoff,
        )
        .scalar()
        or 0
    )

    avg_sessions = round(total_sessions / users_with_sessions, 2) if users_with_sessions > 0 else 0.0
    avg_msgs = round(total_messages / total_conversations, 2) if total_conversations > 0 else 0.0

    notes = [
        f"Calendar day and month buckets use {REPORTING_TIMEZONE_NAME} boundaries converted from stored UTC timestamps.",
        "totalUsers counts users recorded in the application database, not external Clerk accounts that have never authenticated with the backend.",
        f"recentlyActiveUsers counts distinct users with non-terminated sessions observed within the last {RECENTLY_ACTIVE_WINDOW_MINUTES} minutes; it does not represent live presence or treat missing logoutAt as currently online.",
        "dailyActiveUsersObserved reflects distinct users with recorded loginAt or lastActiveAt timestamps on each day; multi-day intermediate activity cannot be reconstructed without daily event logs.",
        "Session history covers only activity recorded after Phase 12 login tracking was introduced.",
    ]

    return AdminUserAnalyticsOut(
        startDate=start_d.isoformat(),
        endDate=end_d.isoformat(),
        reportingTimezone=REPORTING_TIMEZONE_NAME,
        recentlyActiveWindowMinutes=RECENTLY_ACTIVE_WINDOW_MINUTES,
        dailyLoginTrends=daily_login_trends,
        dailyActiveUsersObserved=daily_active_observed,
        monthlyRegistrationTrends=monthly_reg_trends,
        deviceDistribution=device_dist,
        browserDistribution=browser_dist,
        operatingSystemDistribution=os_dist,
        loginMethodDistribution=method_dist,
        totalConversations=total_conversations,
        totalChatMessages=total_messages,
        engagementSummary=AdminUserEngagementSummaryOut(
            totalUsers=total_users,
            usersWithSessions=users_with_sessions,
            usersWithConversations=users_with_convs,
            totalSessions=total_sessions,
            totalConversations=total_conversations,
            totalChatMessages=total_messages,
            avgSessionsPerActiveUser=avg_sessions,
            avgMessagesPerConversation=avg_msgs,
            recentlyActiveUsers=recently_active_users,
        ),
        notes=notes,
    )
