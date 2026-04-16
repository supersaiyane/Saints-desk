# Features — Saint's Desk

> All features, with status. Source of truth for "does Saint's Desk do X?"

## v0.1 Shipped

### Backend (Phases 1-3)
- [x] Markdown store with atomic writes (tmp+fsync+rename)
- [x] SQLite FTS5 index with query escaping
- [x] 7-section Command Center scaffolding on first run
- [x] File watcher for external changes (watchdog)
- [x] NotesService CRUD + search + append
- [x] DashboardService with auto-create today/week
- [x] AttachmentsService with path traversal protection
- [x] REST API — 17 endpoints
- [x] SSE events for real-time updates
- [x] 10 MCP tools (stdio server, logs to stderr)
- [x] Full error taxonomy (§11): NOTE_NOT_FOUND, CONFIRMATION_REQUIRED, VALIDATION_ERROR, ATTACHMENT_TOO_LARGE, etc.
- [x] Structured logging with JSON mode + redaction processor
- [x] Git auto-commit (optional, 60s debounce, wired to NotesService)
- [x] `saintsdesk doctor` CLI health check
- [x] Custom categories — `GET/POST /sections`, dynamic folder creation

### Frontend — Three-Pane Layout (§8 Addendum)
- [x] SectionsPane (left, 220px): dynamic sections from API, All Notes/Pinned/Archived
- [x] NoteList (middle, 300px): time-grouped (Today/Yesterday/7d/30d/Monthly), filter, inline quick-create
- [x] Editor (right, fills): title, tags, persistent toolbar, body (720px max-width), status footer

### Rich Editor (Tiptap 2.x)
- [x] StarterKit: headings H1-H3, bold, italic, strikethrough, inline code, blockquotes, hr
- [x] Task lists with checkboxes (round-trip as `- [ ]` / `- [x]`)
- [x] Tables: grid picker (10x10), resizable columns, add/delete row/column, cell selection
- [x] Code blocks with syntax highlighting (lowlight)
- [x] Images: paste from clipboard, drag-drop, URL insert
- [x] Links: Cmd+K, auto-detect
- [x] Underline extension
- [x] Text color (9-color palette)
- [x] Highlight / background color (9-color palette, multicolor)
- [x] Text alignment: left / center / right
- [x] Markdown serializer (Tiptap JSON → canonical markdown)
- [x] Markdown parser (markdown → HTML for Tiptap setContent)

### Toolbars
- [x] Persistent toolbar: block type dropdown, colors, alignment, quick inserts, undo/redo
- [x] Selection popup (bubble menu): B/I/U/S/Code/Link/Highlight on text selection
- [x] Slash menu: type `/` for 10 block types
- [x] Table controls: appear in toolbar when cursor is in table

### Productivity
- [x] Quick Capture (Cmd+Shift+N) → instant idea to Ideas section
- [x] Command Palette (Cmd+K) — real FTS5 search + commands
- [x] Keyboard shortcuts: Cmd+N, Cmd+Shift+N, Cmd+K, Cmd+T, Cmd+S, Cmd+B/I
- [x] Auto-save (1.5s debounce) + Cmd+S manual save
- [x] Delete (archive) with confirmation modal
- [x] Close note button
- [x] Create Category modal (FolderPlus icon in sections pane)
- [x] Inline note creation (+ button in note list → type title → Enter)

## v0.2 Planned
- [ ] Structured tables (typed columns, single view)
- [ ] Filters + sorts + column visibility
- [ ] Backlinks panel
- [ ] Saved queries
- [ ] Settings UI
- [ ] 4 new MCP tools
- [ ] Drag-and-drop notes between sections
- [ ] Pane resize + collapse (Cmd+Shift+S / Cmd+Shift+L)
- [ ] Dark mode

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
