"""Error types for Saint's Desk — full taxonomy per §11."""

from __future__ import annotations

from pydantic import BaseModel


class AppError(BaseModel):
    """Structured error response envelope."""

    code: str
    message: str
    next_step: str | None = None
    retriable: bool = False


# Error codes per §11
NOTE_NOT_FOUND = "NOTE_NOT_FOUND"
SECTION_INVALID = "SECTION_INVALID"
VALIDATION_ERROR = "VALIDATION_ERROR"
CONFIRMATION_REQUIRED = "CONFIRMATION_REQUIRED"
FILE_CONFLICT = "FILE_CONFLICT"
INDEX_OUT_OF_SYNC = "INDEX_OUT_OF_SYNC"
ATTACHMENT_TOO_LARGE = "ATTACHMENT_TOO_LARGE"
INTERNAL_ERROR = "INTERNAL_ERROR"


class NoteNotFoundError(Exception):
    """Raised when a note is not found."""

    code = NOTE_NOT_FOUND

    def __init__(self, note_id: str) -> None:
        self.note_id = note_id
        super().__init__(f"No note with id {note_id} exists")


class SectionInvalidError(Exception):
    """Raised when an invalid section is specified."""

    code = SECTION_INVALID

    def __init__(self, section: str) -> None:
        self.section = section
        super().__init__(f"Invalid section: {section}")


class ConfirmationRequiredError(Exception):
    """Raised when a destructive operation needs confirmation."""

    code = CONFIRMATION_REQUIRED

    def __init__(self, action: str) -> None:
        self.action = action
        super().__init__(f"Confirmation required for: {action}")


class ValidationError(Exception):
    """Raised on invalid input data."""

    code = VALIDATION_ERROR

    def __init__(self, detail: str) -> None:
        self.detail = detail
        super().__init__(detail)


class FileConflictError(Exception):
    """Raised when an external edit conflicts with an in-progress edit."""

    code = FILE_CONFLICT

    def __init__(self, path: str) -> None:
        self.path = path
        super().__init__(f"File conflict detected: {path}")


class AttachmentTooLargeError(Exception):
    """Raised when an attachment exceeds the size limit."""

    code = ATTACHMENT_TOO_LARGE

    def __init__(self, size: int, max_size: int) -> None:
        self.size = size
        self.max_size = max_size
        super().__init__(f"Attachment too large: {size} bytes (max {max_size})")
