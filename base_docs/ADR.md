# Architecture Decision Records — Saint's Desk

> Append-only log of significant architectural decisions.

## ADR-001 — Unified notes + dashboard architecture
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** Two distinct data models (notes DB + dashboard DB) would double complexity.
- **Decision:** Every page is a markdown note. Dashboard views are filtered queries over notes.
- **Consequences:**
  - (+) Single source of truth, one storage layer
  - (+) Users can always edit any "widget" as a plain note
  - (-) Some dashboard-specific operations are less ergonomic than dedicated table stores
  - (-) Requires discipline in frontmatter schema

## ADR-002 — Tauri over Electron
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** Desktop app shell choice.
- **Decision:** Tauri 2.x, React+TypeScript frontend, Rust backend shell (minimal; just spawns Python backend).
- **Consequences:**
  - (+) ~10x smaller binary, better performance
  - (+) Native feel
  - (-) Smaller ecosystem than Electron

## ADR-003 — Plain markdown + frontmatter over custom format
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** Storage format for notes.
- **Decision:** Markdown body + YAML frontmatter, one file per note.
- **Consequences:**
  - (+) Zero lock-in, human-readable, works with any editor
  - (+) Git-friendly
  - (-) Frontmatter parsing adds overhead vs. a binary format
  - (-) Round-trip fidelity with rich editor requires careful serialization

## ADR-004 — SQLite FTS5 as index (not source of truth)
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** How to enable fast search and queries.
- **Decision:** SQLite is an index rebuilt from markdown files; files are the source of truth.
- **Consequences:**
  - (+) User can `rm -rf .saintsdesk/` and lose nothing
  - (+) External edits reconciled via file watcher + reindex
  - (-) Slight startup delay on first run or reindex

## ADR-005 — uv for Python, npm for frontend
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** Package manager choices.
- **Decision:** uv (Python), npm (frontend). Per user preference.
- **Consequences:**
  - (+) uv is fast and deterministic
  - (+) npm is universal default

## ADR-006 — UI upgraded to Apple-Notes three-pane + Notion-style dual toolbars
- **Date:** 2026-04-16
- **Status:** Accepted
- **Context:** Original §8 specified a minimal two-pane UI with slash-menu-only formatting. Gurpreet reviewed Apple Notes' interaction model and requested a richer UI.
- **Decision:** Replace §8 entirely with three-pane layout, persistent toolbar, selection bubble menu, and time-based note list grouping. Keep slash menu.
- **Consequences:**
  - (+) Closer to the daily-use experience Gurpreet wants
  - (+) Discoverable formatting without killing keyboard ergonomics
  - (-) Phase 4+5 scope expands by ~8 hours; v0.1 total becomes 41-51 hrs
  - (-) More UI surface area to iterate on; expect v0.1.1/v0.1.2 polish passes
