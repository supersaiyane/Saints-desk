"""Dashboard service — command center views."""

from __future__ import annotations

from datetime import UTC, datetime

import structlog

from saints_desk.core.notes import NotesService
from saints_desk.models.note import CommandCenterSnapshot, Note, ProjectSummary, Section

logger = structlog.get_logger()


class DashboardService:
    """Provides dashboard views over notes."""

    def __init__(self, notes_service: NotesService) -> None:
        self._notes = notes_service

    async def command_center(self) -> CommandCenterSnapshot:
        """Get a snapshot of all 7 Command Center sections."""
        today = await self._get_or_create_today()
        week = await self._get_or_create_week()
        projects = await self.projects_summary()
        ideas = await self._notes.list_notes(section="ideas", limit=100)
        content = await self._notes.list_notes(section="content", limit=30)
        metrics = await self._notes.list_notes(section="metrics", limit=5)
        reference = await self._notes.list_notes(section="reference", limit=100)

        return CommandCenterSnapshot(
            today=today,
            week=week,
            projects=projects,
            ideas_count=len(ideas),
            content_upcoming=len(content),
            recent_metrics=[m.title for m in metrics],
            reference_count=len(reference),
        )

    async def today(self) -> Note:
        """Fetch or create today's page."""
        return await self._get_or_create_today()

    async def this_week(self) -> Note:
        """Fetch or create this week's page."""
        return await self._get_or_create_week()

    async def projects_summary(self) -> list[ProjectSummary]:
        """List active project summaries."""
        projects = await self._notes.list_notes(section="projects", order_by="updated_at")
        return [
            ProjectSummary(
                id=p.id,
                title=p.title,
                status=p.status,
                tags=p.tags,
                updated_at=p.updated_at,
                preview=p.body[:200] if p.body else "",
            )
            for p in projects
        ]

    async def ideas_inbox(self, limit: int = 20) -> list[Note]:
        """List recent ideas."""
        return await self._notes.list_notes(
            section="ideas", limit=limit, order_by="created_at", order="DESC"
        )

    async def content_pipeline(self, days_ahead: int = 30) -> list[Note]:
        """List content notes."""
        return await self._notes.list_notes(section="content", limit=50)

    async def _get_or_create_today(self) -> Note:
        """Get today's note or create it with template."""
        now = datetime.now(tz=UTC)
        today_title = now.strftime("%Y-%m-%d")

        existing = await self._notes.list_notes(section="today", limit=10)
        for note in existing:
            if note.title == today_title:
                return note

        return await self._notes.create(
            section=Section.TODAY.value,
            title=today_title,
            body=_today_template(),
        )

    async def _get_or_create_week(self) -> Note:
        """Get this week's note or create it with template."""
        now = datetime.now(tz=UTC)
        week_title = now.strftime("%G-W%V")

        existing = await self._notes.list_notes(section="week", limit=10)
        for note in existing:
            if note.title == week_title:
                return note

        return await self._notes.create(
            section=Section.WEEK.value,
            title=week_title,
            body=_week_template(),
        )


def _today_template() -> str:
    return """## Energy level
-

## The one thing
-

## Doing today
- [ ]

## Blocked
-

## Captured
-"""


def _week_template() -> str:
    return """## Wins this week
-

## Project status
| Project | Status | Next action |
|---------|--------|-------------|
| -       | -      | -           |

## Focus areas
-

## Content shipping
-"""
