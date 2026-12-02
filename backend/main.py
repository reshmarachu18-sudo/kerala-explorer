import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

try:
    from .database import Base, engine, get_db
    from . import models  # noqa: F401
    from .routers.admin import router as admin_router
    from .routers.ai import router as ai_router
    from .routers.destinations import router as destinations_router
    from .routers.media import router as media_router
    from .storage import default_storage
except ImportError:
    from database import Base, engine, get_db
    import models  # noqa: F401
    from routers.admin import router as admin_router
    from routers.ai import router as ai_router
    from routers.destinations import router as destinations_router
    from routers.media import router as media_router
    from storage import default_storage


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    default_storage.ensure_ready()
    yield


app = FastAPI(
    title="Kerala Explorer API",
    description="Backend API for Kerala Explorer",
    version="1.0.0",
    lifespan=lifespan
)


# Allowed frontend origins (exact origins only, never wildcards)
_allowed_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://localhost:3000",
    "https://127.0.0.1:3000",
    "https://kerala-explorer-rouge.vercel.app",
]


def _append_allowed_origin(raw_origin: str) -> None:
    cleaned = raw_origin.strip().rstrip("/")
    if not cleaned or cleaned == "*":
        return
    if cleaned not in _allowed_origins:
        _allowed_origins.append(cleaned)


_frontend_url = os.getenv("FRONTEND_URL") or ""
_append_allowed_origin(_frontend_url)

for _extra_origin in (os.getenv("CORS_ALLOWED_ORIGINS") or "").split(","):
    _append_allowed_origin(_extra_origin)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(destinations_router)
app.include_router(admin_router)
app.include_router(media_router)
app.include_router(ai_router)


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to Kerala Explorer API",
        "status": "running"
    }


# Backend health check
@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "backend": "Python FastAPI",
        "project": "Kerala Explorer"
    }


# Database connection test
@app.get("/api/database/test")
def test_database(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Database connection failed"
        ) from exc

    dialect_name = db.get_bind().dialect.name
    database_label = {
        "sqlite": "SQLite",
        "postgresql": "PostgreSQL",
    }.get(dialect_name, dialect_name)

    return {
        "status": "success",
        "database": database_label,
        "dialect": dialect_name,
        "message": "Database connected successfully",
    }