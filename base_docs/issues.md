# Issues — Saint's Desk

> Known issues, bugs, tech debt. Each entry: severity, description, workaround, target fix.

## Open

### [LOW] Vite build chunk size warning
- **Found:** 2026-04-16
- **Description:** Production build produces a 740KB JS chunk (Tiptap + lowlight). Vite warns about >500KB chunks.
- **Workaround:** Functional as-is. Can add `build.rollupOptions.output.manualChunks` to split Tiptap/lowlight into a separate chunk.
- **Target fix:** v0.2 or won't fix (acceptable for desktop app)

### [LOW] note_append inserts extra blank line
- **Found:** 2026-04-16
- **Description:** After append, the body has `\n\n` between original content and new content, which can look like a triple newline after frontmatter round-trip.
- **Workaround:** Cosmetic only. Manual cleanup.
- **Target fix:** v0.1 patch (low priority)

## Resolved

### [MEDIUM] FTS5 apostrophe crash — FIXED
- **Found:** 2026-04-16
- **Description:** `note_search("saint's desk")` returned `fts5: syntax error near "'"`. Raw user queries were passed directly to FTS5 MATCH.
- **Fix:** Escape FTS5 queries by wrapping each token in double quotes via `_escape_fts_query()`.
- **Resolved:** 2026-04-16

### [MEDIUM] MCP stdout corruption — FIXED
- **Found:** 2026-04-16
- **Description:** structlog wrote human-readable logs to stdout, corrupting MCP stdio JSON-RPC protocol. Error: `Unexpected token '', "2026-0"... is not valid JSON`.
- **Fix:** Added `stderr_only=True` to `setup_logging()` for MCP mode. Logs now go to stderr.
- **Resolved:** 2026-04-16

### [MEDIUM] Sidebar disappears on paste — FIXED
- **Found:** 2026-04-16
- **Description:** Pasting long content pushed sidebar off-screen because editor flex area had no overflow constraints.
- **Fix:** Added `shrink-0` to sidebar, `min-w-0` + `overflow-x-hidden` to editor area.
- **Resolved:** 2026-04-16

---
Format:
### [severity] Short title
- **Found:** YYYY-MM-DD
- **Description:** ...
- **Workaround:** ... (or "none")
- **Target fix:** v0.X (or "won't fix")
