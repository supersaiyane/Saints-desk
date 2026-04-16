"""First-run scaffolding — creates 7 sections with welcome notes."""

from __future__ import annotations

from datetime import UTC, datetime

import structlog

from saints_desk.models.note import Note, Section
from saints_desk.storage.indexer import Indexer
from saints_desk.storage.markdown_store import MarkdownStore

logger = structlog.get_logger()

WELCOME_NOTES: list[dict[str, object]] = [
    {
        "section": Section.TODAY,
        "title": datetime.now(tz=UTC).strftime("%Y-%m-%d"),
        "body": """## Energy level
-

## The one thing
-

## Doing today
- [ ] Set up Saint's Desk
- [ ] Explore the 7 sections

## Blocked
-

## Captured
-
""",
    },
    {
        "section": Section.WEEK,
        "title": datetime.now(tz=UTC).strftime("%G-W%V"),
        "body": """## Wins this week
-

## Project status
| Project | Status | Next action |
|---------|--------|-------------|
| -       | -      | -           |

## Focus areas
-

## Content shipping
-
""",
    },
    {
        "section": Section.PROJECTS,
        "title": "Getting Started",
        "tags": ["onboarding"],
        "status": "active",
        "body": """# Getting Started with Saint's Desk

Welcome to your personal command center.

## How it works
- Every page is a markdown file in `~/saintsdesk/`
- The 7 sections organize your work: Today, Week, Projects, Ideas, Content, Metrics, Reference
- Claude can read and write notes via the MCP tools
- All data stays local on your machine

## Next steps
- [ ] Create your first project note
- [ ] Try the quick capture (Cmd+Shift+N)
- [ ] Connect Claude Desktop via MCP
""",
    },
    {
        "section": Section.IDEAS,
        "title": "Example Idea",
        "body": """An example idea note. Use Cmd+Shift+N to quickly capture ideas.

Ideas are timestamped and sorted by creation date.
""",
    },
    {
        "section": Section.CONTENT,
        "title": "Content Pipeline",
        "tags": ["template"],
        "body": """# Content Pipeline

Track your content creation workflow here.

| Title | Platform | Status | Scheduled |
|-------|----------|--------|-----------|
| -     | -        | -      | -         |
""",
    },
    {
        "section": Section.METRICS,
        "title": datetime.now(tz=UTC).strftime("%Y-%m"),
        "body": """# Metrics — {month}

## Key numbers
| Metric | Current | Target | Delta |
|--------|---------|--------|-------|
| -      | -       | -      | -     |

## Notes
-
""".format(month=datetime.now(tz=UTC).strftime("%B %Y")),
    },
    {
        "section": Section.REFERENCE,
        "title": "Brand Kit",
        "tags": ["reference"],
        "body": """# Brand Kit

Store your brand guidelines, recurring templates, and reference material here.
""",
    },
]


def scaffold_if_empty(store: MarkdownStore, indexer: Indexer) -> bool:
    """Create the 7-section Command Center if the data directory is empty.

    Returns True if scaffolding was performed, False if data already exists.
    """
    existing = store.read_all()
    if existing:
        logger.info("scaffold_skipped", reason="notes_already_exist", count=len(existing))
        return False

    store.ensure_sections()
    now = datetime.now(tz=UTC)

    for note_data in WELCOME_NOTES:
        section = note_data["section"]
        assert isinstance(section, Section)
        title = str(note_data.get("title", "Untitled"))
        body = str(note_data.get("body", ""))
        tags_raw = note_data.get("tags", [])
        tags = list(tags_raw) if isinstance(tags_raw, list) else []
        status = note_data.get("status")
        status_str = str(status) if status is not None else None

        note = Note(
            id=store.generate_id(),
            title=title,
            section=section,
            tags=tags,
            status=status_str,
            created_at=now,
            updated_at=now,
            body=body,
        )
        path = store.write_note(note)
        indexer.upsert(note, path)

    logger.info("scaffold_complete", notes_created=len(WELCOME_NOTES))
    return True
