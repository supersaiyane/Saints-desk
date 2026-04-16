# Issues — Saint's Desk

> Known issues, bugs, tech debt. Each entry: severity, description, workaround, target fix.

## Open

### [LOW] Vite build chunk size warning
- **Found:** 2026-04-16
- **Description:** Production build produces a ~740KB JS chunk (Tiptap + lowlight + extensions). Vite warns about >500KB chunks.
- **Workaround:** Functional as-is. Can add `build.rollupOptions.output.manualChunks` to split Tiptap/lowlight into a separate chunk.
- **Target fix:** v0.2 or won't fix (acceptable for desktop app)

### [LOW] note_append inserts extra blank line
- **Found:** 2026-04-16
- **Description:** After append, the body has `\n\n` between original content and new content, which can look like a triple newline after frontmatter round-trip.
- **Workaround:** Cosmetic only. Manual cleanup.
- **Target fix:** v0.1 patch (low priority)

### [LOW] Pinned and Archived virtual buckets not fully wired
- **Found:** 2026-04-16
- **Description:** Sections pane shows Pinned and Archived items, but clicking them doesn't fetch pinned/archived notes — the note list shows empty or all notes.
- **Workaround:** Use the regular sections to find notes.
- **Target fix:** v0.2 (needs backend `GET /notes?pinned=true` and `GET /notes?archived=true` queries)

## Resolved

### [MEDIUM] FTS5 apostrophe crash — FIXED
- **Found:** 2026-04-16
- **Description:** `note_search("saint's desk")` returned `fts5: syntax error near "'"`.
- **Fix:** Escape FTS5 queries by wrapping each token in double quotes via `_escape_fts_query()`.
- **Resolved:** 2026-04-16

### [MEDIUM] MCP stdout corruption — FIXED
- **Found:** 2026-04-16
- **Description:** structlog wrote logs to stdout, corrupting MCP stdio JSON-RPC protocol.
- **Fix:** Added `stderr_only=True` to `setup_logging()` for MCP mode.
- **Resolved:** 2026-04-16

### [MEDIUM] Sidebar disappears on paste — FIXED
- **Found:** 2026-04-16
- **Description:** Pasting long content pushed sidebar off-screen.
- **Fix:** Added `shrink-0` to sidebar, `min-w-0` + `overflow-x-hidden` to editor area.
- **Resolved:** 2026-04-16

### [MEDIUM] Archive causes blank screen — FIXED
- **Found:** 2026-04-16
- **Description:** Delete confirmation modal stayed open after archive, showing blank backdrop.
- **Fix:** Close modal before async delete; useEffect auto-closes on activeNote becoming null.
- **Resolved:** 2026-04-16

### [MEDIUM] Create Category button not working — FIXED
- **Found:** 2026-04-16
- **Description:** Click events on the Create button in the modal were not firing.
- **Fix:** Added stopPropagation, bumped z-index to 100, async handling with loading state.
- **Resolved:** 2026-04-16

### [MEDIUM] Toolbar dropdowns not working — FIXED
- **Found:** 2026-04-16
- **Description:** Block type dropdown, color picker, highlight picker failed to open or closed immediately.
- **Fix:** Changed all toolbar buttons from onClick to onMouseDown with preventDefault to prevent Tiptap focus loss. Added click-outside-to-close.
- **Resolved:** 2026-04-16

---
Format:
### [severity] Short title
- **Found:** YYYY-MM-DD
- **Description:** ...
- **Workaround:** ... (or "none")
- **Target fix:** v0.X (or "won't fix")
