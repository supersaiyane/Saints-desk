# CodeMap — Saint's Desk

> Living map of the codebase. Updated after every phase.

## Status
Phase 2 complete — backend services and REST API.

## Module inventory

### backend/saints_desk/storage/
- **markdown_store.py** — `MarkdownStore`: atomic read/write of markdown+frontmatter files. Generates ULIDs, derives filenames per section, round-trips extra frontmatter.
- **indexer.py** — `Indexer`: SQLite FTS5 index. Schema: `notes`, `notes_fts`, `tags` tables. Methods: `upsert`, `remove`, `get_by_id`, `get_by_path`, `list_notes`, `search`, `reindex_all`, `count`.
- **file_watcher.py** — `FileWatcher`: watchdog-based observer for `.md` file changes. Callbacks on create/modify/delete.
- **git_ops.py** — stub (Phase 7)

### backend/saints_desk/core/
- **notes.py** — `NotesService`: CRUD, search, append. Shared by REST and MCP.
- **dashboard.py** — `DashboardService`: command center, today/week auto-create, project summaries.
- **attachments.py** — `AttachmentsService`: store (with size limit), resolve (with path traversal protection).
- **scaffold.py** — `scaffold_if_empty()`: creates 7 section dirs + 7 welcome notes on first run.

### backend/saints_desk/models/
- **note.py** — `Note`, `Section` (StrEnum), `SearchHit`, `ProjectSummary`, `CommandCenterSnapshot`
- **errors.py** — `AppError`, `NoteNotFoundError`, `SectionInvalidError`, `ConfirmationRequiredError`
- **dashboard.py** — re-exports from note.py

### backend/saints_desk/
- **config.py** — `Config` (Pydantic), `load_config()`
- **logging_setup.py** — `setup_logging()` via structlog
- **server.py** — FastAPI factory with `/healthz` endpoint
- **cli.py** — Click CLI: `serve`, `doctor`

### src/ (frontend)
- **App.tsx** — placeholder shell
- **api/client.ts** — HTTP client for backend
- **stores/notes.ts** — Zustand store

### backend/saints_desk/api/
- **notes.py** — `GET/POST /notes`, `GET/PATCH/DELETE /notes/{id}`, `POST /notes/{id}/append`, `GET /notes/search`
- **dashboard.py** — `GET /dashboard`, `GET /dashboard/today`, `GET /dashboard/week`, `GET /dashboard/projects`
- **attachments.py** — `POST /attachments`, `GET /attachments/{path}`
- **events.py** — `GET /events` (SSE stream for file changes)

## Public APIs

### REST Endpoints (v0.1)
- `GET /healthz` — health check
- `GET /notes` — list with filters
- `POST /notes` — create
- `GET /notes/{id}` — fetch
- `PATCH /notes/{id}` — partial update
- `DELETE /notes/{id}` — archive/delete
- `POST /notes/{id}/append` — append to body
- `GET /notes/search?q=...` — FTS search
- `GET /dashboard` — command center snapshot
- `GET /dashboard/today` — today's page
- `GET /dashboard/week` — this week's page
- `GET /dashboard/projects` — project summaries
- `POST /attachments` — upload
- `GET /attachments/{path}` — serve
- `GET /events` — SSE stream

### MCP Tools
(Will be listed as they ship in Phase 3.)
