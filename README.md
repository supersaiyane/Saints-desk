# Saint's Desk

A personal command center that feels as fluent to write in as iOS Notes, with a dashboard as structured as Notion (for our specific scope), and Claude as a first-class co-editor — all running locally on your own machine, on top of your own files.

## What it does

- **7-section Command Center:** Today, Week, Projects, Ideas, Content, Metrics, Reference
- **Rich markdown editor** with Tiptap — headings, lists, checkboxes, tables, code blocks, images
- **Plain markdown on disk** — every note is a `.md` file with YAML frontmatter. No lock-in.
- **AI-native via MCP** — 10 tools for Claude Desktop / Claude Code to read, create, search, and update notes
- **Local-first** — no network dependency, no cloud, no accounts
- **Full-text search** via SQLite FTS5
- **Keyboard-first** — Cmd+K command palette, Cmd+N new note, Cmd+Shift+N quick capture

## Tech Stack

| Layer     | Choice              |
|-----------|---------------------|
| Shell     | Tauri 2.x           |
| Frontend  | React + TypeScript  |
| Editor    | Tiptap 2.x          |
| Styling   | Tailwind CSS        |
| Backend   | Python 3.11+ / FastAPI |
| MCP       | Anthropic MCP SDK   |
| Storage   | Markdown + YAML frontmatter |
| Index     | SQLite 3 + FTS5     |

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- [uv](https://docs.astral.sh/uv/) (Python package manager)

### Backend

```bash
uv sync --all-extras
uv run saintsdesk serve
```

The backend starts on `http://127.0.0.1:8741`. On first run, it creates `~/saintsdesk/` with 7 sections and welcome notes.

### Frontend (development)

```bash
npm install
npm run dev
```

Open `http://localhost:1420` to use the app.

### Tauri Desktop (production)

```bash
npm run tauri dev    # development
npm run tauri build  # production DMG
```

### Health Check

```bash
uv run saintsdesk doctor
```

## Claude Desktop / Claude Code Integration

Add to your MCP config:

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

### MCP Tools (10)

| Tool | Description |
|------|-------------|
| `note_list` | List notes, filtered by section |
| `note_get` | Fetch full note content |
| `note_create` | Create a new note |
| `note_update` | Partial update (body, tags, status) |
| `note_append` | Append content to a note |
| `note_delete` | Archive or hard-delete (with confirm) |
| `note_search` | Full-text search with ranked results |
| `dashboard_command_center` | Snapshot of all 7 sections |
| `dashboard_today` | Get/create today's page |
| `dashboard_week` | Get/create this week's page |

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Cmd+K | Command palette |
| Cmd+N | New note |
| Cmd+Shift+N | Quick capture (idea) |
| Cmd+T | Jump to today |
| Cmd+S | Save current note |
| Cmd+B / I | Bold / Italic |
| / | Slash menu (block picker) |

## Data Directory

All notes live as plain markdown in `~/saintsdesk/`:

```
~/saintsdesk/
├── today/          ← daily pages
├── week/           ← weekly reviews
├── projects/       ← project notes
├── ideas/          ← quick captures
├── content/        ← content pipeline
├── metrics/        ← monthly metrics
├── reference/      ← reference material
├── attachments/    ← pasted images
└── .saintsdesk/    ← SQLite index (safe to delete, rebuilt)
```

## License

MIT
