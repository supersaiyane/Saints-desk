"""MCP stdio server for Saint's Desk."""

from __future__ import annotations

from pathlib import Path

from mcp.server import Server
from mcp.server.stdio import stdio_server

from saints_desk.config import load_config
from saints_desk.core.dashboard import DashboardService
from saints_desk.core.notes import NotesService
from saints_desk.core.scaffold import scaffold_if_empty
from saints_desk.logging_setup import setup_logging
from saints_desk.mcp.tools_v01 import register_tools
from saints_desk.storage.indexer import Indexer
from saints_desk.storage.markdown_store import MarkdownStore


def create_mcp_server(data_dir: Path | None = None) -> Server:
    """Create an MCP server instance with all v0.1 tools registered."""
    config = load_config()
    if data_dir is not None:
        config = config.model_copy(update={"data_dir": data_dir})

    setup_logging(config.log_level, stderr_only=True)

    store = MarkdownStore(config.data_dir)
    indexer = Indexer(config.index_path)
    indexer.open()
    store.ensure_sections()
    scaffold_if_empty(store, indexer)

    # Reindex existing notes
    all_notes = store.read_all()
    for note in all_notes:
        path = store.find_note_path(note.id)
        if path:
            indexer.upsert(note, path)

    notes_service = NotesService(store, indexer)
    dashboard_service = DashboardService(notes_service)

    server = Server("saints-desk")
    register_tools(server, notes_service, dashboard_service)

    return server


async def run_mcp_stdio(data_dir: Path | None = None) -> None:
    """Run the MCP server over stdio."""
    server = create_mcp_server(data_dir)

    async with stdio_server() as (read_stream, write_stream):
        await server.run(read_stream, write_stream, server.create_initialization_options())
