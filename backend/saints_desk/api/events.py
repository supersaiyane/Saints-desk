"""Server-Sent Events for real-time file change notifications."""

from __future__ import annotations

import asyncio
import contextlib
import json
from collections.abc import AsyncGenerator

from fastapi import APIRouter
from sse_starlette.sse import EventSourceResponse

router = APIRouter(tags=["events"])

_event_queue: asyncio.Queue[dict[str, str]] = asyncio.Queue()


def push_event(event_type: str, note_id: str = "", path: str = "") -> None:
    """Push an event to the SSE queue (called from file watcher callback)."""
    with contextlib.suppress(asyncio.QueueFull):
        _event_queue.put_nowait({
            "type": event_type,
            "note_id": note_id,
            "path": path,
        })


async def _event_generator() -> AsyncGenerator[dict[str, str], None]:
    while True:
        event = await _event_queue.get()
        yield {"event": event["type"], "data": json.dumps(event)}


@router.get("/events")
async def event_stream() -> EventSourceResponse:
    return EventSourceResponse(_event_generator())
