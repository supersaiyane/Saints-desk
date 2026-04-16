"""Markdown file store with atomic read/write and frontmatter round-trip."""

from __future__ import annotations

import os
import tempfile
from datetime import datetime
from pathlib import Path

import frontmatter
import structlog
from ulid import ULID

from saints_desk.models.note import Note, Section

logger = structlog.get_logger()


class MarkdownStore:
    """Read and write notes as markdown files with YAML frontmatter.

    All writes are atomic: write to temp file, fsync, rename.
    """

    def __init__(self, data_dir: Path) -> None:
        self._data_dir = data_dir

    @property
    def data_dir(self) -> Path:
        return self._data_dir

    def section_dir(self, section: str | Section) -> Path:
        val = section.value if isinstance(section, Section) else section
        return self._data_dir / val

    def note_path(self, section: str | Section, filename: str) -> Path:
        return self.section_dir(section) / filename

    def ensure_sections(self) -> None:
        """Create all 7 section directories if they don't exist."""
        for section in Section:
            self.section_dir(section).mkdir(parents=True, exist_ok=True)
        (self._data_dir / "attachments").mkdir(parents=True, exist_ok=True)
        (self._data_dir / ".saintsdesk").mkdir(parents=True, exist_ok=True)
        (self._data_dir / ".saintsdesk" / "logs").mkdir(parents=True, exist_ok=True)

    def write_note(self, note: Note) -> Path:
        """Atomically write a note to disk."""
        section_dir = self.section_dir(note.section)
        section_dir.mkdir(parents=True, exist_ok=True)

        filename = self._filename_for_note(note)
        target = section_dir / filename

        fm = self._note_to_frontmatter(note)
        content = frontmatter.dumps(fm)

        self._atomic_write(target, content)
        logger.debug("note_written", id=note.id, path=str(target))
        return target

    def read_note(self, path: Path) -> Note:
        """Read a note from a markdown file."""
        raw = path.read_text(encoding="utf-8")
        parsed = frontmatter.loads(raw)

        metadata: dict[str, object] = dict(parsed.metadata)
        body = str(parsed.content)

        note_id = str(metadata.pop("id", ""))
        title = str(metadata.pop("title", ""))
        section_str = str(metadata.pop("section", ""))
        # Accept both built-in Section enum values and custom section strings
        try:
            section: str | Section = Section(section_str)
        except ValueError:
            section = section_str

        tags_raw = metadata.pop("tags", [])
        tags = list(tags_raw) if isinstance(tags_raw, list) else []

        status = metadata.pop("status", None)
        if status is not None:
            status = str(status)

        pinned = bool(metadata.pop("pinned", False))
        archived = bool(metadata.pop("archived", False))

        created_at_raw = metadata.pop("created_at", None)
        updated_at_raw = metadata.pop("updated_at", None)

        created_at = self._parse_datetime(created_at_raw)
        updated_at = self._parse_datetime(updated_at_raw)

        return Note(
            id=note_id,
            title=title,
            section=section,
            tags=tags,
            status=status,
            pinned=pinned,
            archived=archived,
            created_at=created_at,
            updated_at=updated_at,
            body=body,
            **{str(k): v for k, v in metadata.items()},
        )

    def read_all(self, section: str | Section | None = None) -> list[Note]:
        """Read all notes, optionally filtered by section."""
        notes: list[Note] = []
        if section:
            sections: list[str | Section] = [section]
        else:
            # Scan all directories in data_dir (built-in + custom)
            sections = list(Section)
            builtin = {s.value for s in Section}
            for d in sorted(self._data_dir.iterdir()):
                skip = d.name.startswith(".") or d.name == "attachments"
                if d.is_dir() and d.name not in builtin and not skip:
                    sections.append(d.name)

        for sec in sections:
            sec_dir = self.section_dir(sec)
            if not sec_dir.exists():
                continue
            for md_file in sorted(sec_dir.glob("*.md")):
                try:
                    notes.append(self.read_note(md_file))
                except Exception:
                    logger.warning("failed_to_read_note", path=str(md_file), exc_info=True)

        return notes

    def delete_note(self, path: Path) -> None:
        """Delete a note file from disk."""
        if path.exists():
            path.unlink()
            logger.info("note_deleted", path=str(path))

    def find_note_path(self, note_id: str) -> Path | None:
        """Find a note file by its ULID across all sections."""
        for section in Section:
            sec_dir = self.section_dir(section)
            if not sec_dir.exists():
                continue
            for md_file in sec_dir.glob("*.md"):
                try:
                    raw = md_file.read_text(encoding="utf-8")
                    parsed = frontmatter.loads(raw)
                    if str(parsed.metadata.get("id", "")) == note_id:
                        return md_file
                except Exception:
                    continue
        return None

    def generate_id(self) -> str:
        """Generate a new ULID for a note."""
        return str(ULID())

    def _filename_for_note(self, note: Note) -> str:
        """Derive a filename from the note's section and metadata."""
        if str(note.section) == "today":
            return f"{note.created_at.strftime('%Y-%m-%d')}.md"
        if str(note.section) == "week":
            return f"{note.created_at.strftime('%G-W%V')}.md"
        if str(note.section) == "ideas":
            return f"{note.created_at.strftime('%Y-%m-%dT%H-%M-%S')}.md"

        slug = self._slugify(note.title)
        return f"{slug}.md"

    def _slugify(self, text: str) -> str:
        """Simple slug: lowercase, replace spaces with hyphens, strip non-alnum."""
        slug = text.lower().strip()
        result: list[str] = []
        for ch in slug:
            if ch.isalnum():
                result.append(ch)
            elif ch in (" ", "-", "_") and result and result[-1] != "-":
                result.append("-")
        return "".join(result).strip("-") or "untitled"

    def _note_to_frontmatter(self, note: Note) -> frontmatter.Post:
        """Convert a Note to a frontmatter Post for serialization."""
        metadata: dict[str, object] = {
            "id": note.id,
            "title": note.title,
            "section": str(note.section),
            "tags": note.tags,
            "created_at": note.created_at.isoformat(),
            "updated_at": note.updated_at.isoformat(),
        }
        if note.status is not None:
            metadata["status"] = note.status
        if note.pinned:
            metadata["pinned"] = True
        if note.archived:
            metadata["archived"] = True

        extra = note.model_extra or {}
        for key, val in extra.items():
            metadata[key] = val

        return frontmatter.Post(note.body, **metadata)

    def _atomic_write(self, target: Path, content: str) -> None:
        """Write content atomically: tmp file → fsync → rename."""
        target.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp_path = tempfile.mkstemp(
            dir=str(target.parent), suffix=".tmp", prefix=".saints_"
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                f.write(content)
                f.flush()
                os.fsync(f.fileno())
            os.rename(tmp_path, str(target))
        except Exception:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
            raise

    def _parse_datetime(self, raw: object) -> datetime:
        """Parse a datetime from frontmatter (string or datetime)."""
        if isinstance(raw, datetime):
            return raw
        if isinstance(raw, str):
            return datetime.fromisoformat(raw)
        return datetime.now()
