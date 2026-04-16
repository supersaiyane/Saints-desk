# Feature Flags — Saint's Desk

> Toggles and experimental flags. Each entry: flag, default, controls, rationale.

## Active flags

### `git_auto_commit`
- **Default:** `false`
- **Controls:** Whether the backend runs `git add && git commit` on every note change (debounced 60s)
- **Rationale:** Most users don't want auto-commit on every keystroke; opt-in via settings
- **Wired:** NotesService calls `auto_commit()` after create/update/delete/append when enabled

### `SAINTSDESK_LOG_JSON`
- **Default:** not set (console renderer)
- **Controls:** Set to `1` or `true` to switch structlog to JSON output
- **Rationale:** JSON logs for machine parsing in production; console for development readability

### `SAINTSDESK_DATA_DIR`
- **Default:** `~/saintsdesk`
- **Controls:** Override the data directory path
- **Rationale:** Allow different data locations (e.g., for testing, or syncing via a specific folder)
