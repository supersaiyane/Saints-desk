# CLAUDE.md — Saint's Desk

> **Agent memory file for Claude Code.** Complete specification, architectural contract, and operating manual for building **Saint's Desk** — a local-first, single-user, AI-native notes and dashboard application.
>
> **Owner:** Gurpreet Singh
> **Project codename:** `saints-desk`
> **Pitch (one line):** A personal command center that feels as fluent to write in as iOS Notes, with a dashboard as structured as Notion (for our specific scope), and Claude as a first-class co-editor — all running locally on your own machine, on top of your own files.
> **Scope ladder:**
> - **v0.1 ships in two weekends.** Markdown tables, rich editor, 10 MCP tools, 7-section dashboard.
> - **v0.2 ships in two weekends after v0.1 has been used for ≥ 2 weeks.** Structured tables (typed columns, filters, sorts), backlinks, saved queries.
> - **v0.3+ is a horizon, not a plan.** Written but not committed. Reassessed after v0.2 ships + 4 weeks of use.
> **Quality bar:** production-grade, same rigor as the existing LinkedIn MCP and the OneNote MCP spec in this ecosystem.

---

## 0. How to use this document (for Claude Code)

This document is **binding**. Read it end-to-end before writing a single line of code. When a decision is under-specified, ask Gurpreet **once**, record the answer as a decision log entry (§20), and proceed.

**Order of operations:**

1. Read §1–§5 to internalize the mission and architecture.
2. Read §6 (Data Model), §7 (Rich Editor), §22 (Base Docs Protocol) — these are the three places where naive execution fails.
3. Read §10 (MCP Tool Catalog) — this is the public contract.
4. Execute the phase plan in §16. **Ship Phase 1 completely before touching Phase 2. Ship v0.1 completely before touching v0.2.**
5. Before marking any phase complete, verify every item in §18 (Acceptance Criteria) for that phase, and update `base_docs/` per §22.
6. When in doubt, choose the boring, well-trodden path. Saint's Desk runs on Gurpreet's laptop for years; clever code ages poorly.

**Non-negotiables** (full list in §15): never corrupt a markdown file, never auto-sync anything the user didn't ask for, never add features outside the current version's scope, never break the "plain markdown on disk" promise, never introduce a dependency on a hosted service, never start v0.2 work before v0.1 ships.

---

## 1. Mission & Context

### 1.1 What Saint's Desk is

A **local-first, single-user, AI-native notes and dashboard app** for Gurpreet's personal command center. It replaces the role that Notion or OneNote would have played for tracking:

- **Jogi Explains** (YouTube faceless channel)
- **Claude Code tooling** (wiki generator, MCP servers, monitor dashboard, 3D cinematic site)
- **LinkedIn presence & automation** (posts, newsletter, scheduling)
- **Observability whitepaper** (in-flight draft)
- **The PDF play** (product/lead-magnet decision pending)
- Ideas inbox, content calendar, weekly reviews, monthly metrics

### 1.2 What Saint's Desk is NOT — and honest scope vs. Notion

Saint's Desk is **not a Notion clone**. This distinction matters enough to write down so there's never ambiguity later.

**Notion's capabilities on tables and dashboards:**
- Database-as-table with typed columns (text, number, date, select, relation, formula, rollup)
- Multiple views over the same database: table, board, calendar, timeline, gallery
- Filters, sorts, grouping, column visibility per view
- Relations between databases (foreign keys), rollups, formulas
- Linked views that share data across pages

**Notion has ~500 engineers and ~8 years of iteration on this.**

**What Saint's Desk will match, by version:**

| Capability                                  | v0.1    | v0.2    | v0.3+ horizon    |
|---------------------------------------------|---------|---------|------------------|
| Rich markdown editor (iOS Notes-level feel) | ✅      | ✅      | ✅               |
| Markdown tables in editor                   | ✅      | ✅      | ✅               |
| Typed columns (text/number/date/select)     | ❌      | ✅      | ✅               |
| Single table view (filters, sorts)          | ❌      | ✅      | ✅               |
| Multiple views (board, calendar, gallery)   | ❌      | ❌      | *maybe*          |
| Database relations (foreign keys)           | ❌      | ❌      | *maybe*          |
| Formulas and rollups                        | ❌      | ❌      | *maybe*          |
| AI as first-class co-editor (MCP)           | ✅      | ✅      | ✅               |
| Offline-first, local-only                   | ✅      | ✅      | ✅               |
| Plain markdown on disk                      | ✅      | ✅      | ✅               |

**Translation:** Saint's Desk matches Notion on what actually matters for Gurpreet's workflow — notes, projects, dashboards, MCP — and explicitly does NOT try to match Notion on "database-as-spreadsheet" features beyond Level 2. If a workflow truly requires multi-view databases with formulas, the correct answer is "use the appropriate tool for that specific workflow", not "extend Saint's Desk to 500-engineer-year complexity."

### 1.3 Guiding principles

1. **Unified storage.** One data model: every page is a markdown note with YAML frontmatter. Dashboard views are filters/projections over the same notes. No separate "dashboard database" and "notes database."
2. **Plain files, forever.** Notes are markdown + frontmatter in a folder on disk. If Saint's Desk vanishes tomorrow, every file is readable and editable in any text editor. No lock-in.
3. **Local-first, always.** No network dependency for any core feature. Works offline. Sync is the user's responsibility via iCloud/Syncthing/git — Saint's Desk just watches the folder.
4. **AI as co-editor, not author.** Claude can read, create, update, append, search — via the MCP — at the user's explicit request. Saint's Desk itself never makes AI calls; all AI interaction is mediated by a Claude client the user controls.
5. **Boring tech, sharp edges.** Python backend, Tauri shell, Tiptap editor. All proven stacks. The cleverness is in the fit to Gurpreet's workflow, not in the tech choices.
6. **Scope discipline is a feature.** Every deferred feature is a conscious decision, documented, and respected. Scope creep is treated as a failure mode, not a virtue.

### 1.4 The two-weekend contracts

**v0.1 contract:** ~30–40 hours of focused work, over two weekends, producing a working desktop app for Mac.
- 7-section Command Center pre-scaffolded on first run
- Tauri desktop app with Tiptap rich editor
- Unified data model: markdown + frontmatter in `~/saintsdesk/`
- Python backend: FastAPI for REST + MCP server (stdio)
- 10 MCP tools covering CRUD + search + dashboard queries
- Full-text search (SQLite FTS5)
- Tag system, markdown tables, checkboxes, inline images
- Git auto-commit optional

**v0.2 contract:** ~25–35 hours over two weekends, **only started after v0.1 has been used daily for at least 2 weeks.**
- Structured table note type (typed columns, single view)
- Filters, sorts, column visibility
- Backlinks panel (reverse wikilinks)
- User-defined saved queries
- Settings UI
- 4 new MCP tools for structured-table operations (total 14)

Both contracts are time-boxed. If features don't fit, they drop to the next version — they do not expand the version's timeline.

---

## 2. Architecture

### 2.1 C4 — Context

```
┌──────────────────────────────────────────────────────────────┐
│                      Gurpreet (user)                          │
└──────────────────┬────────────────┬──────────────────────────┘
                   │                │
                   │ UI             │ natural language
                   ▼                ▼
         ┌──────────────────┐ ┌──────────────────┐
         │  Tauri Desktop   │ │  Claude Desktop/ │
         │  App (UI layer)  │ │  Claude Code     │
         └────────┬─────────┘ └─────────┬────────┘
                  │ HTTP (localhost)    │ MCP (stdio)
                  ▼                     ▼
         ┌─────────────────────────────────────┐
         │      Saint's Desk Backend           │
         │  ┌────────────┐  ┌──────────────┐   │
         │  │ REST API   │  │ MCP Server   │   │
         │  │ (FastAPI)  │  │              │   │
         │  └──────┬─────┘  └──────┬───────┘   │
         │         └───────┬───────┘            │
         │                 ▼                    │
         │         ┌───────────────┐            │
         │         │  Core Logic   │            │
         │         │  (Notes +     │            │
         │         │  Dashboard +  │            │
         │         │  Search +     │            │
         │         │  Tables[v0.2])│            │
         │         └───────┬───────┘            │
         │                 │                    │
         │       ┌─────────┼─────────┐          │
         │       ▼         ▼         ▼          │
         │  ┌────────┐ ┌───────┐ ┌───────┐      │
         │  │Markdown│ │SQLite │ │ Git   │      │
         │  │ files  │ │ index │ │ repo  │      │
         │  └────────┘ └───────┘ └───────┘      │
         └─────────────────────────────────────┘
                           │
                           ▼
                ~/saintsdesk/ (on disk)
                           │
                           ▼
                 iCloud Drive / Syncthing / git
                    (user's choice, optional)
                           │
                           ▼
                     iPhone (via iA Writer
                       or Obsidian Mobile)
```

### 2.2 Key data flows

**Flow A — User opens the app:**
1. Tauri shell launches, starts the Python backend as a subprocess on a random localhost port
2. Frontend connects to the REST API, fetches notebook structure
3. On first run: core logic detects empty `~/saintsdesk/`, scaffolds the 7-section Command Center + `base_docs/` (see §22)
4. User sees the sidebar populated, can immediately start writing

**Flow B — User types in the editor:**
1. Tiptap emits a change event (debounced to 500ms)
2. Frontend POSTs `PATCH /notes/{id}` with the updated markdown
3. Backend writes the markdown file to disk atomically
4. Backend updates the SQLite index (full-text, tags, frontmatter)
5. Optional: backend runs `git add {file} && git commit -m "update: {title}"` if auto-commit is enabled
6. Backend returns 200; frontend shows a brief "saved" indicator

**Flow C — Claude calls `note_search` via MCP:**
1. Claude Desktop sends `tools/call` over stdio
2. MCP server validates arguments against schema
3. MCP server calls the same core logic the REST API uses
4. Core logic queries SQLite FTS, returns ranked matches
5. MCP server formats as MCP `CallToolResult` with text content
6. Claude receives the results, reasons about them, responds to the user

**Flow D — External file change (user edited a note in VSCode):**
1. Backend's file watcher detects the change on disk
2. Core logic re-indexes the affected file in SQLite
3. Backend broadcasts a `note_updated` event over an SSE channel
4. Frontend receives the event, updates the sidebar and (if open) the editor

### 2.3 Why these components

- **Tauri over Electron.** ~10× smaller bundle, native performance, Rust backend, web frontend.
- **Python backend over Node.** Reuses Gurpreet's Python skill and the pattern from his LinkedIn MCP.
- **FastAPI + MCP sharing core logic.** Two transports, one truth. Divergence breeds bugs.
- **SQLite FTS5.** Battle-tested, in-process, zero ops, perfect for single-user search.
- **Markdown + frontmatter.** The one file format that survives every product transition.
- **Git optional.** Users who want version history get it free. Users who don't, don't care.

---

## 3. Technology Stack

### 3.1 Decisions locked in

| Layer          | Choice                    | Why                                                      |
|----------------|---------------------------|----------------------------------------------------------|
| Shell          | Tauri 2.x                 | Native feel, small bundle, active community              |
| Frontend       | React + TypeScript        | Tauri's default, Tiptap integrates cleanly               |
| Editor         | Tiptap 2.x                | Rich markdown-compatible editing, well-maintained        |
| Styling        | Tailwind CSS              | Fast iteration, no design-system debates                 |
| State mgmt     | Zustand                   | Lightweight, no Redux ceremony                           |
| Backend        | Python 3.11+              | Matches Gurpreet's existing MCP patterns                 |
| Web framework  | FastAPI                   | Async, Pydantic-native, auto-docs                        |
| MCP SDK        | `mcp` (Python)            | Official Anthropic SDK                                   |
| Data           | Markdown + YAML frontmatter | Plain text, portable, human-first                      |
| Index          | SQLite 3 + FTS5           | Zero-ops search                                          |
| Python tooling | `uv`                      | Modern, fast, deterministic                              |
| Lint/format    | `ruff`                    | Does both                                                |
| Type check     | `mypy --strict`           | Non-negotiable                                           |

### 3.2 Frontend dependencies (in `package.json`)

| Package                    | Purpose                                |
|----------------------------|----------------------------------------|
| `@tauri-apps/api`          | Tauri bridge                           |
| `react`, `react-dom`       | UI framework                           |
| `@tiptap/react`            | Tiptap React integration               |
| `@tiptap/starter-kit`      | Headings, lists, bold, italic, etc.    |
| `@tiptap/extension-task-list`, `@tiptap/extension-task-item` | Checkboxes |
| `@tiptap/extension-table`, `@tiptap/extension-table-row`, `@tiptap/extension-table-cell`, `@tiptap/extension-table-header` | Tables |
| `@tiptap/extension-image`  | Inline images                          |
| `@tiptap/extension-link`   | Links                                  |
| `@tiptap/extension-code-block-lowlight` | Code blocks with syntax highlighting |
| `@tiptap/extension-placeholder` | Editor placeholder text           |
| `tippy.js`                 | Slash menu popover                     |
| `zustand`                  | State management                       |
| `date-fns`                 | Date handling                          |
| `fuse.js`                  | Client-side fuzzy filter               |
| `cmdk`                     | Command palette (Cmd+K)                |
| `lucide-react`             | Icon set                               |

Dev deps: `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `postcss`, `autoprefixer`.

### 3.3 Backend dependencies (in `pyproject.toml`)

| Package              | Purpose                              |
|----------------------|--------------------------------------|
| `fastapi`            | REST API                             |
| `uvicorn`            | ASGI server                          |
| `mcp`                | MCP SDK                              |
| `pydantic`           | Models + validation                  |
| `pyyaml`             | YAML frontmatter                     |
| `python-frontmatter` | Markdown + frontmatter parsing       |
| `markdown-it-py`     | Markdown AST                         |
| `watchdog`           | File system watcher                  |
| `structlog`          | Structured logging                   |
| `click`              | CLI (`saintsdesk serve`, `doctor`)   |
| `sse-starlette`      | Server-sent events                   |
| `gitpython`          | Optional git auto-commit             |
| `python-ulid`        | ULID generation                      |

Dev deps: `pytest`, `pytest-asyncio`, `pytest-httpx`, `ruff`, `mypy`, `pre-commit`, `hypothesis` (property-based tests).

---

## 4. Data Model

### 4.1 One-sentence summary

**Every page is a markdown file with YAML frontmatter; the 7-section Command Center is just 7 folders; dashboard views are SQL queries against an index rebuilt from those files; in v0.2, "database" notes are just markdown files with typed frontmatter and a shared schema.**

### 4.2 On-disk layout

```
~/saintsdesk/
├── .saintsdesk/
│   ├── index.sqlite          ← generated; safe to delete, rebuilt from files
│   ├── config.yaml           ← user prefs
│   └── logs/
├── base_docs/                ← project memory for Claude Code (see §22)
│   ├── CodeMap.md
│   ├── features.md
│   ├── issues.md
│   ├── flags.md
│   └── ADR.md
├── .git/                     ← only if user enables git auto-commit
├── today/
│   └── 2026-04-16.md         ← auto-created daily
├── week/
│   └── 2026-W16.md
├── projects/
│   ├── jogi-explains.md
│   ├── linkedin-mcp.md
│   ├── wiki-generator.md
│   └── observability-whitepaper.md
├── ideas/
│   └── 2026-04-16T14-32-01.md
├── content/
│   └── 2026-04-17-yt-sre-copilots.md
├── metrics/
│   └── 2026-04.md
├── reference/
│   └── brand-kit.md
├── tables/                   ← v0.2: database-style notes
│   └── books-to-read/
│       ├── _schema.yaml      ← column definitions
│       └── 01HXYZ....md      ← one row per file
└── attachments/
    └── 2026/04/
        └── <uuid>.png        ← pasted images
```

The 7 top-level content folders map to the 7 Command Center sections. `tables/` is added in v0.2. `base_docs/` is for Claude Code's cross-session memory.

### 4.3 File format (v0.1)

Every note is a single markdown file with YAML frontmatter:

```markdown
---
id: 01HXYZ...                 # ULID, generated on creation, never changes
title: Jogi Explains
section: projects             # matches folder name
tags: [youtube, hinglish, content]
status: active                # active | paused | shipping | idle (optional)
created_at: 2026-04-16T10:00:00Z
updated_at: 2026-04-16T14:32:15Z
pinned: false
archived: false
# Section-specific fields (optional, free-form)
metric_name: subscribers
metric_target: 10000
metric_current: 847
next_review: 2026-04-20
---

# Jogi Explains

Status: 🟢 Active
Stage: Publishing 1 video/week in Hinglish

## Next actions
- [ ] Record episode 12 script
- [ ] Upload episode 11 thumbnail
- [ ] Fix pipeline sentence-matching bug

## Log
- 2026-04-15 — Episode 11 uploaded, 340 views in first 4 hrs
- 2026-04-10 — Pipeline composite audio architecture shipped
```

### 4.4 Frontmatter schema (v0.1)

**Required:** `id` (ULID), `title`, `section`, `created_at`, `updated_at`

**Optional:** `tags`, `status`, `pinned`, `archived`, `metric_name`, `metric_target`, `metric_current`, `next_review`, `links`, plus any user-defined keys (preserved via Pydantic `extra = "allow"`).

### 4.5 Database/table format (v0.2 ONLY — not built in v0.1)

In v0.2, a "table" is a folder in `tables/` containing:
- `_schema.yaml` — column definitions
- `<ulid>.md` — one row per markdown file, with the row's data in frontmatter

Example `tables/books-to-read/_schema.yaml`:

```yaml
name: Books to Read
columns:
  - id: title
    type: text
    required: true
  - id: author
    type: text
  - id: rating
    type: number
    min: 1
    max: 5
  - id: status
    type: select
    options: [reading, queued, finished, abandoned]
    default: queued
  - id: added
    type: date
  - id: tags
    type: multi_select
    options: [technical, fiction, biography, self-improvement]
default_sort: { column: added, order: desc }
default_filters: []
visible_columns: [title, author, status, rating, added]
```

Row file `tables/books-to-read/01HXYZ....md`:

```markdown
---
id: 01HXYZ...
table: books-to-read
title: Staff Engineer
author: Will Larson
rating: 5
status: finished
added: 2025-02-11
tags: [technical, self-improvement]
created_at: 2025-02-11T10:00:00Z
updated_at: 2025-03-04T22:15:00Z
---

Notes from the book go in the body. Every row is a full note you can open,
write in, attach images to. The structured columns are the "spreadsheet"
view; the body is the "note" view. Both exist in the same file.
```

**This keeps v0.2 faithful to the v0.1 invariants:** plain markdown, no proprietary formats, every row is also a note.

### 4.6 The SQLite index (v0.1)

```sql
CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  section TEXT NOT NULL,
  status TEXT,
  pinned INTEGER DEFAULT 0,
  archived INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  frontmatter_json TEXT NOT NULL,
  body TEXT NOT NULL
);

CREATE VIRTUAL TABLE notes_fts USING fts5(
  title, body, tags,
  content='notes',
  content_rowid='rowid'
);

CREATE TABLE tags (
  note_id TEXT NOT NULL,
  tag TEXT NOT NULL,
  PRIMARY KEY (note_id, tag)
);

CREATE INDEX idx_notes_section ON notes(section);
CREATE INDEX idx_notes_updated ON notes(updated_at DESC);
CREATE INDEX idx_tags_tag ON tags(tag);
```

### 4.7 The SQLite index (v0.2 additions)

```sql
-- Table schemas
CREATE TABLE table_schemas (
  id TEXT PRIMARY KEY,             -- folder slug, e.g. "books-to-read"
  name TEXT NOT NULL,
  schema_json TEXT NOT NULL,       -- full _schema.yaml as JSON
  updated_at TEXT NOT NULL
);

-- Table rows (mirror of notes, but scoped to a table)
CREATE TABLE table_rows (
  id TEXT PRIMARY KEY,
  table_id TEXT NOT NULL REFERENCES table_schemas(id),
  path TEXT NOT NULL UNIQUE,
  data_json TEXT NOT NULL,         -- typed frontmatter as JSON
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_rows_table ON table_rows(table_id);
```

Queries for table views use `data_json->>'column_name'` extraction + ORDER BY / WHERE.

### 4.8 Dashboard views (v0.1)

The 7 Command Center sections are predefined queries:

| Section    | Query                                                                          |
|------------|--------------------------------------------------------------------------------|
| Today      | `section='today' ORDER BY created_at DESC LIMIT 1` (auto-create if missing)   |
| Week       | `section='week' ORDER BY created_at DESC LIMIT 1`                             |
| Projects   | `section='projects' AND archived=0 ORDER BY pinned DESC, updated_at DESC`     |
| Ideas      | `section='ideas' AND archived=0 ORDER BY created_at DESC`                     |
| Content    | `section='content' ORDER BY frontmatter_json->>'scheduled_for' ASC NULLS LAST`|
| Metrics    | `section='metrics' ORDER BY created_at DESC`                                  |
| Reference  | `section='reference' ORDER BY title ASC`                                      |

User-defined saved queries are v0.2.

---

## 5. Rich Text Editor — The Hardest UX Problem

### 5.1 Why this section matters most

Saint's Desk lives or dies by how it feels to type in. If the editor is janky, lossy, or surprising, no dashboard cleverness saves it. Gurpreet explicitly said "like iOS Notes" — meaning the typing experience must feel **fluent, instant, predictable**.

Tiptap gets 90% of this. The other 10% is configuration and discipline.

### 5.2 Required capabilities (all in v0.1)

**Text formatting:** Headings H1–H3, bold, italic, strikethrough, inline code, blockquotes, horizontal rule.

**Lists:** Bullet, numbered, task list (checkboxes, round-tripping as `- [ ]` / `- [x]`).

**Blocks:** Code blocks with syntax highlighting (lowlight + highlight.js), tables (GFM-compatible, no merged cells in v0.1), images (paste from clipboard, drag-drop, stored in `~/saintsdesk/attachments/YYYY/MM/<uuid>.png`), links (Cmd+K, URL auto-detect).

**Productivity:** Slash menu (type `/` → block picker, Notion-style), keyboard shortcuts (Cmd+B, Cmd+I, Cmd+K, Cmd+Shift+7, etc.), markdown shortcuts (`# `, `**`, `- [ ]`, etc.), placeholder text.

**Content features:** Full emoji support (OS emoji picker), whitespace-faithful code blocks, smart paste handling (Cmd+Shift+V to preserve formatting, default strips most HTML).

**Out of scope for v0.1:** Drawing, handwriting, math/LaTeX, Mermaid diagrams, backlinks panel (single-direction works; reverse index is v0.2), real-time collaboration.

### 5.3 Markdown serialization — the critical contract

**Invariant: `markdown → editor → markdown` must round-trip losslessly for all supported constructs.**

Tiptap outputs HTML/JSON, not markdown. We implement a markdown serializer walking the Tiptap document tree and emitting canonical markdown:

- Bullet lists use `-`
- Numbered lists renumber from 1
- Bold uses `**`, italic uses `*`
- Code blocks fence with triple backticks and the language tag
- Tables use GFM syntax
- Task lists use `- [ ]` / `- [x]`

**Tests:** property-based tests (Hypothesis) generate random valid markdown, parse → serialize → parse again → assert semantic equality. **Run on every commit. If fidelity breaks, the app breaks.**

### 5.4 Image handling

Paste or drag-drop:
1. Frontend reads bytes
2. `POST /attachments` with bytes + mime
3. Backend writes to `~/saintsdesk/attachments/YYYY/MM/<uuid>.<ext>`
4. Backend returns relative path: `attachments/2026/04/<uuid>.png`
5. Editor inserts `![](attachments/2026/04/<uuid>.png)`
6. On render, editor resolves relative path → absolute file URL via Tauri convertFileSrc

Images are plain files. Users can back them up, edit in Preview, delete manually.

---

## 6. Backend API

### 6.1 Design principles

- **One transport, one truth.** REST and MCP call the same core services.
- **Idempotency.** PATCH is partial; PUT is full replacement.
- **ULIDs everywhere.** No auto-increment, no UUIDv4. ULIDs sort chronologically.
- **No auth in v0.1.** Bound to `127.0.0.1`.

### 6.2 Core service interfaces (v0.1)

```python
class NotesService:
    async def create(self, section: str, title: str, body: str = "", **frontmatter) -> Note
    async def get(self, note_id: str) -> Note | None
    async def get_by_path(self, path: str) -> Note | None
    async def update(self, note_id: str, body: str | None = None, **frontmatter) -> Note
    async def delete(self, note_id: str, hard: bool = False) -> None
    async def list(self, section: str | None = None, archived: bool = False, limit: int = 50, offset: int = 0) -> list[Note]
    async def search(self, query: str, section: str | None = None, limit: int = 20) -> list[SearchHit]
    async def append(self, note_id: str, content: str) -> Note

class DashboardService:
    async def command_center(self) -> CommandCenterSnapshot
    async def today(self) -> Note
    async def this_week(self) -> Note
    async def projects_summary(self) -> list[ProjectSummary]
    async def ideas_inbox(self, limit: int = 20) -> list[Note]
    async def content_pipeline(self, days_ahead: int = 30) -> list[Note]

class AttachmentsService:
    async def store(self, bytes_: bytes, mime: str) -> str
    async def resolve(self, relative_path: str) -> Path
```

### 6.3 Core service additions (v0.2)

```python
class TablesService:                        # v0.2 only
    async def list_tables(self) -> list[TableSchema]
    async def get_schema(self, table_id: str) -> TableSchema
    async def create_table(self, schema: TableSchema) -> TableSchema
    async def update_schema(self, table_id: str, schema: TableSchema) -> TableSchema
    async def list_rows(self, table_id: str, filters: list[Filter] = [], sorts: list[Sort] = []) -> list[TableRow]
    async def create_row(self, table_id: str, data: dict, body: str = "") -> TableRow
    async def update_row(self, row_id: str, data: dict | None = None, body: str | None = None) -> TableRow
    async def delete_row(self, row_id: str) -> None

class SavedQueriesService:                  # v0.2 only
    async def list(self) -> list[SavedQuery]
    async def create(self, name: str, query: dict) -> SavedQuery
    async def execute(self, query_id: str) -> list[Note]
```

### 6.4 REST endpoints

**v0.1:**
```
GET    /notes                     → list with filters
POST   /notes                     → create
GET    /notes/{id}                → fetch
PATCH  /notes/{id}                → partial update
DELETE /notes/{id}                → archive (?hard=true for permanent)
POST   /notes/{id}/append         → append to body
GET    /notes/search?q=...        → FTS search

GET    /dashboard                 → command center snapshot
GET    /dashboard/today           → today's page (auto-create)
GET    /dashboard/projects        → project summaries

POST   /attachments               → upload
GET    /attachments/{path}        → serve (scoped to attachments/)

GET    /events                    → SSE stream
```

**v0.2 additions:**
```
GET    /tables                    → list table schemas
POST   /tables                    → create table
GET    /tables/{id}               → get schema
PATCH  /tables/{id}               → update schema
DELETE /tables/{id}               → delete table (?confirm=true)

GET    /tables/{id}/rows          → list rows with filters/sorts
POST   /tables/{id}/rows          → create row
PATCH  /rows/{id}                 → update row
DELETE /rows/{id}                 → delete row

GET    /queries                   → list saved queries
POST   /queries                   → create saved query
GET    /queries/{id}/execute      → run saved query
```

---

## 7. MCP Tool Catalog — **THE PUBLIC CONTRACT**

### 7.1 Note tools (v0.1)

#### `note_list`
"List notes, optionally filtered by section, with title/id/preview."
- Input: `{ section?, archived?, limit?, order_by?, order? }`
- Output: array of `{id, title, section, preview, tags, updated_at}`

#### `note_get`
"Fetch a note's full content as markdown."
- Input: `{ id: string }`
- Output: full note with frontmatter and body

#### `note_create`
"Create a new note in a section."
- Input: `{ section, title, body?, tags?, status? }`
- Output: created note

#### `note_update`
"Update a note's body and/or frontmatter (partial)."
- Input: `{ id, body?, title?, tags?, status?, pinned?, extra_frontmatter? }`
- Output: updated note

#### `note_append`
"Append markdown content to a note's body."
- Input: `{ id, content }`
- Output: `{ ok: true, id }`

#### `note_delete`
"Archive a note, or permanently delete (destructive; requires confirm=true)."
- Input: `{ id, confirm?, hard? }`
- Output: `{ ok: true, id, deleted: 'archived'|'permanent' }`

#### `note_search`
"Full-text search notes. Returns ranked results with snippets."
- Input: `{ query, section?, limit? }`
- Output: ranked search hits

### 7.2 Dashboard tools (v0.1)

#### `dashboard_command_center`
"Get a snapshot of all 7 Command Center sections."

#### `dashboard_today`
"Fetch or create today's Today page."

#### `dashboard_week`
"Fetch or create this week's Week page (ISO week)."

**Total v0.1: 10 tools.**

### 7.3 Table tools (v0.2)

#### `table_list_tables`
"List all structured tables with their schemas."

#### `table_list_rows`
"List rows in a table, with optional filters and sorts."
- Input: `{ table_id, filters?, sorts?, limit? }`
- Output: rows with structured data + body preview

#### `table_create_row`
"Create a new row in a table."
- Input: `{ table_id, data, body? }`
- Output: created row

#### `table_update_row`
"Update a row's structured data and/or body."
- Input: `{ row_id, data?, body? }`
- Output: updated row

**Total v0.2: 14 tools (10 from v0.1 + 4 new).**

### 7.4 Explicitly NOT exposed

- Reindex (CLI only)
- Git operations (CLI only)
- File system operations outside `~/saintsdesk/`
- Table schema deletion (manual via CLI — too destructive for an LLM)

---

## 8. UI / UX Specification

### 8.1 Layout (v0.1)

```
┌─────────────────────────────────────────────────────────────────┐
│  [☰]  Saint's Desk                            [🔍]  [⌘K]  [⚙]   │
├───────────────┬─────────────────────────────────────────────────┤
│  TODAY        │                                                  │
│  Week         │                                                  │
│  ─────────    │                                                  │
│  PROJECTS     │                                                  │
│   📌 Jogi Ex  │          EDITOR (full height)                    │
│   LinkedIn MCP│                                                  │
│   Wiki Gen v8 │          Title: <H1 inline>                      │
│  ─────────    │                                                  │
│  IDEAS (12)   │          Body: Tiptap rich editor                │
│   + Quick add │                                                  │
│  ─────────    │                                                  │
│  CONTENT      │                                                  │
│  METRICS      │                                                  │
│  Reference    │                                                  │
└───────────────┴─────────────────────────────────────────────────┘
```

### 8.2 Layout additions (v0.2)

- New "TABLES" group in sidebar below Reference
- Each table gets a unified view: spreadsheet-like grid on top, selected row's note body below
- Filter bar with chips, sort controls in table header
- Settings icon in top bar opens a proper preferences panel

### 8.3 Keyboard shortcuts

| Shortcut          | Action                                       |
|-------------------|----------------------------------------------|
| Cmd+K             | Command palette                              |
| Cmd+F             | In-editor find                               |
| Cmd+Shift+F       | Global full-text search                      |
| Cmd+N             | New note                                     |
| Cmd+Shift+N       | New Idea (quick capture)                     |
| Cmd+B / I / U     | Bold / italic / underline                    |
| Cmd+K (in editor) | Insert link                                  |
| Cmd+/             | Toggle checkbox on current line              |
| Cmd+]             | Indent (Cmd+[ outdent)                       |
| /                 | Slash menu                                   |
| Cmd+Enter         | Toggle checkbox                              |
| Cmd+1, 2, 3       | H1, H2, H3                                   |
| Cmd+T             | Append to today's note                       |

### 8.4 Command palette (Cmd+K)

Spotlight-style modal with recent notes, fuzzy-jump by title, and commands ("New note", "Open today", "Archive note", "Reindex", "Open data folder").

### 8.5 Quick capture (Cmd+Shift+N)

Instant Idea creation — small modal, text area, Enter saves to `ideas/<timestamp>.md`, Escape cancels. Does not disrupt the current editor.

### 8.6 Today / Week page auto-templates

Opening Today on a new day auto-creates `today/YYYY-MM-DD.md` with a fixed template (energy, one thing, doing today, blocked, captured). Previous day's unchecked items optionally copy forward (setting, default on).

Week page auto-creates on new ISO week with a fixed template (wins, per-project status, focus, content shipping).

---

## 9. Git Auto-commit (optional)

Default off. When enabled:
- Debounce 60 s after edit
- `git add <changed files>` then `git commit -m "update: <title>"`
- No push — user's call
- First-time setup: `git init`, `.gitignore` for `.saintsdesk/index.sqlite` and `.saintsdesk/logs/`, prompt for optional remote
- External edits detected by file watcher; if conflict (user editing in Saint's Desk + externally), prompt with diff, manual resolution in v0.1

---

## 10. Non-Negotiables

1. **Never corrupt a markdown file.** Every write atomic (write to `.tmp`, fsync, rename).
2. **Never automatically modify files the app didn't create.** External editors can edit notes; the app re-indexes, never rewrites.
3. **Never hide data.** Everything visible in the app is derivable from the markdown file. No hidden metadata.
4. **Never add a feature outside the current version's scope.** §1.4 and §§11.x are binding.
5. **Never break plain-text portability.** `rm -rf ~/saintsdesk/.saintsdesk` must leave all notes readable.
6. **Every destructive operation requires explicit confirmation.**
7. **Every tool has a strict JSON schema** and returns structured errors.
8. **MCP and REST share core logic.** No divergence.
9. **Tests must pass on every commit.**
10. **Ship v0.1 completely before starting v0.2.**

---

## 11. Error Taxonomy

```json
{
  "code": "NOTE_NOT_FOUND",
  "message": "No note with id 01HXYZ... exists",
  "next_step": null,
  "retriable": false
}
```

Codes: `NOTE_NOT_FOUND`, `SECTION_INVALID`, `VALIDATION_ERROR`, `CONFIRMATION_REQUIRED`, `FILE_CONFLICT`, `INDEX_OUT_OF_SYNC`, `ATTACHMENT_TOO_LARGE`, `INTERNAL_ERROR`, plus v0.2: `TABLE_NOT_FOUND`, `SCHEMA_INVALID`, `ROW_VALIDATION_FAILED`.

---

## 12. Observability

- **Structured JSON logs** via `structlog`, with redaction processor (pattern hygiene)
- **Log levels:** DEBUG (truncated bodies), INFO (tool/API calls), WARNING (reindex/conflicts), ERROR (failures)
- **Optional Prometheus metrics** on `:9091/metrics` when `--metrics` flag passed:
  - `saints_desk_tool_calls_total{tool, outcome}`
  - `saints_desk_notes_total{section}`
  - `saints_desk_index_rebuild_duration_seconds`
- **Health:** `GET /healthz` → `{ ok, version, notes_count, index_version }`

No OTel in v0.1.

---

## 13. OOAD — Class Sketch

```python
class Note(BaseModel):
    id: str  # ULID
    title: str
    section: Section
    tags: list[str] = []
    status: str | None = None
    pinned: bool = False
    archived: bool = False
    created_at: datetime
    updated_at: datetime
    body: str
    frontmatter_extra: dict = {}

class Section(str, Enum):
    TODAY = "today"
    WEEK = "week"
    PROJECTS = "projects"
    IDEAS = "ideas"
    CONTENT = "content"
    METRICS = "metrics"
    REFERENCE = "reference"

# v0.2
class ColumnType(str, Enum):
    TEXT = "text"
    NUMBER = "number"
    DATE = "date"
    SELECT = "select"
    MULTI_SELECT = "multi_select"
    CHECKBOX = "checkbox"

class Column(BaseModel):
    id: str
    type: ColumnType
    required: bool = False
    default: Any | None = None
    options: list[str] | None = None  # for select/multi_select
    min: float | None = None           # for number
    max: float | None = None

class TableSchema(BaseModel):
    id: str
    name: str
    columns: list[Column]
    default_sort: Sort | None = None
    default_filters: list[Filter] = []
    visible_columns: list[str] = []

# Storage
class MarkdownStore: ...
class Indexer: ...
class FileWatcher: ...
```

---

## 14. Project Structure

```
saints-desk/
├── CLAUDE.md
├── README.md
├── LICENSE                       ← MIT
├── pyproject.toml
├── uv.lock
├── package.json
├── pnpm-lock.yaml
├── tauri.conf.json
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── .pre-commit-config.yaml
├── .github/workflows/ci.yml
│
├── base_docs/                    ← Claude Code's cross-session memory (§22)
│   ├── CodeMap.md
│   ├── features.md
│   ├── issues.md
│   ├── flags.md
│   └── ADR.md
│
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── src/main.rs
│
├── src/                          ← React + TS frontend
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   ├── Editor/
│   │   │   ├── index.tsx
│   │   │   ├── extensions.ts
│   │   │   ├── SlashMenu.tsx
│   │   │   └── MarkdownSerializer.ts
│   │   ├── CommandPalette.tsx
│   │   ├── QuickCapture.tsx
│   │   ├── TopBar.tsx
│   │   └── Tables/              ← v0.2
│   │       ├── TableView.tsx
│   │       ├── FilterBar.tsx
│   │       └── SchemaEditor.tsx
│   ├── stores/
│   │   ├── notes.ts
│   │   └── tables.ts            ← v0.2
│   ├── api/client.ts
│   └── styles/globals.css
│
├── backend/
│   └── saints_desk/
│       ├── __init__.py
│       ├── __main__.py
│       ├── cli.py
│       ├── config.py
│       ├── logging_setup.py
│       ├── server.py
│       ├── core/
│       │   ├── notes.py
│       │   ├── dashboard.py
│       │   ├── attachments.py
│       │   ├── search.py
│       │   ├── scaffold.py
│       │   ├── tables.py         ← v0.2
│       │   └── saved_queries.py  ← v0.2
│       ├── storage/
│       │   ├── markdown_store.py
│       │   ├── indexer.py
│       │   ├── file_watcher.py
│       │   └── git_ops.py
│       ├── api/
│       │   ├── notes.py
│       │   ├── dashboard.py
│       │   ├── attachments.py
│       │   ├── events.py
│       │   ├── tables.py         ← v0.2
│       │   └── queries.py        ← v0.2
│       ├── mcp/
│       │   ├── server.py
│       │   ├── tools_v01.py
│       │   └── tools_v02.py      ← v0.2
│       └── models/
│           ├── note.py
│           ├── errors.py
│           ├── dashboard.py
│           └── table.py          ← v0.2
│
├── tests/
│   ├── unit/
│   │   ├── test_markdown_store.py
│   │   ├── test_indexer.py
│   │   ├── test_search.py
│   │   ├── test_roundtrip_property.py
│   │   ├── test_scaffold.py
│   │   └── test_tables.py       ← v0.2
│   ├── integration/
│   │   ├── test_notes_api.py
│   │   ├── test_mcp_tools.py
│   │   ├── test_file_watcher.py
│   │   └── test_tables_api.py   ← v0.2
│   └── e2e/
│       └── test_full_workflow.py
│
└── docs/
    ├── API.md                    ← auto-generated
    ├── TOOLS.md                  ← auto-generated
    ├── ARCHITECTURE.md
    ├── TABLES.md                 ← v0.2
    └── CONTRIBUTING.md
```

---

## 15. Non-Negotiables — see §10

---

## 16. Development Phases — v0.1

Strict ordering. Ship Phase N before starting Phase N+1.

### Phase 0 — Scaffold (2–3 hrs)
- [ ] Repository layout per §14 (base_docs included)
- [ ] Python backend skeleton
- [ ] Tauri shell launches, shows placeholder webview
- [ ] CI on GitHub Actions: lint + typecheck + empty test suite green
- [ ] `pre-commit` hooks wired
- [ ] `base_docs/` seeded per §22.3
- [ ] Commit: `chore: phase 0 scaffold`

### Phase 1 — Storage + Index (4–5 hrs)
- [ ] `MarkdownStore` with atomic read/write and frontmatter round-trip
- [ ] `Indexer` with SQLite schema, `upsert`, `remove`, `reindex_all`
- [ ] `FileWatcher` with debounced events
- [ ] `scaffold.py` — creates 7 sections with welcome notes on first run
- [ ] Unit tests for storage (write → read → assert equal)
- [ ] Property-based roundtrip test for frontmatter
- [ ] `base_docs/CodeMap.md` updated
- [ ] Commit: `feat(phase1): storage and index`

### Phase 2 — Backend Core (5–6 hrs)
- [ ] `NotesService` with full CRUD + search + append
- [ ] `DashboardService` — command_center, today, week, projects_summary
- [ ] `AttachmentsService` — store, resolve
- [ ] FastAPI routers for all v0.1 endpoints
- [ ] SSE endpoint for file-change events
- [ ] Unit + integration tests
- [ ] `base_docs/CodeMap.md` updated
- [ ] Commit: `feat(phase2): backend services and REST API`

### Phase 3 — MCP Server (3–4 hrs)
- [ ] `mcp/server.py` — stdio MCP
- [ ] All 10 v0.1 tools wired
- [ ] Confirmation gating on destructive ops
- [ ] Structured errors
- [ ] Unit tests per tool
- [ ] Manual test: Claude Desktop connects, lists tools, calls tools
- [ ] `base_docs/features.md` updated
- [ ] Commit: `feat(phase3): MCP server and 10 tools`

### Phase 4 — Frontend Foundation (6–8 hrs)
- [ ] Tauri shell spawns backend on startup
- [ ] Sidebar with 7 sections populated from `/dashboard`
- [ ] Basic editor (textarea) wired to `PATCH /notes/{id}`
- [ ] Create note flow (Cmd+N)
- [ ] Today auto-created
- [ ] Commit: `feat(phase4): frontend shell and basic editing`

### Phase 5 — Rich Editor (8–10 hrs) **the big one**
- [ ] Swap textarea for Tiptap
- [ ] All formatting extensions per §5.2
- [ ] Markdown serializer with property-based tests
- [ ] Slash menu
- [ ] Image paste-and-drop → `/attachments`
- [ ] Keyboard shortcuts per §8.3
- [ ] `base_docs/issues.md` — document any known editor edge cases
- [ ] Commit: `feat(phase5): Tiptap editor`

### Phase 6 — Dashboard Views + Quick Capture (3–4 hrs)
- [ ] Today/Week auto-templates
- [ ] Project pinning in sidebar
- [ ] Ideas timestamped capture
- [ ] Cmd+Shift+N quick capture modal
- [ ] Cmd+K command palette
- [ ] Commit: `feat(phase6): dashboard + quick capture`

### Phase 7 — Polish + Ship v0.1 (2–3 hrs)
- [ ] README with screenshots, Mac install
- [ ] Tauri DMG build
- [ ] Settings: git auto-commit toggle, data folder path
- [ ] `saintsdesk doctor` validated
- [ ] `base_docs/features.md` finalized for v0.1
- [ ] Tag `v0.1.0`
- [ ] Commit: `chore: v0.1.0 release`

**Total v0.1 estimate: 33–43 hours.**

---

## 17. Development Phases — v0.2

**Precondition: v0.1 has shipped AND been used daily for at least 2 weeks.**

Do not start v0.2 before this precondition is met. The whole point is that 2 weeks of use teaches you what you actually need — if you start earlier, you'll build the wrong things.

### Phase v2.0 — Planning Review (1 hr)
- [ ] Read `base_docs/issues.md` accumulated during 2 weeks of use
- [ ] Read `base_docs/features.md` — check "wished for" section
- [ ] Decide: does v0.2 scope still match reality? If significant pivot needed, update spec first, then proceed
- [ ] Commit: `chore(v0.2): planning review`

### Phase v2.1 — Structured Tables Core (6–8 hrs)
- [ ] `TablesService` with schema CRUD + row CRUD
- [ ] `_schema.yaml` file format + validation
- [ ] SQLite additions (`table_schemas`, `table_rows`)
- [ ] Row files stored as markdown + typed frontmatter under `tables/<slug>/`
- [ ] Unit tests
- [ ] `base_docs/CodeMap.md` updated
- [ ] Commit: `feat(v2.1): structured tables core`

### Phase v2.2 — Tables REST + MCP (3–4 hrs)
- [ ] REST endpoints for tables (§6.4 v0.2)
- [ ] 4 new MCP tools (`table_list_tables`, `table_list_rows`, `table_create_row`, `table_update_row`)
- [ ] Integration tests
- [ ] Commit: `feat(v2.2): tables API and MCP`

### Phase v2.3 — Tables Frontend (8–10 hrs)
- [ ] New "TABLES" sidebar group
- [ ] Schema editor (create/edit columns)
- [ ] Table view: grid on top, row body below
- [ ] Filter bar with chips, sort controls in header, column visibility toggle
- [ ] Commit: `feat(v2.3): tables UI`

### Phase v2.4 — Backlinks + Saved Queries (4–5 hrs)
- [ ] Wikilink parser (`[[Note Title]]` and `[[id:01HXYZ]]`)
- [ ] Reverse index in SQLite
- [ ] Backlinks panel in editor sidebar
- [ ] Saved queries: create, list, execute
- [ ] Settings UI for saved queries
- [ ] Commit: `feat(v2.4): backlinks and saved queries`

### Phase v2.5 — Settings + Polish (2–3 hrs)
- [ ] Proper Settings panel (not `config.yaml` editing)
- [ ] Tag autocomplete
- [ ] Command palette improvements (more actions, better ranking)
- [ ] Keyboard nav (J/K between notes, G to jump to section)
- [ ] Optional daily review reminder
- [ ] `base_docs/features.md` finalized for v0.2
- [ ] Tag `v0.2.0`
- [ ] Commit: `chore: v0.2.0 release`

**Total v0.2 estimate: 24–32 hours.**

---

## 18. Acceptance Criteria

### v0.1

**Phase 1:** Scaffold produces a valid `~/saintsdesk/` with 7 folders + `base_docs/` + welcome notes. Write a note with all-unicode emoji title, read it back, content identical. Corrupt the SQLite index manually, reindex succeeds.

**Phase 2:** `curl localhost:PORT/notes` returns JSON. Create via POST, GET by id returns it, PATCH updates, DELETE archives. SSE emits `note_updated` on external file edits.

**Phase 3:** Claude Desktop configured with Saint's Desk MCP can call `note_list`, `note_create`, `note_search`, `note_append` successfully. `note_delete` with `hard=true` without `confirm=true` returns `CONFIRMATION_REQUIRED`.

**Phase 4:** Open app → see 7 sections → click project → see content → edit → close → reopen → changes persist.

**Phase 5:** Typing `# ` creates heading, `- [ ]` creates checkbox, paste image inserts it. Markdown file on disk matches editor exactly. Roundtrip property tests pass.

**Phase 6:** Today auto-creates on new day. Cmd+Shift+N opens capture, Enter creates idea. Cmd+K fuzzy-jumps.

**Phase 7:** Fresh-machine install per README → first working note in < 15 min. `saintsdesk doctor` gives clear diagnosis on misconfigured setup.

### v0.2

**Phase v2.1:** Create a `books-to-read` table with 6 typed columns via the API. Create 3 rows with structured data. Restart app. All data persists, schema is re-read from `_schema.yaml`.

**Phase v2.2:** Claude Desktop can call `table_list_tables`, `table_list_rows` with filters, `table_create_row`, `table_update_row`. Invalid data (wrong type, missing required) returns `ROW_VALIDATION_FAILED`.

**Phase v2.3:** User can create a table in the UI, add/remove columns, add rows, filter by column, sort by column, toggle column visibility. Clicking a row opens its note body in the pane below.

**Phase v2.4:** `[[Jogi Explains]]` in a note body renders as a link; opening Jogi Explains shows a backlinks panel listing the source note. Saved queries persist across app restarts.

**Phase v2.5:** All v0.1 acceptance criteria still pass. Settings panel allows toggling git auto-commit, changing data folder, setting daily reminder time.

---

## 19. Claude Desktop + Claude Code Integration

```json
{
  "mcpServers": {
    "saints-desk": {
      "command": "/path/to/saints-desk/.venv/bin/saintsdesk",
      "args": ["serve", "--mcp-only", "--transport", "stdio"],
      "env": { "SAINTSDESK_DATA_DIR": "/Users/gurpreet/saintsdesk" }
    }
  }
}
```

Same config works for Claude Code from any directory.

---

## 20. Decision Log (append-only)

### 2026-04-16 — Project named "Saint's Desk"
Decision by: Gurpreet. Rationale: distinctive, brandable, personal.

### 2026-04-16 — Unified architecture (not separated)
Every dashboard page is a note. Dashboard views = filtered queries.

### 2026-04-16 — Python backend + Tauri frontend
Python matches LinkedIn MCP pattern. Tauri over Electron for bundle size.

### 2026-04-16 — Scope locked to two weekends for v0.1
Ship v0.1 features from §1.4 in 2 weekends. Defer everything else.

### 2026-04-16 — v0.2 scoped to Level 2 tables, not Notion-parity
Notion's multi-view databases with formulas/rollups (Level 3) are explicitly out of Saint's Desk scope. If needed, use the appropriate tool for that workflow.

### 2026-04-16 — base_docs/ protocol established
Five markdown files for Claude Code's cross-session memory. See §22.

---

## 21. Instructions to Claude Code

You are building Saint's Desk. Working directory is empty.

**Step 1.** Create `README.md` with the project pitch. Copy this file to `CLAUDE.md` in the repo.

**Step 2.** Ask Gurpreet **only** the following, then proceed:
1. Confirm Python package manager: `uv` or `poetry`?
2. Confirm frontend package manager: `pnpm` or `npm`?
3. Initialize a git repo now and make the first commit — yes or no?
4. Confirm target data directory: default `~/saintsdesk/` or alternate?

Do NOT ask about architecture, tool surface, language, scope, naming, v0.2 scope, or table capabilities. Those are decided here.

**Step 3.** Execute Phase 0 end-to-end:
- Scaffold the repository per §14
- Create `base_docs/` with seeded content per §22.3
- Run `ruff`, `mypy`, `pytest`, `pnpm typecheck`, `pnpm build` — all must pass
- Commit

**Step 4.** Proceed through Phases 1 → 7 for v0.1 in order. After each phase:
- Run its acceptance checks (§18)
- Update `base_docs/` per §22.4
- Commit with `feat(phaseN): <summary>`

**Step 5.** When all v0.1 phases pass, tag `v0.1.0`. Print:
- Number of tools shipped
- Test coverage
- LOC by language
- Claude Desktop config snippet
- v0.2 backlog (everything intentionally NOT built)

**Step 6.** STOP. Do not start v0.2. Wait for Gurpreet's explicit "start v0.2" instruction, and only after he confirms he's used v0.1 for 2 weeks.

**Step 7 (when invoked for v0.2).** Read `base_docs/` first. Then execute Phases v2.0 → v2.5 in order.

**If anything in this document conflicts with online guidance on Tauri/Tiptap/FastAPI/MCP**, trust the online source for API surface, but trust this document for architecture, scope, and non-negotiables. Record API-level deviations in the Decision Log.

**Ship the boring version.**

---

## 22. Base Docs Protocol

### 22.1 Purpose

`base_docs/` is Claude Code's **cross-session memory** for this project. When Claude Code comes back after a break (hours, days, weeks), it should read `base_docs/` first to reconstruct context without having to grep the entire codebase or re-read this entire CLAUDE.md.

This is the same pattern Gurpreet uses in his wiki generator and multi-repo docs system. It works.

### 22.2 Files and their purpose

| File           | Purpose                                                        | Updated when                                    |
|----------------|----------------------------------------------------------------|-------------------------------------------------|
| `CodeMap.md`   | Living map of all modules, responsibilities, public APIs       | After every phase; when architecture shifts     |
| `features.md`  | Canonical list of features, with status                        | After every phase; when features land or pivot  |
| `issues.md`    | Known issues, bugs, tech debt, workarounds                     | When found; when fixed                          |
| `flags.md`     | Feature flags and experimental toggles                         | When flags added, changed, or removed           |
| `ADR.md`       | Architecture Decision Records (context/decision/consequences)  | On significant architectural choices            |

### 22.3 Initial contents (seed in Phase 0)

**`base_docs/CodeMap.md`** (seed):
```markdown
# CodeMap — Saint's Desk

> Living map of the codebase. Updated after every phase.

## Status
Phase 0 — scaffold only. No production code yet.

## Module inventory
(Populated as phases land.)

## Public APIs
(REST endpoints and MCP tools will be listed here as they ship.)
```

**`base_docs/features.md`** (seed):
```markdown
# Features — Saint's Desk

> All features, with status. Source of truth for "does Saint's Desk do X?"

## v0.1 Shipped
(None yet — Phase 0 scaffold only.)

## v0.1 In progress
- [ ] Markdown store with atomic writes
- [ ] SQLite FTS5 index
- [ ] 7-section Command Center scaffolding
- [ ] 10 MCP tools
- [ ] Tiptap rich editor
- [ ] Tauri desktop shell

## v0.2 Planned
- [ ] Structured tables (typed columns, single view)
- [ ] Filters + sorts + column visibility
- [ ] Backlinks panel
- [ ] Saved queries
- [ ] Settings UI
- [ ] 4 new MCP tools

## v0.3+ Horizon (uncommitted)
- Multi-view tables (board, calendar, gallery)
- Database relations
- Formulas and rollups
- iOS companion
- Plugin system

## Wished for (from usage)
(Fill in during 2-week v0.1 usage period, pre-v0.2.)

## Rejected
(Features considered and consciously excluded, with rationale.)
```

**`base_docs/issues.md`** (seed):
```markdown
# Issues — Saint's Desk

> Known issues, bugs, tech debt. Each entry: severity, description, workaround, target fix.

## Open

(None yet.)

## Resolved

(None yet.)

---
Format:
### [severity] Short title
- **Found:** YYYY-MM-DD
- **Description:** ...
- **Workaround:** ... (or "none")
- **Target fix:** v0.X (or "won't fix")
```

**`base_docs/flags.md`** (seed):
```markdown
# Feature Flags — Saint's Desk

> Toggles and experimental flags. Each entry: flag, default, controls, rationale.

## Active flags

### `git_auto_commit`
- **Default:** `false`
- **Controls:** Whether the backend runs `git add && git commit` on every note change (debounced 60s)
- **Rationale:** Most users don't want auto-commit on every keystroke; opt-in via settings

(More flags added as they're introduced.)
```

**`base_docs/ADR.md`** (seed):
```markdown
# Architecture Decision Records — Saint's Desk

> Append-only log of significant architectural decisions. Distinct from the Decision Log in CLAUDE.md — ADRs are for architecture; Decision Log is for ad-hoc build decisions.

## ADR-001 — Unified notes + dashboard architecture
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** Two distinct data models (notes DB + dashboard DB) would double complexity.
- **Decision:** Every page is a markdown note. Dashboard views are filtered queries over notes.
- **Consequences:**
  - (+) Single source of truth, one storage layer
  - (+) Users can always edit any "widget" as a plain note
  - (−) Some dashboard-specific operations are less ergonomic than dedicated table stores
  - (−) Requires discipline in frontmatter schema

## ADR-002 — Tauri over Electron
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** Desktop app shell choice.
- **Decision:** Tauri 2.x, React+TypeScript frontend, Rust backend shell (minimal; just spawns Python backend).
- **Consequences:**
  - (+) ~10× smaller binary, better performance
  - (+) Native feel
  - (−) Smaller ecosystem than Electron, some libraries don't play nicely

## ADR-003 — Plain markdown + frontmatter over custom format
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** Storage format for notes.
- **Decision:** Markdown body + YAML frontmatter, one file per note.
- **Consequences:**
  - (+) Zero lock-in, human-readable, works with any editor
  - (+) Git-friendly (diffs make sense)
  - (−) Frontmatter parsing adds overhead vs. a binary format
  - (−) Round-trip fidelity with rich editor requires careful serialization

## ADR-004 — SQLite FTS5 as index (not source of truth)
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** How to enable fast search and queries.
- **Decision:** SQLite is an index rebuilt from markdown files; files are the source of truth.
- **Consequences:**
  - (+) User can `rm -rf .saintsdesk/` and lose nothing
  - (+) External edits reconciled via file watcher + reindex
  - (−) Slight startup delay on first run or reindex
```

### 22.4 Update protocol

**After every phase completion, Claude Code MUST:**
1. Update `CodeMap.md` to reflect new modules and their public APIs
2. Move completed items in `features.md` from "In progress" to "Shipped"
3. Add any new issues discovered to `issues.md`
4. Record any new flags added in `flags.md`
5. Record any architectural decisions made as a new ADR entry in `ADR.md`

**Before starting any phase, Claude Code MUST:**
1. Read all 5 files to reconstruct context
2. If `features.md` or `issues.md` indicates scope has shifted since this CLAUDE.md was last updated, flag to Gurpreet before writing code

### 22.5 Relationship to the Decision Log in §20

- **§20 Decision Log** — ad-hoc decisions made during the build ("we chose `uv` over `poetry`", "we named the app Saint's Desk"). Lives in this CLAUDE.md.
- **`base_docs/ADR.md`** — architectural decisions with lasting consequence ("unified notes+dashboard", "SQLite as index"). Lives in the repo.

Overlap is OK. When in doubt, record in both.

### 22.6 What NOT to put in base_docs/

- Code. This is memory, not source.
- Large snippets. Link to file paths in the repo instead.
- User data (notes, personal info). `base_docs/` is about the *project*, not the *user*.
- Secrets or tokens. Obvious, but worth saying.

— end of CLAUDE.md —
