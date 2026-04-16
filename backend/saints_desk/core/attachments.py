"""Attachments service — store and serve uploaded files."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from pathlib import Path

import structlog

from saints_desk.models.errors import AttachmentTooLargeError

logger = structlog.get_logger()

MIME_TO_EXT: dict[str, str] = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/svg+xml": ".svg",
    "application/pdf": ".pdf",
}

MAX_SIZE = 10 * 1024 * 1024  # 10 MB


class AttachmentsService:
    """Store and resolve attachments."""

    def __init__(self, data_dir: Path) -> None:
        self._data_dir = data_dir

    async def store(self, data: bytes, mime: str) -> str:
        """Store an attachment and return the relative path."""
        if len(data) > MAX_SIZE:
            raise AttachmentTooLargeError(len(data), MAX_SIZE)

        ext = MIME_TO_EXT.get(mime, ".bin")
        now = datetime.now(tz=UTC)
        rel_dir = Path("attachments") / now.strftime("%Y") / now.strftime("%m")
        abs_dir = self._data_dir / rel_dir
        abs_dir.mkdir(parents=True, exist_ok=True)

        filename = f"{uuid.uuid4()}{ext}"
        abs_path = abs_dir / filename
        abs_path.write_bytes(data)

        rel_path = str(rel_dir / filename)
        logger.info("attachment_stored", path=rel_path, size=len(data))
        return rel_path

    async def resolve(self, relative_path: str) -> Path:
        """Resolve a relative attachment path to absolute. Validates it's within attachments/."""
        abs_path = (self._data_dir / relative_path).resolve()
        attachments_root = (self._data_dir / "attachments").resolve()

        if not str(abs_path).startswith(str(attachments_root)):
            msg = "Path traversal attempt"
            raise ValueError(msg)

        if not abs_path.exists():
            msg = f"Attachment not found: {relative_path}"
            raise FileNotFoundError(msg)

        return abs_path
