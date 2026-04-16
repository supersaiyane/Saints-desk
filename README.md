# Saint's Desk

A personal command center that feels as fluent to write in as iOS Notes, with a dashboard as structured as Notion (for our specific scope), and Claude as a first-class co-editor — all running locally on your own machine, on top of your own files.

## Features

### Three-Pane Layout (Apple Notes Style)
- **Sections pane** (left) — 7 built-in sections + custom categories. All Notes, Pinned, Archived virtual buckets.
- **Note list** (middle) — time-grouped (Today, Yesterday, Previous 7 Days, Previous 30 Days, monthly). Filter input. Inline quick-create.
- **Editor** (right) — title, tags, persistent toolbar, rich text body (720px max-width), status footer.

### 7 Built-in Sections + Custom Categories
| Section | Purpose | Auto-creates |
|---------|---------|-------------|
| **Today** | Daily page — energy, tasks, captures | New file each day |
| **Week** | Weekly review — wins, project status | New file each ISO week |
| **Projects** | One note per project | On demand |
| **Ideas** | Quick captures, timestamped | Via Cmd+Shift+N |
| **Content** | Content pipeline — drafts, scheduled | On demand |
| **Metrics** | Monthly metrics — key numbers | One per month |
| **Reference** | Brand kit, templates, permanent notes | On demand |
| **Custom** | Create your own categories (journal, work, personal...) | Via FolderPlus button |

### Rich WYSIWYG Editor (Tiptap 2.x)
- **Text:** Headings (H1-H3), bold, italic, underline, strikethrough, inline code
- **Colors:** Text color (9-color palette), highlight/background color
- **Alignment:** Left, center, right
- **Lists:** Bullet, numbered, task lists with checkboxes
- **Tables:** Visual grid picker (up to 10x10), resizable columns, add/delete rows and columns, cell selection
- **Code blocks:** Syntax highlighting (lowlight)
- **Images:** Paste from clipboard, drag-and-drop, URL insert
- **Links:** Cmd+K to insert, URL auto-detect
- **Slash menu:** Type `/` to pick from 10 block types
- **Selection popup:** Bold/Italic/Underline/Strikethrough/Code/Link/Highlight — appears on text selection (Notion-style bubble menu)

### Persistent Formatting Toolbar
5 button groups, always visible above the editor:
1. **Block type** dropdown — Body, Title, Heading, Subheading, Code Block, Lists, Blockquote
2. **Text color** + **Highlight** — 9-color palettes
3. **Alignment** — Left / Center / Right
4. **Quick inserts** — Table (grid picker), Image, Link, Code block, Horizontal rule
5. **Undo / Redo**

When cursor is in a table, extra controls appear: Add Row, Add Column, Delete Row, Delete Column, Delete Table.

### Plain Markdown on Disk
Every note is a `.md` file with YAML frontmatter. No proprietary format, no lock-in.

```markdown
---
id: 01HXYZ...
title: My Project
section: projects
tags: [python, api]
status: active
created_at: 2026-04-16T10:00:00Z
updated_at: 2026-04-16T14:32:15Z
---

# My Project
Your content here...
```

### AI-Native via MCP (10 Tools)
Claude Desktop and Claude Code can read, create, search, and update your notes. See [MCP Setup](#mcp-setup).

### Full-Text Search
SQLite FTS5 for instant search across all notes. Cmd+K command palette uses real FTS for cross-section search.

### Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Cmd+K` | Command palette (fuzzy search + commands) |
| `Cmd+N` | Create new note (section picker) |
| `Cmd+Shift+N` | Quick capture (instant idea) |
| `Cmd+T` | Jump to today's page |
| `Cmd+S` | Save current note |
| `Cmd+B` / `Cmd+I` / `Cmd+U` | Bold / Italic / Underline |
| `Cmd+Z` / `Cmd+Shift+Z` | Undo / Redo |
| `/` | Slash menu (block type picker) |

### Other Features
- **Auto-save** — 1.5 second debounce after typing
- **Delete/Archive** — trash icon with confirmation modal
- **Close note** — X button in top bar
- **Inline note creation** — click + in note list, type title, press Enter
- **Create Category** — FolderPlus icon in sections pane, creates a new folder
- **File watcher** — external edits re-indexed automatically
- **Git auto-commit** — optional, 60-second debounce
- **Health check** — `make doctor` or `saintsdesk doctor`

---

## Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Shell | Tauri 2.x | ~10x smaller than Electron |
| Frontend | React + TypeScript | Tiptap integrates cleanly |
| Editor | Tiptap 2.x + 7 extensions | Rich WYSIWYG with markdown round-trip |
| Styling | Tailwind CSS | Fast iteration |
| State | Zustand | Lightweight |
| Backend | Python 3.11+ / FastAPI | Async, Pydantic-native |
| MCP | Anthropic MCP SDK (Python) | Official SDK |
| Storage | Markdown + YAML frontmatter | Plain text, portable |
| Index | SQLite 3 + FTS5 | Zero-ops search |
| Python | uv | Fast, deterministic |
| Lint | ruff + mypy --strict | Non-negotiable |

---

## Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- [uv](https://docs.astral.sh/uv/)

### Install
```bash
git clone <repo-url> saints-desk
cd saints-desk
make install
```

### Run
```bash
make dev          # backend + frontend (waits for backend healthz)
make start        # both in background
make stop         # stop background processes
make backend      # just backend (:8741)
make frontend     # just Vite dev server (:1420)
```

### Health Check
```bash
make doctor
```

---

## MCP Setup

### Step 1: Verify CLI
```bash
.venv/bin/saintsdesk --help
```

### Step 2: Claude Desktop
Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "saints-desk": {
      "command": "/path/to/saints-desk/.venv/bin/saintsdesk",
      "args": ["serve", "--mcp-only", "--transport", "stdio"],
      "env": { "SAINTSDESK_DATA_DIR": "/Users/you/saintsdesk" }
    }
  }
}
```

### Step 3: Claude Code
Edit `~/.claude/settings.json`, add under `mcpServers`:

```json
{
  "saints-desk": {
    "command": "/path/to/saints-desk/.venv/bin/saintsdesk",
    "args": ["serve", "--mcp-only", "--transport", "stdio"],
    "env": { "SAINTSDESK_DATA_DIR": "/Users/you/saintsdesk" }
  }
}
```

### Step 4: Restart Claude and test
Ask: "List my projects in Saint's Desk"

### MCP Tools (10)

| Tool | Description | Required Args |
|------|-------------|---------------|
| `note_list` | List notes, filter by section | — |
| `note_get` | Fetch full note as markdown | `id` |
| `note_create` | Create note in any section (including custom) | `section`, `title` |
| `note_update` | Partial update — body, title, tags, status, pinned | `id` |
| `note_append` | Append markdown to body | `id`, `content` |
| `note_delete` | Archive (default) or hard-delete (`confirm: true`) | `id` |
| `note_search` | Full-text search with ranked snippets | `query` |
| `dashboard_command_center` | Snapshot of all 7 sections | — |
| `dashboard_today` | Get or auto-create today's page | — |
| `dashboard_week` | Get or auto-create this week's page | — |

---

## REST API

17 endpoints on `http://127.0.0.1:8741`:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/healthz` | Health check |
| GET | `/notes` | List notes (`section`, `archived`, `limit`, `order_by`) |
| POST | `/notes` | Create note |
| GET | `/notes/search?q=...` | Full-text search |
| GET | `/notes/{id}` | Get note |
| PATCH | `/notes/{id}` | Partial update |
| DELETE | `/notes/{id}` | Archive (`?hard=true&confirm=true` to delete) |
| POST | `/notes/{id}/append` | Append to body |
| GET | `/dashboard` | Command center snapshot |
| GET | `/dashboard/today` | Today's page |
| GET | `/dashboard/week` | This week's page |
| GET | `/dashboard/projects` | Project summaries |
| POST | `/attachments` | Upload file |
| GET | `/attachments/{path}` | Serve attachment |
| GET | `/events` | SSE stream |
| GET | `/sections` | List all sections (built-in + custom) |
| POST | `/sections` | Create new category |

Interactive docs: `http://127.0.0.1:8741/docs`

---

## Data Directory

```
~/saintsdesk/
├── today/              ← daily pages
├── week/               ← weekly reviews
├── projects/           ← project notes
├── ideas/              ← quick captures
├── content/            ← content pipeline
├── metrics/            ← monthly metrics
├── reference/          ← permanent notes
├── journal/            ← custom category (example)
├── work/               ← custom category (example)
├── attachments/        ← pasted images
└── .saintsdesk/        ← internal (safe to delete)
    ├── index.sqlite
    ├── config.yaml
    └── logs/
```

**Portable:** delete `.saintsdesk/` — all notes remain readable.
**Sync:** iCloud, Syncthing, or git. Saint's Desk watches for external changes.

---

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `SAINTSDESK_DATA_DIR` | `~/saintsdesk` | Data directory path |
| `SAINTSDESK_LOG_JSON` | off | Set to `1` for JSON log output |

Config file: `~/saintsdesk/.saintsdesk/config.yaml`

---

## Makefile

```
make help           Show all targets
make install        Install Python + Node deps
make dev            Start backend + frontend
make start/stop     Background mode
make mcp            MCP server (stdio)
make test           Run pytest
make check          All checks (lint + mypy + tests + TS + build)
make doctor         Health check
make clean          Remove caches
```

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                        You (user)                             │
└──────────────────┬────────────────┬──────────────────────────┘
                   │ UI             │ natural language
                   ▼                ▼
         ┌──────────────────┐ ┌──────────────────┐
         │  Tauri Desktop   │ │  Claude Desktop/ │
         │  (3-pane layout) │ │  Claude Code     │
         └────────┬─────────┘ └─────────┬────────┘
                  │ HTTP :8741         │ MCP (stdio)
                  ▼                     ▼
         ┌─────────────────────────────────────┐
         │      Saint's Desk Backend           │
         │  ┌────────────┐  ┌──────────────┐   │
         │  │ REST API   │  │ MCP Server   │   │
         │  │ (FastAPI)  │  │ (stdio)      │   │
         │  └──────┬─────┘  └──────┬───────┘   │
         │         └───────┬───────┘            │
         │         ┌───────────────┐            │
         │         │  Core Logic   │            │
         │         │  (shared)     │            │
         │         └───────┬───────┘            │
         │       ┌─────────┼─────────┐          │
         │       ▼         ▼         ▼          │
         │  ┌────────┐ ┌───────┐ ┌───────┐      │
         │  │Markdown│ │SQLite │ │ Git   │      │
         │  │ files  │ │ index │ │(opt.) │      │
         │  └────────┘ └───────┘ └───────┘      │
         └─────────────────────────────────────┘
```

---

## License

MIT
