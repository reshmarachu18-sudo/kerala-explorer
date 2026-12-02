"""Idempotent non-destructive migration for conversations and chat_history tables."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from sqlalchemy import Engine, inspect, text
from sqlalchemy.exc import SQLAlchemyError

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import Base, engine  # noqa: E402
import models  # noqa: E402, F401


def ensure_conversations_schema(target_engine: Engine, dry_run: bool = False) -> dict[str, object]:
    """Create conversations table, add chat_history.conversation_id, indexes, and backfill legacy rows."""
    if target_engine.dialect.name != "sqlite":
        raise RuntimeError(
            f"SQLite-only migration script cannot run against dialect '{target_engine.dialect.name}'."
        )

    inspector = inspect(target_engine)
    has_conversations = inspector.has_table("conversations")
    has_chat_history = inspector.has_table("chat_history")

    actions: list[str] = []

    if not has_conversations:
        actions.append("create_table:conversations")
        if not dry_run:
            models.Conversation.__table__.create(bind=target_engine, checkfirst=True)

    if not has_chat_history:
        actions.append("create_table:chat_history")
        if not dry_run:
            models.ChatHistory.__table__.create(bind=target_engine, checkfirst=True)
    else:
        chat_cols = {col["name"] for col in inspector.get_columns("chat_history")}
        if "conversation_id" not in chat_cols:
            actions.append("alter_table:chat_history.add_conversation_id")
            if not dry_run:
                with target_engine.begin() as conn:
                    conn.execute(
                        text(
                            "ALTER TABLE chat_history ADD COLUMN conversation_id INTEGER "
                            "REFERENCES conversations(id) ON DELETE CASCADE"
                        )
                    )

    if not dry_run:
        with target_engine.begin() as conn:
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_conversations_user_updated "
                    "ON conversations (user_id, updated_at)"
                )
            )
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_chat_history_conversation_id "
                    "ON chat_history (conversation_id, id)"
                )
            )
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_chat_history_user_id "
                    "ON chat_history (user_id)"
                )
            )

            # Preserve any pre-existing historical chat_history rows without conversation_id.
            orphan_users = conn.execute(
                text(
                    "SELECT DISTINCT user_id FROM chat_history "
                    "WHERE conversation_id IS NULL ORDER BY user_id ASC"
                )
            ).fetchall()

            backfilled_conversations = 0
            backfilled_messages = 0
            for (uid,) in orphan_users:
                first_row = conn.execute(
                    text(
                        "SELECT message, created_at FROM chat_history "
                        "WHERE user_id = :uid AND conversation_id IS NULL "
                        "ORDER BY id ASC LIMIT 1"
                    ),
                    {"uid": uid},
                ).fetchone()
                raw_msg = (first_row[0] if first_row and first_row[0] else "Legacy Travel Chat").strip()
                title = (raw_msg[:77] + "...") if len(raw_msg) > 80 else (raw_msg or "Legacy Travel Chat")

                res = conn.execute(
                    text(
                        "INSERT INTO conversations (user_id, title, created_at, updated_at) "
                        "VALUES (:uid, :title, COALESCE(:ts, CURRENT_TIMESTAMP), CURRENT_TIMESTAMP)"
                    ),
                    {"uid": uid, "title": title, "ts": first_row[1] if first_row else None},
                )
                conv_id = res.lastrowid
                upd = conn.execute(
                    text(
                        "UPDATE chat_history SET conversation_id = :cid "
                        "WHERE user_id = :uid AND conversation_id IS NULL"
                    ),
                    {"cid": conv_id, "uid": uid},
                )
                backfilled_conversations += 1
                backfilled_messages += upd.rowcount or 0

            integrity = conn.execute(text("PRAGMA integrity_check")).fetchall()
            fk_check = conn.execute(text("PRAGMA foreign_key_check")).fetchall()
            return {
                "dryRun": False,
                "actions": actions,
                "backfilledConversations": backfilled_conversations,
                "backfilledMessages": backfilled_messages,
                "integrity": [list(r) for r in integrity],
                "fkCheck": [list(r) for r in fk_check],
            }

    return {"dryRun": True, "actions": actions}


def main() -> int:
    parser = argparse.ArgumentParser(description="Migrate conversations and chat_history schema.")
    parser.add_argument("--dry-run", action="store_true", help="Inspect schema without writing.")
    args = parser.parse_args()

    try:
        if engine.dialect.name != "sqlite":
            raise RuntimeError(
                f"SQLite-only migration script cannot run against dialect '{engine.dialect.name}'."
            )
        Base.metadata.create_all(bind=engine, checkfirst=True)
        result = ensure_conversations_schema(engine, dry_run=args.dry_run)
        print("MIGRATION_RESULT:", result)
        return 0
    except (SQLAlchemyError, RuntimeError) as exc:
        print(f"Migration failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
