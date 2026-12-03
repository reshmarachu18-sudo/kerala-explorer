"""Dual SQLite (local) and PostgreSQL/Supabase (production) database configuration."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import Engine, create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import NullPool

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent

# Load local env files cleanly without overriding already-exported process variables.
load_dotenv(BASE_DIR / ".env", override=False)
load_dotenv(ROOT_DIR / ".env.local", override=False)
load_dotenv(ROOT_DIR / ".env", override=False)

DEFAULT_SQLITE_URL = f"sqlite:///{(BASE_DIR / 'kerala_explorer.db').as_posix()}"

_SUPABASE_HOST_SUFFIXES = (".supabase.co", ".supabase.com")
_LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


def _is_production_runtime() -> bool:
    """Detect cloud/serverless runtime where local SQLite fallback is unsafe."""
    if (os.getenv("VERCEL") or "").strip().lower() in {"1", "true", "yes", "on"}:
        return True
    if (os.getenv("ENVIRONMENT") or "").strip().lower() == "production":
        return True
    if (os.getenv("STORAGE_BACKEND") or "").strip().lower() == "supabase":
        return True
    return False


def normalize_database_url(raw_url: str | None) -> str:
    """Resolve DATABASE_URL cleanly for local SQLite or Psycopg 3 PostgreSQL."""
    cleaned = (raw_url or "").strip()
    if not cleaned:
        if _is_production_runtime():
            raise RuntimeError(
                "DATABASE_URL is required in production; refusing to fall back to local SQLite."
            )
        return DEFAULT_SQLITE_URL

    if _is_production_runtime() and is_sqlite_url(cleaned):
        raise RuntimeError(
            "SQLite DATABASE_URL is not supported in serverless production; configure PostgreSQL."
        )

    if cleaned.startswith("postgres://"):
        cleaned = "postgresql+psycopg://" + cleaned[len("postgres://") :]
    elif cleaned.startswith("postgresql://"):
        cleaned = "postgresql+psycopg://" + cleaned[len("postgresql://") :]
    elif cleaned.startswith("postgresql+psycopg2://"):
        raise ValueError(
            "Unsupported PostgreSQL driver 'psycopg2'. Use 'postgresql://' or 'postgresql+psycopg://'."
        )

    return cleaned


def is_sqlite_url(database_url: str) -> bool:
    return database_url.strip().lower().startswith("sqlite")


def is_postgres_url(database_url: str) -> bool:
    return database_url.strip().lower().startswith("postgresql")


def _parse_pool_bool(env_name: str, default: bool = False) -> bool:
    raw = (os.getenv(env_name) or "").strip().lower()
    if not raw:
        return default
    if raw in {"1", "true", "yes", "on"}:
        return True
    if raw in {"0", "false", "no", "off"}:
        return False
    return default


def _parse_pool_int(env_name: str, default: int, *, minimum: int = 1, maximum: int = 20) -> int:
    raw = (os.getenv(env_name) or "").strip()
    if not raw:
        return default
    try:
        parsed = int(raw)
        return max(minimum, min(maximum, parsed))
    except ValueError:
        return default


def create_configured_engine(raw_url: str | None = None) -> Engine:
    """Create a SQLAlchemy Engine tuned for local SQLite or production PostgreSQL/Supabase."""
    url_str = normalize_database_url(raw_url if raw_url is not None else os.getenv("DATABASE_URL"))

    if is_sqlite_url(url_str):
        target_engine = create_engine(
            url_str,
            connect_args={"check_same_thread": False},
        )

        @event.listens_for(target_engine, "connect")
        def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

        return target_engine

    if is_postgres_url(url_str):
        try:
            parsed = make_url(url_str)
        except Exception as exc:
            raise ValueError("Invalid PostgreSQL DATABASE_URL configuration.") from exc

        if parsed.get_driver_name() != "psycopg":
            raise ValueError(
                "Unsupported PostgreSQL driver configured. Expected Psycopg 3 ('postgresql+psycopg://')."
            )

        host = (parsed.host or "").strip().lower()
        is_supabase_host = host.endswith(_SUPABASE_HOST_SUFFIXES)
        is_local_host = host in _LOCAL_HOSTS

        query_dict = dict(parsed.query)
        existing_sslmode = str(query_dict.get("sslmode") or "").strip().lower()

        connect_args: dict[str, object] = {}
        if is_supabase_host:
            # Always enforce verified/encrypted SSL on Supabase Session pooler hosts.
            if not existing_sslmode or existing_sslmode in {"disable", "allow", "prefer"}:
                connect_args["sslmode"] = "require"
        elif not is_local_host and not existing_sslmode:
            connect_args["sslmode"] = "require"

        # Bounded pool tuned for Vercel serverless + Supabase Session pooler free tier limits.
        use_null_pool = _parse_pool_bool("DB_USE_NULL_POOL", False)
        if use_null_pool:
            target_engine = create_engine(
                url_str,
                connect_args=connect_args,
                poolclass=NullPool,
            )
        else:
            is_vercel = _parse_pool_bool("VERCEL", False)
            pool_size = _parse_pool_int("DB_POOL_SIZE", 1 if is_vercel else 5, minimum=1, maximum=10)
            max_overflow = _parse_pool_int("DB_MAX_OVERFLOW", 2 if is_vercel else 5, minimum=0, maximum=10)
            pool_recycle = _parse_pool_int("DB_POOL_RECYCLE", 300, minimum=60, maximum=3600)

            target_engine = create_engine(
                url_str,
                connect_args=connect_args,
                pool_pre_ping=True,
                pool_size=pool_size,
                max_overflow=max_overflow,
                pool_recycle=pool_recycle,
                pool_timeout=30,
            )

        @event.listens_for(target_engine, "connect")
        def _ensure_postgres_utf8(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("SET client_encoding TO 'UTF8'")
            cursor.close()

        return target_engine

    raise ValueError("Unsupported DATABASE_URL scheme. Expected sqlite:// or postgresql://.")


DATABASE_URL = normalize_database_url(os.getenv("DATABASE_URL"))
engine = create_configured_engine(DATABASE_URL)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
