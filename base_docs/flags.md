# Feature Flags — Saint's Desk

> Toggles and experimental flags. Each entry: flag, default, controls, rationale.

## Active flags

### `git_auto_commit`
- **Default:** `false`
- **Controls:** Whether the backend runs `git add && git commit` on every note change (debounced 60s)
- **Rationale:** Most users don't want auto-commit on every keystroke; opt-in via settings

(More flags added as they're introduced.)
