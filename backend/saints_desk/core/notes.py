"""Notes service — CRUD, search, append operations."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path

import structlog

from saints_desk.config import Config
from saints_desk.models.errors import ConfirmationRequiredError, NoteNotFoundError
from saints_desk.models.note import Note, SearchHit
from saints_desk.storage.git_ops import auto_commit
from saints_desk.storage.indexer import Indexer
from saints_desk.storage.markdown_store import MarkdownStore

logger = structlog.get_logger()


class NotesService:
    """Core service for note operations. Used by both REST and MCP."""

    def __init__(
        self, store: MarkdownStore, indexer: Indexer, config: Config | None = None,
    ) -> None:
        self._store = store
        self._indexer = indexer
        self._config = config

    def _maybe_git_commit(self, message: str) -> None:
        """Trigger debounced git auto-commit if enabled."""
        if self._config and self._config.git_auto_commit:
            auto_commit(self._config.data_dir, message)

    async def create(
        self,
        section: str,
        title: str,
        body: str = "",
        tags: list[str] | None = None,
        status: str | None = None,
    ) -> Note:
        """Create a new note."""
        # Validate section name (alphanumeric + hyphens, lowercase)
        sec = section.lower().strip()
        if not sec or not all(c.isalnum() or c in ("-", "_") for c in sec):
            msg = f"Invalid section name: {section}"
            raise ValueError(msg)

        # Ensure the section folder exists
        section_dir = self._store.data_dir / sec
        section_dir.mkdir(parents=True, exist_ok=True)

        now = datetime.now(tz=UTC)

        note = Note(
            id=self._store.generate_id(),
            title=title,
            section=sec,
            tags=tags or [],
            status=status,
            created_at=now,
            updated_at=now,
            body=body,
        )

        path = self._store.write_note(note)
        self._indexer.upsert(note, path)
        self._maybe_git_commit(f"create: {title}")
        logger.info("note_created", id=note.id, section=section, title=title)
        return note

    async def get(self, note_id: str) -> Note:
        """Fetch a note by ID."""
        path = self._store.find_note_path(note_id)
        if path is None:
            raise NoteNotFoundError(note_id)
        return self._store.read_note(path)

    async def update(
        self,
        note_id: str,
        body: str | None = None,
        title: str | None = None,
        tags: list[str] | None = None,
        status: str | None = None,
        pinned: bool | None = None,
        extra_frontmatter: dict[str, object] | None = None,
    ) -> Note:
        """Partial update of a note."""
        path = self._store.find_note_path(note_id)
        if path is None:
            raise NoteNotFoundError(note_id)

        note = self._store.read_note(path)
        now = datetime.now(tz=UTC)

        updated = Note(
            id=note.id,
            title=title if title is not None else note.title,
            section=note.section,
            tags=tags if tags is not None else note.tags,
            status=status if status is not None else note.status,
            pinned=pinned if pinned is not None else note.pinned,
            archived=note.archived,
            created_at=note.created_at,
            updated_at=now,
            body=body if body is not None else note.body,
            **(extra_frontmatter or {}),
            **(note.model_extra or {}),
        )

        # Delete old file if title changed (filename may change)
        new_path = self._store.write_note(updated)
        if new_path != path:
            self._store.delete_note(path)
            self._indexer.remove(note_id)

        self._indexer.upsert(updated, new_path)
        self._maybe_git_commit(f"update: {updated.title}")
        logger.info("note_updated", id=note_id)
        return updated

    async def delete(self, note_id: str, hard: bool = False, confirm: bool = False) -> str:
        """Archive or permanently delete a note."""
        path = self._store.find_note_path(note_id)
        if path is None:
            raise NoteNotFoundError(note_id)

        if hard:
            if not confirm:
                raise ConfirmationRequiredError(f"Permanently delete note {note_id}")
            self._store.delete_note(path)
            self._indexer.remove(note_id)
            self._maybe_git_commit(f"delete: {note_id}")
            logger.info("note_deleted_permanent", id=note_id)
            return "permanent"

        note = self._store.read_note(path)
        now = datetime.now(tz=UTC)
        archived = Note(
            id=note.id,
            title=note.title,
            section=note.section,
            tags=note.tags,
            status=note.status,
            pinned=note.pinned,
            archived=True,
            created_at=note.created_at,
            updated_at=now,
            body=note.body,
            **(note.model_extra or {}),
        )
        new_path = self._store.write_note(archived)
        self._indexer.upsert(archived, new_path)
        self._maybe_git_commit(f"archive: {note.title}")
        logger.info("note_archived", id=note_id)
        return "archived"

    async def list_notes(
        self,
        section: str | None = None,
        archived: bool = False,
        limit: int = 50,
        offset: int = 0,
        order_by: str = "updated_at",
        order: str = "DESC",
    ) -> list[Note]:
        """List notes with optional filters."""
        rows = self._indexer.list_notes(
            section=section,
            archived=archived,
            limit=limit,
            offset=offset,
            order_by=order_by,
            order=order,
        )

        notes: list[Note] = []
        for row in rows:
            path_str = str(row.get("path", ""))
            path = Path(path_str)
            if path.exists():
                try:
                    notes.append(self._store.read_note(path))
                except Exception:
                    logger.warning("failed_to_read_indexed_note", path=path_str)
        return notes

    async def search(
        self, query: str, section: str | None = None, limit: int = 20
    ) -> list[SearchHit]:
        """Full-text search."""
        return self._indexer.search(query, section=section, limit=limit)

    async def append(self, note_id: str, content: str) -> Note:
        """Append content to a note's body."""
        path = self._store.find_note_path(note_id)
        if path is None:
            raise NoteNotFoundError(note_id)

        note = self._store.read_note(path)
        new_body = note.body.rstrip() + "\n\n" + content if note.body.strip() else content
        now = datetime.now(tz=UTC)

        updated = Note(
            id=note.id,
            title=note.title,
            section=note.section,
            tags=note.tags,
            status=note.status,
            pinned=note.pinned,
            archived=note.archived,
            created_at=note.created_at,
            updated_at=now,
            body=new_body,
            **(note.model_extra or {}),
        )

        new_path = self._store.write_note(updated)
        self._indexer.upsert(updated, new_path)
        self._maybe_git_commit(f"update: {updated.title}")
        logger.info("note_appended", id=note_id)
        return updated
