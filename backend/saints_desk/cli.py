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
        import asyncio

        from saints_desk.mcp.server import run_mcp_stdio

        asyncio.run(run_mcp_stdio())
        return

    import uvicorn

    from saints_desk.server import create_app

    app = create_app()
    uvicorn.run(app, host=host, port=port)


@cli.command()
def doctor() -> None:
    """Check Saint's Desk setup and report issues."""
    import sys

    from saints_desk.config import load_config
    from saints_desk.models.note import Section

    config = load_config()
    issues: list[str] = []
    ok: list[str] = []

    # Check data directory
    if config.data_dir.exists():
        ok.append(f"Data directory exists: {config.data_dir}")
    else:
        issues.append(f"Data directory missing: {config.data_dir}")

    # Check sections
    for section in Section:
        sec_dir = config.data_dir / section.value
        if sec_dir.exists():
            md_count = len(list(sec_dir.glob("*.md")))
            ok.append(f"Section '{section.value}': {md_count} notes")
        else:
            issues.append(f"Section directory missing: {section.value}")

    # Check SQLite index
    if config.index_path.exists():
        ok.append(f"Index exists: {config.index_path}")
    else:
        issues.append("SQLite index missing (will be rebuilt on next start)")

    # Check Python version
    py_version = f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    if sys.version_info >= (3, 11):  # noqa: UP036
        ok.append(f"Python {py_version}")
    else:
        issues.append(f"Python {py_version} — requires 3.11+")

    # Report
    click.echo("\n  Saint's Desk Doctor\n")
    for item in ok:
        click.echo(f"  [OK] {item}")
    for item in issues:
        click.echo(f"  [!!] {item}")

    if issues:
        click.echo(f"\n  {len(issues)} issue(s) found.\n")
    else:
        click.echo("\n  All checks passed.\n")
