"""CLI entry point for Saint's Desk."""

from __future__ import annotations

import click


@click.group()
def cli() -> None:
    """Saint's Desk — local-first, AI-native notes and dashboard."""


@cli.command()
@click.option("--host", default="127.0.0.1", help="Bind host")
@click.option("--port", default=8741, help="Bind port")
@click.option("--mcp-only", is_flag=True, help="Run MCP server only (stdio)")
@click.option("--transport", default="stdio", help="MCP transport type")
def serve(host: str, port: int, mcp_only: bool, transport: str) -> None:
    """Start the Saint's Desk server."""
    if mcp_only:
        click.echo("MCP server mode — not yet implemented (Phase 3)")
        return

    import uvicorn

    from saints_desk.server import create_app

    app = create_app()
    uvicorn.run(app, host=host, port=port)


@cli.command()
def doctor() -> None:
    """Check Saint's Desk setup and report issues."""
    click.echo("Saint's Desk doctor — not yet implemented (Phase 7)")
