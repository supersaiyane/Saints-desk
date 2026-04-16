"""Integration tests for the MCP tools."""

from __future__ import annotations

from pathlib import Path

import pytest

from saints_desk.core.dashboard import DashboardService
from saints_desk.core.notes import NotesService
from saints_desk.core.scaffold import scaffold_if_empty
from saints_desk.mcp.tools_v01 import _dispatch
from saints_desk.models.errors import ConfirmationRequiredError
from saints_desk.storage.indexer import Indexer
from saints_desk.storage.markdown_store import MarkdownStore


@pytest.fixture
def services(tmp_path: Path) -> tuple[NotesService, DashboardService]:
    store = MarkdownStore(tmp_path)
    indexer = Indexer(tmp_path / ".saintsdesk" / "index.sqlite")
    indexer.open()
    store.ensure_sections()
    scaffold_if_empty(store, indexer)

    notes = NotesService(store, indexer)
    dashboard = DashboardService(notes)
    return notes, dashboard


async def test_note_list(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    result = await _dispatch("note_list", {}, notes, dashboard)
    assert isinstance(result, list)
    assert len(result) == 7  # scaffold notes


async def test_note_list_filtered(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    result = await _dispatch("note_list", {"section": "projects"}, notes, dashboard)
    assert all(r["section"] == "projects" for r in result)


async def test_note_create(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    result = await _dispatch("note_create", {
        "section": "ideas",
        "title": "MCP Test Idea",
        "body": "Created via MCP",
        "tags": ["mcp", "test"],
    }, notes, dashboard)
    assert result["title"] == "MCP Test Idea"
    assert "mcp" in result["tags"]


async def test_note_get(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    created = await _dispatch("note_create", {
        "section": "projects",
        "title": "MCP Get Test",
    }, notes, dashboard)

    result = await _dispatch("note_get", {"id": created["id"]}, notes, dashboard)
    assert result["title"] == "MCP Get Test"


async def test_note_update(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    created = await _dispatch("note_create", {
        "section": "projects",
        "title": "MCP Update Test",
        "body": "Original",
    }, notes, dashboard)

    result = await _dispatch("note_update", {
        "id": created["id"],
        "body": "Updated via MCP",
        "tags": ["updated"],
    }, notes, dashboard)
    assert result["body"] == "Updated via MCP"


async def test_note_append(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    created = await _dispatch("note_create", {
        "section": "projects",
        "title": "MCP Append Test",
        "body": "Original",
    }, notes, dashboard)

    result = await _dispatch("note_append", {
        "id": created["id"],
        "content": "Appended via MCP",
    }, notes, dashboard)
    assert result["ok"] is True


async def test_note_delete_archive(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    created = await _dispatch("note_create", {
        "section": "ideas",
        "title": "MCP Delete Test",
    }, notes, dashboard)

    result = await _dispatch("note_delete", {
        "id": created["id"],
    }, notes, dashboard)
    assert result["deleted"] == "archived"


async def test_note_delete_hard_requires_confirm(
    services: tuple[NotesService, DashboardService],
) -> None:
    notes, dashboard = services
    created = await _dispatch("note_create", {
        "section": "ideas",
        "title": "MCP Hard Delete Test",
    }, notes, dashboard)

    with pytest.raises(ConfirmationRequiredError):
        await _dispatch("note_delete", {
            "id": created["id"],
            "hard": True,
        }, notes, dashboard)


async def test_note_delete_hard_with_confirm(
    services: tuple[NotesService, DashboardService],
) -> None:
    notes, dashboard = services
    created = await _dispatch("note_create", {
        "section": "ideas",
        "title": "MCP Hard Delete Confirmed",
    }, notes, dashboard)

    result = await _dispatch("note_delete", {
        "id": created["id"],
        "hard": True,
        "confirm": True,
    }, notes, dashboard)
    assert result["deleted"] == "permanent"


async def test_note_search(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    await _dispatch("note_create", {
        "section": "projects",
        "title": "MCP Search Target",
        "body": "Unique keyword: zephyrophone",
    }, notes, dashboard)

    result = await _dispatch("note_search", {
        "query": "zephyrophone",
    }, notes, dashboard)
    assert len(result) >= 1
    assert result[0]["title"] == "MCP Search Target"


async def test_dashboard_command_center(
    services: tuple[NotesService, DashboardService],
) -> None:
    notes, dashboard = services
    result = await _dispatch("dashboard_command_center", {}, notes, dashboard)
    assert "today" in result
    assert "projects" in result
    assert "ideas_count" in result


async def test_dashboard_today(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    result = await _dispatch("dashboard_today", {}, notes, dashboard)
    assert result["section"] == "today"


async def test_dashboard_week(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    result = await _dispatch("dashboard_week", {}, notes, dashboard)
    assert result["section"] == "week"


async def test_unknown_tool(services: tuple[NotesService, DashboardService]) -> None:
    notes, dashboard = services
    with pytest.raises(ValueError, match="Unknown tool"):
        await _dispatch("nonexistent_tool", {}, notes, dashboard)
