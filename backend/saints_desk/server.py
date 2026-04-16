"""FastAPI application factory."""

from __future__ import annotations

from fastapi import FastAPI

from saints_desk import __version__


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="Saint's Desk",
        version=__version__,
        docs_url="/docs",
    )

    @app.get("/healthz")
    async def healthz() -> dict[str, object]:
        return {
            "ok": True,
            "version": __version__,
            "notes_count": 0,
            "index_version": 1,
        }

    return app
