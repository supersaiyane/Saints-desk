# Saint's Desk

A personal command center that feels as fluent to write in as iOS Notes, with a dashboard as structured as Notion (for our specific scope), and Claude as a first-class co-editor — all running locally on your own machine, on top of your own files.

## Features

### 7-Section Command Center
Every section is pre-scaffolded on first run with templates:

| Section | Purpose | Auto-creates |
|---------|---------|-------------|
| **Today** | Daily page — energy, tasks, captures | New file each day (`YYYY-MM-DD.md`) |
| **Week** | Weekly review — wins, project status, focus | New file each ISO week (`YYYY-WNN.md`) |
| **Projects** | One note per project — status, next actions, log | On demand |
| **Ideas** | Quick captures, timestamped | Via Cmd+Shift+N |
| **Content** | Content pipeline — drafts, scheduled posts | On demand |
| **Metrics** | Monthly metrics — key numbers, targets | One per month |
| **Reference** | Brand kit, templates, permanent notes | On demand |

### Rich Markdown Editor (Tiptap 2.x)
- **Text formatting:** Headings (H1-H3), bold, italic, strikethrough, inline code
- **Lists:** Bullet, numbered, task lists with checkboxes (`- [ ]` / `- [x]`)
- **Blocks:** Code blocks with syntax highlighting, blockquotes, horizontal rules
- **Tables:** GFM-compatible markdown tables
- **Images:** Paste from clipboard or drag-and-drop (stored in `attachments/`)
- **Links:** Cmd+K to insert, auto-detect URLs
- **Slash menu:** Type `/` to pick block types (headings, lists, code, table, etc.)
- **Markdown shortcuts:** `# ` for heading, `**` for bold, `- [ ]` for checkbox

### Plain Markdown on Disk
Every note is a `.md` file with YAML frontmatter. No proprietary format, no lock-in. If Saint's Desk disappears, every file is readable in any text editor.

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
- [ ] Task one
- [x] Task two
```

### AI-Native via MCP (10 Tools)
Claude Desktop and Claude Code can read, create, search, and update your notes via the Model Context Protocol. See [MCP Setup](#mcp-setup) below.

### Full-Text Search
SQLite FTS5 index for instant search across all notes. The index is derived from your files — delete it anytime and it rebuilds on next start.

### Keyboard-First
| Shortcut | Action |
|----------|--------|
| `Cmd+K` | Command palette — fuzzy search notes + commands |
| `Cmd+N` | Create new note (pick section + title) |
| `Cmd+Shift+N` | Quick capture — instant idea, saved to Ideas |
| `Cmd+T` | Jump to today's page |
| `Cmd+S` | Save current note |
| `Cmd+B` | Bold |
| `Cmd+I` | Italic |
| `Cmd+Shift+7` | Numbered list |
| `/` | Slash menu (block type picker) |

### Auto-Save
Notes auto-save 1.5 seconds after you stop typing. Also saves on Cmd+S and before closing.

### Git Auto-Commit (Optional)
When enabled, Saint's Desk commits changes to git with a 60-second debounce. Off by default. Enable via `config.yaml` or environment variable.

### File Watcher
External edits (e.g., editing a note in VS Code) are detected and re-indexed automatically. The sidebar and editor update in real-time via Server-Sent Events.

---

## Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Shell | Tauri 2.x | ~10x smaller than Electron, native feel |
| Frontend | React + TypeScript | Tiptap integrates cleanly |
| Editor | Tiptap 2.x | Rich markdown-compatible editing |
| Styling | Tailwind CSS | Fast iteration |
| State | Zustand | Lightweight, no Redux ceremony |
| Backend | Python 3.11+ / FastAPI | Async, Pydantic-native |
| MCP | Anthropic MCP SDK (Python) | Official SDK |
| Storage | Markdown + YAML frontmatter | Plain text, portable |
| Index | SQLite 3 + FTS5 | Zero-ops search |
| Python tooling | uv | Modern, fast, deterministic |
| Lint/format | ruff | Does both |
| Type check | mypy --strict | Non-negotiable |

---

## Setup

### Prerequisites

- **Python 3.11+**
- **Node.js 18+**
- **[uv](https://docs.astral.sh/uv/)** — Python package manager

### Install

```bash
git clone <repo-url> saints-desk
cd saints-desk
make install          # installs Python + Node dependencies
```

Or manually:
```bash
uv sync --all-extras  # Python
npm install           # Node
```

### Run (Development)

```bash
make dev
```

This starts:
- Backend on `http://127.0.0.1:8741` (waits for healthz before proceeding)
- Frontend on `http://localhost:1420`

On first run, the backend creates `~/saintsdesk/` with 7 sections and welcome notes.

### Run (Individual)

```bash
make backend    # just the Python backend (:8741)
make frontend   # just the Vite dev server (:1420)
```

### Run (Background)

```bash
make start      # start both in background
make stop       # stop both
```

### Tauri Desktop App

```bash
make tauri-dev      # development (hot reload)
make tauri-build    # production DMG
```

### Health Check

```bash
make doctor
# or
uv run saintsdesk doctor
```

Output:
```
  Saint's Desk Doctor

  [OK] Data directory exists: /Users/you/saintsdesk
  [OK] Section 'today': 3 notes
  [OK] Section 'projects': 5 notes
  [OK] Index exists: /Users/you/saintsdesk/.saintsdesk/index.sqlite
  [OK] Python 3.13.0

  All checks passed.
```

---

## MCP Setup

Saint's Desk ships an MCP server that Claude Desktop and Claude Code can use to read and write your notes.

### Step 1: Verify the CLI works

```bash
/path/to/saints-desk/.venv/bin/saintsdesk --help
```

You should see `serve` and `doctor` commands.

### Step 2: Add to Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "saints-desk": {
      "command": "/Users/you/saints-desk/.venv/bin/saintsdesk",
      "args": ["serve", "--mcp-only", "--transport", "stdio"],
      "env": {
        "SAINTSDESK_DATA_DIR": "/Users/you/saintsdesk"
      }
    }
  }
}
```

Replace `/Users/you/saints-desk` with your actual repo path.

### Step 3: Add to Claude Code

Edit `~/.claude/settings.json` and add under `mcpServers`:

```json
{
  "mcpServers": {
    "saints-desk": {
      "command": "/Users/you/saints-desk/.venv/bin/saintsdesk",
      "args": ["serve", "--mcp-only", "--transport", "stdio"],
      "env": {
        "SAINTSDESK_DATA_DIR": "/Users/you/saintsdesk"
      }
    }
  }
}
```

### Step 4: Restart Claude

Restart Claude Desktop for changes to take effect. Claude Code picks it up on next session.

### Step 5: Test

In Claude Desktop or Claude Code, ask:

> "List my projects in Saint's Desk"

Claude should call `note_list` with `section: "projects"` and return your project notes.

### MCP Tools Reference

| Tool | Description | Required Args |
|------|-------------|---------------|
| `note_list` | List notes with optional section filter | — |
| `note_get` | Fetch a note's full markdown content | `id` |
| `note_create` | Create a new note in a section | `section`, `title` |
| `note_update` | Partial update — body, title, tags, status, pinned | `id` |
| `note_append` | Append markdown to a note's body | `id`, `content` |
| `note_delete` | Archive (default) or hard-delete with `confirm: true` | `id` |
| `note_search` | Full-text search with ranked snippets | `query` |
| `dashboard_command_center` | Snapshot of all 7 sections | — |
| `dashboard_today` | Get or auto-create today's daily page | — |
| `dashboard_week` | Get or auto-create this week's page | — |

### Example MCP Interactions

**"What am I working on?"**
Claude calls `dashboard_command_center` → gets projects, today's tasks, idea count, upcoming content.

**"Add a new idea: build a CLI for note export"**
Claude calls `note_create` with `section: "ideas"`, `title: "Build a CLI for note export"`.

**"Append to my Jogi Explains project: Episode 13 script is done"**
Claude calls `note_search` for "Jogi Explains" → gets the ID → calls `note_append` with the update.

**"Search my notes for anything about observability"**
Claude calls `note_search` with `query: "observability"` → returns ranked results with snippets.

---

## REST API

The backend exposes a REST API on `http://127.0.0.1:8741` (same endpoints the MCP tools call internally):

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/healthz` | Health check (version, notes count) |
| `GET` | `/notes` | List notes (query: `section`, `archived`, `limit`, `order_by`) |
| `POST` | `/notes` | Create note |
| `GET` | `/notes/search?q=...` | Full-text search |
| `GET` | `/notes/{id}` | Get note by ID |
| `PATCH` | `/notes/{id}` | Partial update |
| `DELETE` | `/notes/{id}` | Archive (or `?hard=true&confirm=true` to delete) |
| `POST` | `/notes/{id}/append` | Append to body |
| `GET` | `/dashboard` | Command center snapshot |
| `GET` | `/dashboard/today` | Today's page (auto-creates) |
| `GET` | `/dashboard/week` | This week's page (auto-creates) |
| `GET` | `/dashboard/projects` | Project summaries |
| `POST` | `/attachments` | Upload image/file |
| `GET` | `/attachments/{path}` | Serve attachment |
| `GET` | `/events` | SSE stream for real-time updates |

Interactive docs: `http://127.0.0.1:8741/docs` (Swagger UI).

---

## Data Directory

All notes live as plain markdown in `~/saintsdesk/`:

```
~/saintsdesk/
├── today/              ← daily pages (YYYY-MM-DD.md)
├── week/               ← weekly reviews (YYYY-WNN.md)
├── projects/           ← one file per project
├── ideas/              ← timestamped captures
├── content/            ← content pipeline
├── metrics/            ← monthly metrics
├── reference/          ← permanent reference notes
├── attachments/        ← pasted images (YYYY/MM/uuid.png)
│   └── 2026/04/
└── .saintsdesk/        ← internal (safe to delete, rebuilt on start)
    ├── index.sqlite    ← FTS5 search index
    ├── config.yaml     ← user preferences
    └── logs/           ← structured logs
```

**Portable:** Delete `.saintsdesk/` and all notes remain readable. The index rebuilds automatically on next start.

**Sync:** Use iCloud Drive, Syncthing, or git to sync `~/saintsdesk/` across devices. Saint's Desk watches for external changes and re-indexes.

---

## Makefile Targets

```
make help              Show all targets
make install           Install Python + Node dependencies
make dev               Start backend + frontend (dev mode)
make start             Start both in background
make stop              Stop background processes
make backend           Start Python backend only
make frontend          Start Vite dev server only
make mcp               Start MCP server (stdio, for Claude)
make build             Build frontend for production
make tauri-dev         Run Tauri desktop app (dev)
make tauri-build       Build Tauri DMG (production)
make test              Run all Python tests
make test-quick        Run tests (quiet)
make test-cov          Run tests with coverage
make lint              Run ruff linter
make lint-fix          Auto-fix lint issues
make fmt               Format Python code
make typecheck         Run mypy
make typecheck-frontend  Run TypeScript check
make check             Run ALL checks (lint + mypy + tests + TS + build)
make doctor            Health check
make reindex           Delete and rebuild search index
make clean             Remove caches and build artifacts
make clean-all         Full clean (including node_modules, .venv)
make open-data         Open ~/saintsdesk in Finder
```

---

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `SAINTSDESK_DATA_DIR` | `~/saintsdesk` | Path to the data directory |
| `SAINTSDESK_LOG_JSON` | `false` | Set to `1` for JSON log output |

### Config File

`~/saintsdesk/.saintsdesk/config.yaml` (created on first run):

```yaml
data_dir: ~/saintsdesk
host: 127.0.0.1
port: 8741
git_auto_commit: false
log_level: INFO
```

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                      You (user)                               │
└──────────────────┬────────────────┬──────────────────────────┘
                   │ UI             │ natural language
                   ▼                ▼
         ┌──────────────────┐ ┌──────────────────┐
         │  Tauri Desktop   │ │  Claude Desktop/ │
         │  App (frontend)  │ │  Claude Code     │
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
         │                 ▼                    │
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

**Key principle:** REST API and MCP server share the exact same core logic. No divergence.

---

## License

MIT
