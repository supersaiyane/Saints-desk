"""SQLite FTS5 indexer — builds and maintains the search index from markdown files."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime
from pathlib import Path

import structlog

from saints_desk.models.note import Note, SearchHit

logger = structlog.get_logger()

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    path TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    section TEXT NOT NULL,
    status TEXT,
    pinned INTEGER DEFAULT 0,
    archived INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    frontmatter_json TEXT NOT NULL,
    body TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tags (
    note_id TEXT NOT NULL,
    tag TEXT NOT NULL,
    PRIMARY KEY (note_id, tag)
);

CREATE INDEX IF NOT EXISTS idx_notes_section ON notes(section);
CREATE INDEX IF NOT EXISTS idx_notes_updated ON notes(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tags_tag ON tags(tag);
"""

FTS_SCHEMA_SQL = """
CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
    title, body, tags,
    content='notes',
    content_rowid='rowid'
);

CREATE TRIGGER IF NOT EXISTS notes_ai AFTER INSERT ON notes BEGIN
    INSERT INTO notes_fts(rowid, title, body, tags)
    VALUES (new.rowid, new.title, new.body, json_extract(new.frontmatter_json, '$.tags'));
END;

CREATE TRIGGER IF NOT EXISTS notes_ad AFTER DELETE ON notes BEGIN
    INSERT INTO notes_fts(notes_fts, rowid, title, body, tags)
    VALUES ('delete', old.rowid, old.title, old.body, json_extract(old.frontmatter_json, '$.tags'));
END;

CREATE TRIGGER IF NOT EXISTS notes_au AFTER UPDATE ON notes BEGIN
    INSERT INTO notes_fts(notes_fts, rowid, title, body, tags)
    VALUES ('delete', old.rowid, old.title, old.body, json_extract(old.frontmatter_json, '$.tags'));
    INSERT INTO notes_fts(rowid, title, body, tags)
    VALUES (new.rowid, new.title, new.body, json_extract(new.frontmatter_json, '$.tags'));
END;
"""


class Indexer:
    """SQLite-backed index for fast queries and FTS over notes."""

    def __init__(self, db_path: Path) -> None:
        self._db_path = db_path
        self._conn: sqlite3.Connection | None = None

    @property
    def db_path(self) -> Path:
        return self._db_path

    def open(self) -> None:
        """Open the database and create schema if needed."""
        self._db_path.parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(str(self._db_path), check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA journal_mode=WAL")
        self._conn.execute("PRAGMA foreign_keys=ON")
        self._conn.executescript(SCHEMA_SQL)
        self._conn.executescript(FTS_SCHEMA_SQL)
        self._conn.commit()
        logger.info("indexer_opened", path=str(self._db_path))

    def close(self) -> None:
        """Close the database connection."""
        if self._conn:
            self._conn.close()
            self._conn = None

    @property
    def conn(self) -> sqlite3.Connection:
        if self._conn is None:
            msg = "Indexer not opened. Call open() first."
            raise RuntimeError(msg)
        return self._conn

    def upsert(self, note: Note, path: Path) -> None:
        """Insert or update a note in the index."""
        frontmatter_data = {
            "tags": note.tags,
            "status": note.status,
            **(note.model_extra or {}),
        }
        frontmatter_json = json.dumps(frontmatter_data, default=str)

        self.conn.execute(
            """
            INSERT INTO notes (id, path, title, section, status, pinned, archived,
                               created_at, updated_at, frontmatter_json, body)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                path=excluded.path, title=excluded.title, section=excluded.section,
                status=excluded.status, pinned=excluded.pinned, archived=excluded.archived,
                updated_at=excluded.updated_at, frontmatter_json=excluded.frontmatter_json,
                body=excluded.body
            ON CONFLICT(path) DO UPDATE SET
                id=excluded.id, title=excluded.title, section=excluded.section,
                status=excluded.status, pinned=excluded.pinned, archived=excluded.archived,
                updated_at=excluded.updated_at, frontmatter_json=excluded.frontmatter_json,
                body=excluded.body
            """,
            (
                note.id,
                str(path),
                note.title,
                note.section.value,
                note.status,
                int(note.pinned),
                int(note.archived),
                note.created_at.isoformat(),
                note.updated_at.isoformat(),
                frontmatter_json,
                note.body,
            ),
        )

        self.conn.execute("DELETE FROM tags WHERE note_id = ?", (note.id,))
        for tag in note.tags:
            self.conn.execute(
                "INSERT OR IGNORE INTO tags (note_id, tag) VALUES (?, ?)",
                (note.id, tag),
            )

        self.conn.commit()

    def remove(self, note_id: str) -> None:
        """Remove a note from the index."""
        self.conn.execute("DELETE FROM tags WHERE note_id = ?", (note_id,))
        self.conn.execute("DELETE FROM notes WHERE id = ?", (note_id,))
        self.conn.commit()

    def get_by_id(self, note_id: str) -> dict[str, object] | None:
        """Get a note row by ID."""
        row = self.conn.execute("SELECT * FROM notes WHERE id = ?", (note_id,)).fetchone()
        if row is None:
            return None
        return dict(row)

    def get_by_path(self, path: str) -> dict[str, object] | None:
        """Get a note row by file path."""
        row = self.conn.execute("SELECT * FROM notes WHERE path = ?", (path,)).fetchone()
        if row is None:
            return None
        return dict(row)

    def list_notes(
        self,
        section: str | None = None,
        archived: bool = False,
        limit: int = 50,
        offset: int = 0,
        order_by: str = "updated_at",
        order: str = "DESC",
    ) -> list[dict[str, object]]:
        """List notes with optional filters."""
        conditions = ["archived = ?"]
        params: list[object] = [int(archived)]

        if section:
            conditions.append("section = ?")
            params.append(section)

        allowed_order_by = {"updated_at", "created_at", "title", "section"}
        if order_by not in allowed_order_by:
            order_by = "updated_at"

        allowed_order = {"ASC", "DESC"}
        if order.upper() not in allowed_order:
            order = "DESC"

        where = " AND ".join(conditions)
        query = (  # noqa: S608
            f"SELECT * FROM notes WHERE {where} "
            f"ORDER BY pinned DESC, {order_by} {order.upper()} LIMIT ? OFFSET ?"
        )
        params.extend([limit, offset])

        return [dict(row) for row in self.conn.execute(query, params).fetchall()]

    def search(self, query: str, section: str | None = None, limit: int = 20) -> list[SearchHit]:
        """Full-text search using FTS5."""
        from saints_desk.models.note import Section

        # Escape FTS5 special characters by wrapping each token in double quotes
        safe_query = self._escape_fts_query(query)
        if not safe_query.strip():
            return []

        conditions = ["notes_fts MATCH ?"]
        params: list[object] = [safe_query]

        if section:
            conditions.append("n.section = ?")
            params.append(section)

        where = " AND ".join(conditions)
        sql = f"""
            SELECT n.*, rank
            FROM notes_fts
            JOIN notes n ON notes_fts.rowid = n.rowid
            WHERE {where}
            ORDER BY rank
            LIMIT ?
        """  # noqa: S608
        params.append(limit)

        results: list[SearchHit] = []
        for row in self.conn.execute(sql, params).fetchall():
            row_dict = dict(row)
            body = str(row_dict.get("body", ""))
            snippet = body[:200] if body else ""
            fm_json = str(row_dict.get("frontmatter_json", "{}"))
            fm_data = json.loads(fm_json)
            tags = fm_data.get("tags", [])

            note = Note(
                id=str(row_dict["id"]),
                title=str(row_dict["title"]),
                section=Section(str(row_dict["section"])),
                tags=tags,
                status=fm_data.get("status"),
                pinned=bool(row_dict.get("pinned", 0)),
                archived=bool(row_dict.get("archived", 0)),
                created_at=datetime.fromisoformat(str(row_dict["created_at"])),
                updated_at=datetime.fromisoformat(str(row_dict["updated_at"])),
                body=body,
            )
            results.append(SearchHit(note=note, snippet=snippet, rank=float(row_dict["rank"])))

        return results

    def reindex_all(self, notes: list[tuple[Note, Path]]) -> None:
        """Drop all index data and rebuild from a list of (Note, Path) tuples."""
        self.conn.execute("DELETE FROM tags")
        self.conn.execute("DELETE FROM notes")
        self.conn.commit()

        for note, path in notes:
            self.upsert(note, path)

        logger.info("reindex_complete", count=len(notes))

    def count(self, section: str | None = None) -> int:
        """Count notes, optionally filtered by section."""
        if section:
            row = self.conn.execute(
                "SELECT COUNT(*) as c FROM notes WHERE section = ?", (section,)
            ).fetchone()
        else:
            row = self.conn.execute("SELECT COUNT(*) as c FROM notes").fetchone()
        return int(row["c"]) if row else 0

    @staticmethod
    def _escape_fts_query(query: str) -> str:
        """Escape a user query for safe FTS5 MATCH usage.

        Wraps each word in double quotes to prevent FTS5 syntax errors
        from special characters like apostrophes, colons, etc.
        """
        # Remove characters that break FTS5 even inside quotes
        cleaned = query.replace('"', " ")
        tokens = cleaned.split()
        if not tokens:
            return ""
        return " ".join(f'"{token}"' for token in tokens)
