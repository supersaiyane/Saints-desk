# CodeMap — Saint's Desk

> Living map of the codebase. Updated after every phase.

## Status
v0.1 shipped + post-launch polish (§8 addendum, custom categories, bug fixes).

## Module inventory

### backend/saints_desk/storage/
- **markdown_store.py** — `MarkdownStore`: atomic read/write of markdown+frontmatter files. ULIDs, slugified filenames, extra frontmatter round-trip. Scans all directories (built-in + custom categories).
- **indexer.py** — `Indexer`: SQLite FTS5 index. `upsert`, `remove`, `get_by_id/path`, `list_notes`, `search` (with FTS5 query escaping), `reindex_all`, `count`.
- **file_watcher.py** — `FileWatcher`: watchdog-based observer for `.md` file changes.
- **git_ops.py** — `auto_commit()` (60s debounce), `init_repo()`: optional git auto-commit, wired into NotesService.

### backend/saints_desk/core/
- **notes.py** — `NotesService`: create (supports custom sections), get, update, delete, list_notes, search, append. Git auto-commit gated on `config.git_auto_commit`.
- **dashboard.py** — `DashboardService`: command_center, today/week auto-create, projects_summary, ideas_inbox.
- **attachments.py** — `AttachmentsService`: store (10MB limit, `AttachmentTooLargeError`), resolve (path traversal guard).
- **scaffold.py** — `scaffold_if_empty()`: 7 built-in sections + 7 welcome notes on first run.

### backend/saints_desk/api/
- **notes.py** — REST: `GET/POST /notes`, `GET/PATCH/DELETE /notes/{id}`, `POST /notes/{id}/append`, `GET /notes/search`
- **dashboard.py** — REST: `GET /dashboard`, `/dashboard/today`, `/dashboard/week`, `/dashboard/projects`
- **attachments.py** — REST: `POST /attachments`, `GET /attachments/{path}`
- **events.py** — `GET /events` (SSE stream for real-time file change notifications)

### backend/saints_desk/mcp/
- **server.py** — `create_mcp_server()`, `run_mcp_stdio()`: MCP stdio server. Logs to stderr to avoid JSON-RPC corruption.
- **tools_v01.py** — 10 tools: note_list/get/create/update/append/delete/search, dashboard_command_center/today/week.

### backend/saints_desk/models/
- **note.py** — `Note` (section is `str`, not enum — supports custom categories), `Section` (StrEnum for built-in 7), `BUILTIN_SECTIONS`, `SearchHit`, `ProjectSummary`, `CommandCenterSnapshot`
- **errors.py** — Full error taxonomy per §11: `AppError`, `NoteNotFoundError`, `SectionInvalidError`, `ConfirmationRequiredError`, `ValidationError`, `FileConflictError`, `AttachmentTooLargeError`

### backend/saints_desk/
- **config.py** — `Config`, `load_config()`
- **logging_setup.py** — `setup_logging(stderr_only)` via structlog. JSON mode via `SAINTSDESK_LOG_JSON=1`. Redaction processor for sensitive keys.
- **server.py** — FastAPI factory with lifespan, CORS, structured exception handlers (§11), all routers, file watcher, `GET/POST /sections` for custom categories.
- **cli.py** — Click CLI: `serve` (REST + MCP modes), `doctor` (health check)

### src/ (frontend — three-pane Apple Notes layout)
- **App.tsx** — Three-pane layout: SectionsPane + NoteList + Editor. Global keyboard shortcuts, modals.
- **api/client.ts** — Typed HTTP client with retry logic. Endpoints: notes CRUD, dashboard, search, sections, attachments.
- **stores/notes.ts** — Zustand store: dashboard, CRUD, dirty tracking, delete, close note.

#### Components:
- **SectionsPane.tsx** — Left pane (220px): dynamic section list from `GET /sections`, All Notes/Pinned/Archived virtual buckets, "Create Category" modal with FolderPlus icon.
- **NoteList.tsx** — Middle pane (300px): time-grouped notes (Today/Yesterday/7d/30d/Monthly), filter input, inline quick-create (+ button → type title → Enter).
- **TopBar.tsx** — Breadcrumb, Save/Saved button, Delete (archive) with confirmation modal, Close note (X), Search shortcut (Cmd+K).
- **Editor/index.tsx** — Tiptap editor with markdown round-trip, title display, tag chips, toolbar, bubble menu, slash menu, status footer.
- **Editor/Toolbar.tsx** — Persistent 5-group toolbar: block type dropdown, text color picker (9 colors), highlight picker, alignment (L/C/R), quick inserts (table grid picker 10x10, image, link, code, hr), table controls (add/delete row/column), undo/redo.
- **Editor/SelectionPopup.tsx** — Bubble menu on text selection: Bold/Italic/Underline/Strikethrough/Code/Link/Highlight.
- **Editor/extensions.ts** — Tiptap config: StarterKit, TaskList, Table (resizable), Image, Link, CodeBlockLowlight, Placeholder, Underline, TextStyle, Color, Highlight (multicolor), TextAlign.
- **Editor/MarkdownSerializer.ts** — Tiptap JSON → canonical markdown.
- **Editor/SlashMenu.tsx** — `/` trigger, 10 block types, keyboard navigable.
- **QuickCapture.tsx** — Cmd+Shift+N modal → instant idea to Ideas section.
- **CommandPalette.tsx** — Cmd+K: real FTS5 search across all notes + commands.

## Public APIs

### REST (17 endpoints)
`GET /healthz`, `GET/POST /notes`, `GET/PATCH/DELETE /notes/{id}`, `POST /notes/{id}/append`, `GET /notes/search`, `GET /dashboard`, `GET /dashboard/today`, `GET /dashboard/week`, `GET /dashboard/projects`, `POST /attachments`, `GET /attachments/{path}`, `GET /events`, `GET /sections`, `POST /sections`

### MCP (10 tools)
`note_list`, `note_get`, `note_create`, `note_update`, `note_append`, `note_delete`, `note_search`, `dashboard_command_center`, `dashboard_today`, `dashboard_week`
