# CodeMap — Saint's Desk

> Living map of the codebase. Updated after every phase.

## Status
Phase 1 complete — storage, index, file watcher, scaffolding.

## Module inventory

### backend/saints_desk/storage/
- **markdown_store.py** — `MarkdownStore`: atomic read/write of markdown+frontmatter files. Generates ULIDs, derives filenames per section, round-trips extra frontmatter.
- **indexer.py** — `Indexer`: SQLite FTS5 index. Schema: `notes`, `notes_fts`, `tags` tables. Methods: `upsert`, `remove`, `get_by_id`, `get_by_path`, `list_notes`, `search`, `reindex_all`, `count`.
- **file_watcher.py** — `FileWatcher`: watchdog-based observer for `.md` file changes. Callbacks on create/modify/delete.
- **git_ops.py** — stub (Phase 7)

### backend/saints_desk/core/
- **scaffold.py** — `scaffold_if_empty()`: creates 7 section dirs + 7 welcome notes on first run. Indexes all created notes.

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

## Public APIs
(REST endpoints and MCP tools will be listed here as they ship in Phase 2+3.)
