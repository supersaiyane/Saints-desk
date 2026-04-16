"""Attachments REST API router."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, UploadFile
from fastapi.responses import FileResponse

from saints_desk.core.attachments import AttachmentsService

router = APIRouter(prefix="/attachments", tags=["attachments"])

_attachments_service: AttachmentsService | None = None


def set_service(service: AttachmentsService) -> None:
    global _attachments_service  # noqa: PLW0603
    _attachments_service = service


def _svc() -> AttachmentsService:
    if _attachments_service is None:
        msg = "AttachmentsService not initialized"
        raise RuntimeError(msg)
    return _attachments_service


@router.post("")
async def upload(file: UploadFile) -> dict[str, str]:
    data = await file.read()
    mime = file.content_type or "application/octet-stream"
    try:
        path = await _svc().store(data, mime)
        return {"path": path}
    except ValueError as e:
        raise HTTPException(status_code=413, detail=str(e)) from None


@router.get("/{path:path}")
async def serve_attachment(path: str) -> FileResponse:
    try:
        abs_path = await _svc().resolve(path)
        return FileResponse(abs_path)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Attachment not found") from None
    except ValueError:
        raise HTTPException(status_code=403, detail="Invalid path") from None
