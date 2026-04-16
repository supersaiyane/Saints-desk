"""Tests for MarkdownStore — atomic write, read, round-trip."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path

import pytest

from saints_desk.models.note import Note, Section
from saints_desk.storage.markdown_store import MarkdownStore


@pytest.fixture
def store(tmp_path: Path) -> MarkdownStore:
    return MarkdownStore(tmp_path)


@pytest.fixture
def sample_note(store: MarkdownStore) -> Note:
    return Note(
        id=store.generate_id(),
        title="Test Note",
        section=Section.PROJECTS,
        tags=["python", "testing"],
        status="active",
        created_at=datetime.now(tz=UTC),
        updated_at=datetime.now(tz=UTC),
        body="# Hello\n\nThis is a test note.\n\n- [ ] Item 1\n- [x] Item 2",
    )


def test_write_and_read_roundtrip(store: MarkdownStore, sample_note: Note) -> None:
    path = store.write_note(sample_note)
    assert path.exists()

    read_back = store.read_note(path)
    assert read_back.id == sample_note.id
    assert read_back.title == sample_note.title
    assert read_back.section == sample_note.section
    assert read_back.tags == sample_note.tags
    assert read_back.status == sample_note.status
    assert read_back.body == sample_note.body
    assert read_back.pinned == sample_note.pinned
    assert read_back.archived == sample_note.archived


def test_atomic_write_creates_file(store: MarkdownStore, sample_note: Note) -> None:
    path = store.write_note(sample_note)
    assert path.exists()
    content = path.read_text(encoding="utf-8")
    assert "Test Note" in content
    assert "python" in content


def test_ensure_sections(store: MarkdownStore) -> None:
    store.ensure_sections()
    for section in Section:
        assert store.section_dir(section).is_dir()
    assert (store.data_dir / "attachments").is_dir()
    assert (store.data_dir / ".saintsdesk").is_dir()


def test_read_all(store: MarkdownStore) -> None:
    store.ensure_sections()
    now = datetime.now(tz=UTC)

    for i in range(3):
        note = Note(
            id=store.generate_id(),
            title=f"Project {i}",
            section=Section.PROJECTS,
            created_at=now,
            updated_at=now,
            body=f"Body {i}",
        )
        store.write_note(note)

    notes = store.read_all(Section.PROJECTS)
    assert len(notes) == 3


def test_read_all_empty(store: MarkdownStore) -> None:
    store.ensure_sections()
    notes = store.read_all()
    assert notes == []


def test_delete_note(store: MarkdownStore, sample_note: Note) -> None:
    path = store.write_note(sample_note)
    assert path.exists()
    store.delete_note(path)
    assert not path.exists()


def test_find_note_path(store: MarkdownStore, sample_note: Note) -> None:
    store.write_note(sample_note)
    found = store.find_note_path(sample_note.id)
    assert found is not None
    assert found.exists()


def test_find_note_path_not_found(store: MarkdownStore) -> None:
    store.ensure_sections()
    assert store.find_note_path("nonexistent") is None


def test_unicode_title(store: MarkdownStore) -> None:
    note = Note(
        id=store.generate_id(),
        title="Hello 世界 🌍",
        section=Section.IDEAS,
        created_at=datetime.now(tz=UTC),
        updated_at=datetime.now(tz=UTC),
        body="Unicode content: 日本語テスト",
    )
    path = store.write_note(note)
    read_back = store.read_note(path)
    assert read_back.title == "Hello 世界 🌍"
    assert read_back.body == "Unicode content: 日本語テスト"


def test_extra_frontmatter_preserved(store: MarkdownStore) -> None:
    note = Note(
        id=store.generate_id(),
        title="Custom Fields",
        section=Section.METRICS,
        created_at=datetime.now(tz=UTC),
        updated_at=datetime.now(tz=UTC),
        body="",
        metric_name="subscribers",
        metric_target=10000,
    )
    path = store.write_note(note)
    read_back = store.read_note(path)
    assert read_back.model_extra is not None
    assert read_back.model_extra.get("metric_name") == "subscribers"
    assert read_back.model_extra.get("metric_target") == 10000


def test_today_filename(store: MarkdownStore) -> None:
    now = datetime.now(tz=UTC)
    note = Note(
        id=store.generate_id(),
        title=now.strftime("%Y-%m-%d"),
        section=Section.TODAY,
        created_at=now,
        updated_at=now,
        body="",
    )
    path = store.write_note(note)
    assert path.name == f"{now.strftime('%Y-%m-%d')}.md"
