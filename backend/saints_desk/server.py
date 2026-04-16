"""FastAPI application factory."""

from __future__ import annotations

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from saints_desk import __version__
from saints_desk.api import attachments as attachments_api
from saints_desk.api import dashboard as dashboard_api
from saints_desk.api import events as events_api
from saints_desk.api import notes as notes_api
from saints_desk.config import load_config
from saints_desk.core.attachments import AttachmentsService
from saints_desk.core.dashboard import DashboardService
from saints_desk.core.notes import NotesService
from saints_desk.core.scaffold import scaffold_if_empty
from saints_desk.logging_setup import setup_logging
from saints_desk.models.errors import (
    AppError,
    AttachmentTooLargeError,
    ConfirmationRequiredError,
    NoteNotFoundError,
    SectionInvalidError,
    ValidationError,
)
from saints_desk.storage.file_watcher import FileWatcher
from saints_desk.storage.indexer import Indexer
from saints_desk.storage.markdown_store import MarkdownStore


def create_app(data_dir: Path | None = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    config = load_config()
    if data_dir is not None:
        config = config.model_copy(update={"data_dir": data_dir})

    setup_logging(config.log_level)

    store = MarkdownStore(config.data_dir)
    indexer = Indexer(config.index_path)
    notes_service = NotesService(store, indexer, config=config)
    dashboard_service = DashboardService(notes_service)
    attachments_service = AttachmentsService(config.data_dir)

    watcher: FileWatcher | None = None

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
        nonlocal watcher
        indexer.open()
        store.ensure_sections()
        scaffold_if_empty(store, indexer)

        # Reindex existing notes
        all_notes = store.read_all()
        for note in all_notes:
            path = store.find_note_path(note.id)
            if path:
                indexer.upsert(note, path)

        def on_file_change(path: Path, event_type: str) -> None:
            if event_type == "deleted":
                row = indexer.get_by_path(str(path))
                if row:
                    indexer.remove(str(row["id"]))
                    events_api.push_event("note_deleted", note_id=str(row["id"]), path=str(path))
            else:
                try:
                    note = store.read_note(path)
                    indexer.upsert(note, path)
                    events_api.push_event("note_updated", note_id=note.id, path=str(path))
                except Exception:
                    pass

        watcher = FileWatcher(config.data_dir, on_file_change)
        watcher.start()

        yield

        if watcher:
            watcher.stop()
        indexer.close()

    app = FastAPI(
        title="Saint's Desk",
        version=__version__,
        docs_url="/docs",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Structured error handlers per §11
    @app.exception_handler(NoteNotFoundError)
    async def _note_not_found(_req: Request, exc: NoteNotFoundError) -> JSONResponse:
        return JSONResponse(
            status_code=404,
            content=AppError(code=exc.code, message=str(exc)).model_dump(),
        )

    @app.exception_handler(SectionInvalidError)
    async def _section_invalid(_req: Request, exc: SectionInvalidError) -> JSONResponse:
        return JSONResponse(
            status_code=400,
            content=AppError(code=exc.code, message=str(exc)).model_dump(),
        )

    @app.exception_handler(ConfirmationRequiredError)
    async def _confirmation_required(_req: Request, exc: ConfirmationRequiredError) -> JSONResponse:
        return JSONResponse(
            status_code=409,
            content=AppError(
                code=exc.code, message=str(exc),
                next_step="Set confirm=true to proceed", retriable=True,
            ).model_dump(),
        )

    @app.exception_handler(ValidationError)
    async def _validation_error(_req: Request, exc: ValidationError) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content=AppError(code=exc.code, message=str(exc)).model_dump(),
        )

    @app.exception_handler(AttachmentTooLargeError)
    async def _attachment_too_large(_req: Request, exc: AttachmentTooLargeError) -> JSONResponse:
        return JSONResponse(
            status_code=413,
            content=AppError(code=exc.code, message=str(exc)).model_dump(),
        )

    # Wire services to routers
    notes_api.set_service(notes_service)
    dashboard_api.set_service(dashboard_service)
    attachments_api.set_service(attachments_service)

    # Register routers
    app.include_router(notes_api.router)
    app.include_router(dashboard_api.router)
    app.include_router(attachments_api.router)
    app.include_router(events_api.router)

    @app.get("/healthz")
    async def healthz() -> dict[str, object]:
        return {
            "ok": True,
            "version": __version__,
            "notes_count": indexer.count(),
            "index_version": 1,
        }

    @app.get("/sections")
    async def list_sections() -> list[dict[str, object]]:
        """List all sections (built-in + custom)."""
        from saints_desk.models.note import BUILTIN_SECTIONS

        sections: list[dict[str, object]] = []
        for d in sorted(config.data_dir.iterdir()):
            if d.is_dir() and not d.name.startswith(".") and d.name != "attachments":
                note_count = len(list(d.glob("*.md")))
                sections.append({
                    "key": d.name,
                    "label": d.name.replace("-", " ").replace("_", " ").title(),
                    "builtin": d.name in BUILTIN_SECTIONS,
                    "count": note_count,
                })
        return sections

    @app.post("/sections", status_code=201, response_model=None)
    async def create_section(data: dict[str, str]) -> dict[str, object] | JSONResponse:
        """Create a new custom section (folder)."""
        name = data.get("name", "").lower().strip().replace(" ", "-")
        if not name or not all(c.isalnum() or c in ("-", "_") for c in name):
            return JSONResponse(
                status_code=400,
                content={"code": "VALIDATION_ERROR", "message": "Invalid section name"},
            )
        section_dir = config.data_dir / name
        section_dir.mkdir(parents=True, exist_ok=True)
        return {"key": name, "label": name.replace("-", " ").title(), "builtin": False, "count": 0}

    return app
