"""Notes REST API router."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from saints_desk.core.notes import NotesService
from saints_desk.models.errors import ConfirmationRequiredError, NoteNotFoundError
from saints_desk.models.note import Note, SearchHit

router = APIRouter(prefix="/notes", tags=["notes"])

# Will be set by server.py during app startup
_notes_service: NotesService | None = None


def set_service(service: NotesService) -> None:
    global _notes_service  # noqa: PLW0603
    _notes_service = service


def _svc() -> NotesService:
    if _notes_service is None:
        msg = "NotesService not initialized"
        raise RuntimeError(msg)
    return _notes_service


class CreateNoteRequest(BaseModel):
    section: str
    title: str
    body: str = ""
    tags: list[str] = []
    status: str | None = None


class UpdateNoteRequest(BaseModel):
    body: str | None = None
    title: str | None = None
    tags: list[str] | None = None
    status: str | None = None
    pinned: bool | None = None
    extra_frontmatter: dict[str, object] | None = None


class AppendRequest(BaseModel):
    content: str


class NotePreview(BaseModel):
    id: str
    title: str
    section: str
    preview: str
    tags: list[str]
    updated_at: str


class DeleteResponse(BaseModel):
    ok: bool
    id: str
    deleted: str


@router.get("")
async def list_notes(
    section: str | None = None,
    archived: bool = False,
    limit: int = Query(default=50, le=200),
    offset: int = 0,
    order_by: str = "updated_at",
    order: str = "DESC",
) -> list[NotePreview]:
    notes = await _svc().list_notes(
        section=section, archived=archived, limit=limit, offset=offset,
        order_by=order_by, order=order,
    )
    return [
        NotePreview(
            id=n.id,
            title=n.title,
            section=n.section.value,
            preview=n.body[:200] if n.body else "",
            tags=n.tags,
            updated_at=n.updated_at.isoformat(),
        )
        for n in notes
    ]


@router.post("", status_code=201)
async def create_note(req: CreateNoteRequest) -> Note:
    return await _svc().create(
        section=req.section, title=req.title, body=req.body,
        tags=req.tags, status=req.status,
    )


@router.get("/search")
async def search_notes(
    q: str,
    section: str | None = None,
    limit: int = Query(default=20, le=100),
) -> list[SearchHit]:
    return await _svc().search(q, section=section, limit=limit)


@router.get("/{note_id}")
async def get_note(note_id: str) -> Note:
    try:
        return await _svc().get(note_id)
    except NoteNotFoundError:
        raise HTTPException(status_code=404, detail=f"Note {note_id} not found") from None


@router.patch("/{note_id}")
async def update_note(note_id: str, req: UpdateNoteRequest) -> Note:
    try:
        return await _svc().update(
            note_id, body=req.body, title=req.title, tags=req.tags,
            status=req.status, pinned=req.pinned,
            extra_frontmatter=req.extra_frontmatter,
        )
    except NoteNotFoundError:
        raise HTTPException(status_code=404, detail=f"Note {note_id} not found") from None


@router.delete("/{note_id}")
async def delete_note(
    note_id: str,
    hard: bool = False,
    confirm: bool = False,
) -> DeleteResponse:
    try:
        result = await _svc().delete(note_id, hard=hard, confirm=confirm)
        return DeleteResponse(ok=True, id=note_id, deleted=result)
    except NoteNotFoundError:
        raise HTTPException(status_code=404, detail=f"Note {note_id} not found") from None
    except ConfirmationRequiredError:
        raise HTTPException(
            status_code=409,
            detail={"code": "CONFIRMATION_REQUIRED", "message": "Set confirm=true for hard delete"},
        ) from None


@router.post("/{note_id}/append")
async def append_to_note(note_id: str, req: AppendRequest) -> dict[str, object]:
    try:
        await _svc().append(note_id, req.content)
        return {"ok": True, "id": note_id}
    except NoteNotFoundError:
        raise HTTPException(status_code=404, detail=f"Note {note_id} not found") from None
