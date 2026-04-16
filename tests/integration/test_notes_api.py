"""Integration tests for the Notes REST API."""

from __future__ import annotations

from collections.abc import AsyncGenerator
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from saints_desk.server import create_app


@pytest.fixture
async def client(tmp_path: Path) -> AsyncGenerator[AsyncClient, None]:
    app = create_app(data_dir=tmp_path)
    transport = ASGITransport(app=app)
    async with (
        AsyncClient(transport=transport, base_url="http://test") as c,
        app.router.lifespan_context(app),
    ):
        yield c


async def test_healthz(client: AsyncClient) -> None:
    resp = await client.get("/healthz")
    assert resp.status_code == 200
    data = resp.json()
    assert data["ok"] is True
    assert "version" in data
    assert data["notes_count"] >= 7  # scaffold creates 7


async def test_list_notes(client: AsyncClient) -> None:
    resp = await client.get("/notes")
    assert resp.status_code == 200
    notes = resp.json()
    assert isinstance(notes, list)
    assert len(notes) == 7


async def test_create_note(client: AsyncClient) -> None:
    resp = await client.post("/notes", json={
        "section": "ideas",
        "title": "Test Idea",
        "body": "Some content",
        "tags": ["test"],
    })
    assert resp.status_code == 201
    note = resp.json()
    assert note["title"] == "Test Idea"
    assert note["section"] == "ideas"
    assert "test" in note["tags"]


async def test_get_note(client: AsyncClient) -> None:
    create_resp = await client.post("/notes", json={
        "section": "projects",
        "title": "Get Test",
        "body": "Body",
    })
    note_id = create_resp.json()["id"]

    resp = await client.get(f"/notes/{note_id}")
    assert resp.status_code == 200
    assert resp.json()["title"] == "Get Test"


async def test_get_note_not_found(client: AsyncClient) -> None:
    resp = await client.get("/notes/nonexistent")
    assert resp.status_code == 404


async def test_update_note(client: AsyncClient) -> None:
    create_resp = await client.post("/notes", json={
        "section": "projects",
        "title": "Update Test",
        "body": "Original",
    })
    note_id = create_resp.json()["id"]

    resp = await client.patch(f"/notes/{note_id}", json={
        "body": "Updated body",
        "tags": ["updated"],
    })
    assert resp.status_code == 200
    assert resp.json()["body"] == "Updated body"
    assert "updated" in resp.json()["tags"]


async def test_delete_note_archive(client: AsyncClient) -> None:
    create_resp = await client.post("/notes", json={
        "section": "ideas",
        "title": "Delete Test",
    })
    note_id = create_resp.json()["id"]

    resp = await client.delete(f"/notes/{note_id}")
    assert resp.status_code == 200
    assert resp.json()["deleted"] == "archived"


async def test_delete_note_hard_requires_confirm(client: AsyncClient) -> None:
    create_resp = await client.post("/notes", json={
        "section": "ideas",
        "title": "Hard Delete Test",
    })
    note_id = create_resp.json()["id"]

    resp = await client.delete(f"/notes/{note_id}?hard=true")
    assert resp.status_code == 409


async def test_delete_note_hard_with_confirm(client: AsyncClient) -> None:
    create_resp = await client.post("/notes", json={
        "section": "ideas",
        "title": "Hard Delete Confirmed",
    })
    note_id = create_resp.json()["id"]

    resp = await client.delete(f"/notes/{note_id}?hard=true&confirm=true")
    assert resp.status_code == 200
    assert resp.json()["deleted"] == "permanent"


async def test_append_to_note(client: AsyncClient) -> None:
    create_resp = await client.post("/notes", json={
        "section": "projects",
        "title": "Append Test",
        "body": "Original content",
    })
    note_id = create_resp.json()["id"]

    resp = await client.post(f"/notes/{note_id}/append", json={
        "content": "Appended content",
    })
    assert resp.status_code == 200
    assert resp.json()["ok"] is True

    get_resp = await client.get(f"/notes/{note_id}")
    assert "Appended content" in get_resp.json()["body"]


async def test_search_notes(client: AsyncClient) -> None:
    await client.post("/notes", json={
        "section": "projects",
        "title": "Search Target",
        "body": "This contains the searchable keyword xylophone",
    })

    resp = await client.get("/notes/search?q=xylophone")
    assert resp.status_code == 200
    results = resp.json()
    assert len(results) >= 1


async def test_list_notes_filtered_by_section(client: AsyncClient) -> None:
    resp = await client.get("/notes?section=projects")
    assert resp.status_code == 200
    for note in resp.json():
        assert note["section"] == "projects"


async def test_dashboard(client: AsyncClient) -> None:
    resp = await client.get("/dashboard")
    assert resp.status_code == 200
    data = resp.json()
    assert "today" in data
    assert "projects" in data
    assert "ideas_count" in data


async def test_dashboard_today(client: AsyncClient) -> None:
    resp = await client.get("/dashboard/today")
    assert resp.status_code == 200
    data = resp.json()
    assert data["section"] == "today"


async def test_dashboard_projects(client: AsyncClient) -> None:
    resp = await client.get("/dashboard/projects")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)
