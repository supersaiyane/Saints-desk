# Saint's Desk

A personal command center that feels as fluent to write in as iOS Notes, with a dashboard as structured as Notion (for our specific scope), and Claude as a first-class co-editor — all running locally on your own machine, on top of your own files.

## What it does

- **7-section Command Center:** Today, Week, Projects, Ideas, Content, Metrics, Reference
- **Rich markdown editor** with Tiptap — headings, lists, checkboxes, tables, code blocks, images
- **Plain markdown on disk** — every note is a `.md` file with YAML frontmatter. No lock-in.
- **AI-native via MCP** — 10 tools for Claude Desktop / Claude Code to read, create, search, and update notes
- **Local-first** — no network dependency, no cloud, no accounts
- **Full-text search** via SQLite FTS5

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

```bash
# Backend
cd backend
uv sync
uv run saintsdesk serve

# Frontend + Tauri
npm install
npm run tauri dev
```

## License

MIT
