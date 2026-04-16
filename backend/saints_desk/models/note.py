"""Note model."""

from __future__ import annotations

from datetime import datetime  # noqa: TC003 — Pydantic needs this at runtime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict


class Section(StrEnum):
    """Valid note sections matching the 7 Command Center folders."""

    TODAY = "today"
    WEEK = "week"
    PROJECTS = "projects"
    IDEAS = "ideas"
    CONTENT = "content"
    METRICS = "metrics"
    REFERENCE = "reference"


class Note(BaseModel):
    """A single note with frontmatter and body."""

    model_config = ConfigDict(extra="allow")

    id: str
    title: str
    section: Section
    tags: list[str] = []
    status: str | None = None
    pinned: bool = False
    archived: bool = False
    created_at: datetime
    updated_at: datetime
    body: str = ""


class SearchHit(BaseModel):
    """A search result with relevance info."""

    note: Note
    snippet: str
    rank: float


class ProjectSummary(BaseModel):
    """Summary of a project note for dashboard views."""

    id: str
    title: str
    status: str | None
    tags: list[str]
    updated_at: datetime
    preview: str


class CommandCenterSnapshot(BaseModel):
    """Full snapshot of all 7 Command Center sections."""

    today: Note | None
    week: Note | None
    projects: list[ProjectSummary]
    ideas_count: int
    content_upcoming: int
    recent_metrics: list[str]
    reference_count: int
