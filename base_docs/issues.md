# Issues — Saint's Desk

> Known issues, bugs, tech debt. Each entry: severity, description, workaround, target fix.

## Open

### [LOW] Vite build chunk size warning
- **Found:** 2026-04-16
- **Description:** Production build produces a 740KB JS chunk (Tiptap + lowlight). Vite warns about >500KB chunks.
- **Workaround:** Functional as-is. Can add `build.rollupOptions.output.manualChunks` to split Tiptap/lowlight into a separate chunk.
- **Target fix:** v0.2 or won't fix (acceptable for desktop app)

## Resolved

(None yet.)

---
Format:
### [severity] Short title
- **Found:** YYYY-MM-DD
- **Description:** ...
- **Workaround:** ... (or "none")
- **Target fix:** v0.X (or "won't fix")
