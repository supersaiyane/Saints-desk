# CodeMap — Saint's Desk

> Living map of the codebase. Updated after every phase.

## Status
v0.1 complete — all 7 phases shipped.

## Module inventory

### backend/saints_desk/storage/
- **markdown_store.py** — `MarkdownStore`: atomic read/write of markdown+frontmatter files. ULIDs, slugified filenames, extra frontmatter round-trip.
- **indexer.py** — `Indexer`: SQLite FTS5 index. `upsert`, `remove`, `get_by_id/path`, `list_notes`, `search`, `reindex_all`, `count`.
- **file_watcher.py** — `FileWatcher`: watchdog-based observer for `.md` file changes.
- **git_ops.py** — `auto_commit()`, `init_repo()`: debounced git auto-commit.

### backend/saints_desk/core/
- **notes.py** — `NotesService`: create, get, update, delete, list_notes, search, append.
- **dashboard.py** — `DashboardService`: command_center, today/week auto-create, projects_summary, ideas_inbox.
- **attachments.py** — `AttachmentsService`: store (10MB limit), resolve (path traversal guard).
- **scaffold.py** — `scaffold_if_empty()`: 7 sections + 7 welcome notes on first run.

### backend/saints_desk/api/
- **notes.py** — REST: `GET/POST /notes`, `GET/PATCH/DELETE /notes/{id}`, `POST /notes/{id}/append`, `GET /notes/search`
- **dashboard.py** — REST: `GET /dashboard`, `/dashboard/today`, `/dashboard/week`, `/dashboard/projects`
- **attachments.py** — REST: `POST /attachments`, `GET /attachments/{path}`
- **events.py** — `GET /events` (SSE)

### backend/saints_desk/mcp/
- **server.py** — `create_mcp_server()`, `run_mcp_stdio()`: MCP stdio server.
- **tools_v01.py** — 10 tools: note_list/get/create/update/append/delete/search, dashboard_command_center/today/week.

### backend/saints_desk/models/
- **note.py** — `Note`, `Section`, `SearchHit`, `ProjectSummary`, `CommandCenterSnapshot`
- **errors.py** — `AppError`, `NoteNotFoundError`, `SectionInvalidError`, `ConfirmationRequiredError`

### backend/saints_desk/
- **config.py** — `Config`, `load_config()`
- **logging_setup.py** — `setup_logging()` via structlog
- **server.py** — FastAPI factory with lifespan, CORS, all routers, file watcher
- **cli.py** — Click CLI: `serve`, `doctor`

### src/ (frontend)
- **App.tsx** — Main layout: sidebar + topbar + editor + modals
- **api/client.ts** — HTTP client with typed interfaces
- **stores/notes.ts** — Zustand store: dashboard, CRUD, dirty tracking
- **components/Sidebar.tsx** — 7-section sidebar with expandable note lists
- **components/TopBar.tsx** — Top bar with unsaved indicator
- **components/Editor/index.tsx** — Tiptap editor with markdown round-trip
- **components/Editor/extensions.ts** — Tiptap extension configuration
- **components/Editor/MarkdownSerializer.ts** — Tiptap JSON → markdown
- **components/Editor/SlashMenu.tsx** — Slash command menu (10 block types)
- **components/QuickCapture.tsx** — Cmd+Shift+N instant idea capture
- **components/CommandPalette.tsx** — Cmd+K fuzzy search + commands

## Public APIs

### REST (15 endpoints)
`GET /healthz`, `GET/POST /notes`, `GET/PATCH/DELETE /notes/{id}`, `POST /notes/{id}/append`, `GET /notes/search`, `GET /dashboard`, `GET /dashboard/today`, `GET /dashboard/week`, `GET /dashboard/projects`, `POST /attachments`, `GET /attachments/{path}`, `GET /events`

### MCP (10 tools)
`note_list`, `note_get`, `note_create`, `note_update`, `note_append`, `note_delete`, `note_search`, `dashboard_command_center`, `dashboard_today`, `dashboard_week`
