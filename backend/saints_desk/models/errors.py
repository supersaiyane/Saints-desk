"""Error types for Saint's Desk."""

from __future__ import annotations

from pydantic import BaseModel


class AppError(BaseModel):
    """Structured error response."""

    code: str
    message: str
    next_step: str | None = None
    retriable: bool = False


class NoteNotFoundError(Exception):
    """Raised when a note is not found."""

    def __init__(self, note_id: str) -> None:
        self.note_id = note_id
        super().__init__(f"No note with id {note_id} exists")


class SectionInvalidError(Exception):
    """Raised when an invalid section is specified."""

    def __init__(self, section: str) -> None:
        self.section = section
        super().__init__(f"Invalid section: {section}")


class ConfirmationRequiredError(Exception):
    """Raised when a destructive operation needs confirmation."""

    def __init__(self, action: str) -> None:
        self.action = action
        super().__init__(f"Confirmation required for: {action}")
