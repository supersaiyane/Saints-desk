"""Tests for the SQLite Indexer."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path

import pytest

from saints_desk.models.note import Note, Section
from saints_desk.storage.indexer import Indexer


@pytest.fixture
def indexer(tmp_path: Path) -> Indexer:
    db = Indexer(tmp_path / "test.sqlite")
    db.open()
    yield db
    db.close()


@pytest.fixture
def sample_note() -> Note:
    return Note(
        id="01TEST123",
        title="Test Note",
        section=Section.PROJECTS,
        tags=["python", "testing"],
        status="active",
        created_at=datetime.now(tz=UTC),
        updated_at=datetime.now(tz=UTC),
        body="This is a test note about Python testing.",
    )


def test_upsert_and_get(indexer: Indexer, sample_note: Note) -> None:
    indexer.upsert(sample_note, Path("/fake/projects/test-note.md"))
    row = indexer.get_by_id("01TEST123")
    assert row is not None
    assert row["title"] == "Test Note"
    assert row["section"] == "projects"


def test_get_nonexistent(indexer: Indexer) -> None:
    assert indexer.get_by_id("nonexistent") is None


def test_get_by_path(indexer: Indexer, sample_note: Note) -> None:
    indexer.upsert(sample_note, Path("/fake/projects/test-note.md"))
    row = indexer.get_by_path("/fake/projects/test-note.md")
    assert row is not None
    assert row["id"] == "01TEST123"


def test_remove(indexer: Indexer, sample_note: Note) -> None:
    indexer.upsert(sample_note, Path("/fake/projects/test-note.md"))
    indexer.remove("01TEST123")
    assert indexer.get_by_id("01TEST123") is None


def test_list_notes(indexer: Indexer) -> None:
    now = datetime.now(tz=UTC)
    for i in range(5):
        note = Note(
            id=f"01TEST{i:03d}",
            title=f"Note {i}",
            section=Section.PROJECTS,
            created_at=now,
            updated_at=now,
            body=f"Body {i}",
        )
        indexer.upsert(note, Path(f"/fake/projects/note-{i}.md"))

    rows = indexer.list_notes(section="projects")
    assert len(rows) == 5


def test_list_notes_with_limit(indexer: Indexer) -> None:
    now = datetime.now(tz=UTC)
    for i in range(5):
        note = Note(
            id=f"01TEST{i:03d}",
            title=f"Note {i}",
            section=Section.PROJECTS,
            created_at=now,
            updated_at=now,
            body=f"Body {i}",
        )
        indexer.upsert(note, Path(f"/fake/projects/note-{i}.md"))

    rows = indexer.list_notes(limit=3)
    assert len(rows) == 3


def test_list_excludes_archived(indexer: Indexer) -> None:
    now = datetime.now(tz=UTC)
    note = Note(
        id="01ARCHIVED",
        title="Archived Note",
        section=Section.PROJECTS,
        archived=True,
        created_at=now,
        updated_at=now,
        body="",
    )
    indexer.upsert(note, Path("/fake/projects/archived.md"))

    rows = indexer.list_notes(section="projects", archived=False)
    assert len(rows) == 0

    rows = indexer.list_notes(section="projects", archived=True)
    assert len(rows) == 1


def test_search(indexer: Indexer, sample_note: Note) -> None:
    indexer.upsert(sample_note, Path("/fake/projects/test-note.md"))
    results = indexer.search("Python testing")
    assert len(results) >= 1
    assert results[0].note.id == "01TEST123"


def test_search_no_results(indexer: Indexer) -> None:
    results = indexer.search("nonexistent query xyz")
    assert results == []


def test_reindex_all(indexer: Indexer) -> None:
    now = datetime.now(tz=UTC)
    notes = []
    for i in range(3):
        note = Note(
            id=f"01REINDEX{i}",
            title=f"Reindex {i}",
            section=Section.IDEAS,
            created_at=now,
            updated_at=now,
            body=f"Content {i}",
        )
        notes.append((note, Path(f"/fake/ideas/reindex-{i}.md")))

    indexer.reindex_all(notes)
    assert indexer.count() == 3
    assert indexer.count("ideas") == 3


def test_count(indexer: Indexer) -> None:
    assert indexer.count() == 0


def test_upsert_updates_existing(indexer: Indexer, sample_note: Note) -> None:
    indexer.upsert(sample_note, Path("/fake/projects/test-note.md"))
    updated = Note(
        id=sample_note.id,
        title="Updated Title",
        section=Section.PROJECTS,
        tags=["updated"],
        created_at=sample_note.created_at,
        updated_at=datetime.now(tz=UTC),
        body="Updated body",
    )
    indexer.upsert(updated, Path("/fake/projects/test-note.md"))

    row = indexer.get_by_id(sample_note.id)
    assert row is not None
    assert row["title"] == "Updated Title"
    assert row["body"] == "Updated body"
    assert indexer.count() == 1
