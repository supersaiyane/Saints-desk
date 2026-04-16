"""Dashboard REST API router."""

from __future__ import annotations

from fastapi import APIRouter

from saints_desk.core.dashboard import DashboardService
from saints_desk.models.note import CommandCenterSnapshot, Note, ProjectSummary

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

_dashboard_service: DashboardService | None = None


def set_service(service: DashboardService) -> None:
    global _dashboard_service  # noqa: PLW0603
    _dashboard_service = service


def _svc() -> DashboardService:
    if _dashboard_service is None:
        msg = "DashboardService not initialized"
        raise RuntimeError(msg)
    return _dashboard_service


@router.get("")
async def command_center() -> CommandCenterSnapshot:
    return await _svc().command_center()


@router.get("/today")
async def today() -> Note:
    return await _svc().today()


@router.get("/week")
async def week() -> Note:
    return await _svc().this_week()


@router.get("/projects")
async def projects() -> list[ProjectSummary]:
    return await _svc().projects_summary()
