"""v0.1 MCP tools — 10 tools for notes and dashboard operations."""

from __future__ import annotations

import json
from typing import Any

from mcp.server import Server
from mcp.types import TextContent, Tool

from saints_desk.core.dashboard import DashboardService
from saints_desk.core.notes import NotesService
from saints_desk.models.errors import ConfirmationRequiredError, NoteNotFoundError


def register_tools(server: Server, notes: NotesService, dashboard: DashboardService) -> None:
    """Register all v0.1 MCP tools on the server."""

    @server.list_tools()  # type: ignore[no-untyped-call,untyped-decorator]
    async def list_tools() -> list[Tool]:
        return [
            Tool(
                name="note_list",
                description="List notes, optionally filtered by section, with title/id/preview.",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "section": {
                            "type": "string",
                            "description": "Filter by section",
                        },
                        "archived": {"type": "boolean", "default": False},
                        "limit": {"type": "integer", "default": 50},
                        "order_by": {"type": "string", "default": "updated_at"},
                        "order": {"type": "string", "enum": ["ASC", "DESC"], "default": "DESC"},
                    },
                },
            ),
            Tool(
                name="note_get",
                description="Fetch a note's full content as markdown.",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "id": {"type": "string", "description": "Note ULID"},
                    },
                    "required": ["id"],
                },
            ),
            Tool(
                name="note_create",
                description="Create a new note in a section.",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "section": {
                            "type": "string",
                            "description": "Section name",
                            "enum": [
                                "today", "week", "projects", "ideas",
                                "content", "metrics", "reference",
                            ],
                        },
                        "title": {"type": "string"},
                        "body": {"type": "string", "default": ""},
                        "tags": {"type": "array", "items": {"type": "string"}, "default": []},
                        "status": {"type": "string"},
                    },
                    "required": ["section", "title"],
                },
            ),
            Tool(
                name="note_update",
                description="Update a note's body and/or frontmatter (partial).",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "id": {"type": "string"},
                        "body": {"type": "string"},
                        "title": {"type": "string"},
                        "tags": {"type": "array", "items": {"type": "string"}},
                        "status": {"type": "string"},
                        "pinned": {"type": "boolean"},
                    },
                    "required": ["id"],
                },
            ),
            Tool(
                name="note_append",
                description="Append markdown content to a note's body.",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "id": {"type": "string"},
                        "content": {"type": "string"},
                    },
                    "required": ["id", "content"],
                },
            ),
            Tool(
                name="note_delete",
                description="Archive or permanently delete a note (requires confirm=true).",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "id": {"type": "string"},
                        "confirm": {"type": "boolean", "default": False},
                        "hard": {"type": "boolean", "default": False},
                    },
                    "required": ["id"],
                },
            ),
            Tool(
                name="note_search",
                description="Full-text search notes. Returns ranked results with snippets.",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "query": {"type": "string"},
                        "section": {"type": "string"},
                        "limit": {"type": "integer", "default": 20},
                    },
                    "required": ["query"],
                },
            ),
            Tool(
                name="dashboard_command_center",
                description="Get a snapshot of all 7 Command Center sections.",
                inputSchema={"type": "object", "properties": {}},
            ),
            Tool(
                name="dashboard_today",
                description="Fetch or create today's Today page.",
                inputSchema={"type": "object", "properties": {}},
            ),
            Tool(
                name="dashboard_week",
                description="Fetch or create this week's Week page (ISO week).",
                inputSchema={"type": "object", "properties": {}},
            ),
        ]

    @server.call_tool()  # type: ignore[untyped-decorator]
    async def call_tool(name: str, arguments: dict[str, Any] | None) -> list[TextContent]:
        args = arguments or {}
        try:
            result = await _dispatch(name, args, notes, dashboard)
            return [TextContent(type="text", text=json.dumps(result, default=str))]
        except NoteNotFoundError as e:
            return [TextContent(
                type="text",
                text=json.dumps({
                    "error": {"code": "NOTE_NOT_FOUND", "message": str(e), "retriable": False}
                }),
            )]
        except ConfirmationRequiredError as e:
            return [TextContent(
                type="text",
                text=json.dumps({
                    "error": {
                        "code": "CONFIRMATION_REQUIRED",
                        "message": str(e),
                        "next_step": "Set confirm=true to proceed with deletion",
                        "retriable": True,
                    }
                }),
            )]
        except Exception as e:
            return [TextContent(
                type="text",
                text=json.dumps({
                    "error": {"code": "INTERNAL_ERROR", "message": str(e), "retriable": False}
                }),
            )]


async def _dispatch(
    name: str,
    args: dict[str, Any],
    notes: NotesService,
    dashboard: DashboardService,
) -> Any:
    """Dispatch a tool call to the appropriate service method."""
    if name == "note_list":
        result = await notes.list_notes(
            section=args.get("section"),
            archived=args.get("archived", False),
            limit=args.get("limit", 50),
            order_by=args.get("order_by", "updated_at"),
            order=args.get("order", "DESC"),
        )
        return [
            {
                "id": n.id,
                "title": n.title,
                "section": n.section.value,
                "preview": n.body[:200] if n.body else "",
                "tags": n.tags,
                "updated_at": n.updated_at.isoformat(),
            }
            for n in result
        ]

    if name == "note_get":
        note = await notes.get(args["id"])
        return note.model_dump(mode="json")

    if name == "note_create":
        note = await notes.create(
            section=args["section"],
            title=args["title"],
            body=args.get("body", ""),
            tags=args.get("tags"),
            status=args.get("status"),
        )
        return note.model_dump(mode="json")

    if name == "note_update":
        note = await notes.update(
            note_id=args["id"],
            body=args.get("body"),
            title=args.get("title"),
            tags=args.get("tags"),
            status=args.get("status"),
            pinned=args.get("pinned"),
        )
        return note.model_dump(mode="json")

    if name == "note_append":
        note = await notes.append(args["id"], args["content"])
        return {"ok": True, "id": note.id}

    if name == "note_delete":
        delete_result = await notes.delete(
            note_id=args["id"],
            hard=args.get("hard", False),
            confirm=args.get("confirm", False),
        )
        return {"ok": True, "id": args["id"], "deleted": delete_result}

    if name == "note_search":
        hits = await notes.search(
            query=args["query"],
            section=args.get("section"),
            limit=args.get("limit", 20),
        )
        return [
            {
                "id": h.note.id,
                "title": h.note.title,
                "snippet": h.snippet,
                "rank": h.rank,
            }
            for h in hits
        ]

    if name == "dashboard_command_center":
        snapshot = await dashboard.command_center()
        return snapshot.model_dump(mode="json")

    if name == "dashboard_today":
        note = await dashboard.today()
        return note.model_dump(mode="json")

    if name == "dashboard_week":
        note = await dashboard.this_week()
        return note.model_dump(mode="json")

    msg = f"Unknown tool: {name}"
    raise ValueError(msg)
