"""Smoke test for models."""

from datetime import UTC, datetime

from saints_desk.models.note import Note, Section


def test_note_creation() -> None:
    note = Note(
        id="01HXYZ",
        title="Test Note",
        section=Section.PROJECTS,
        created_at=datetime.now(tz=UTC),
        updated_at=datetime.now(tz=UTC),
        body="Hello world",
    )
    assert note.title == "Test Note"
    assert note.section == Section.PROJECTS
    assert note.archived is False
