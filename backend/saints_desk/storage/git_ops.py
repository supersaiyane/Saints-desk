"""Git auto-commit operations."""

from __future__ import annotations

import threading
from pathlib import Path

import structlog

logger = structlog.get_logger()

_debounce_timer: threading.Timer | None = None
_lock = threading.Lock()


def auto_commit(data_dir: Path, message: str, debounce_seconds: float = 60.0) -> None:
    """Schedule a debounced git auto-commit."""
    global _debounce_timer  # noqa: PLW0603

    with _lock:
        if _debounce_timer is not None:
            _debounce_timer.cancel()

        _debounce_timer = threading.Timer(debounce_seconds, _do_commit, args=[data_dir, message])
        _debounce_timer.daemon = True
        _debounce_timer.start()


def _do_commit(data_dir: Path, message: str) -> None:
    """Execute git add + commit."""
    try:
        from git import InvalidGitRepositoryError, Repo

        try:
            repo = Repo(str(data_dir))
        except InvalidGitRepositoryError:
            logger.warning("git_not_initialized", path=str(data_dir))
            return

        if not repo.is_dirty(untracked_files=True):
            return

        repo.git.add("-A")
        repo.index.commit(message)
        logger.info("git_auto_commit", message=message)
    except Exception:
        logger.warning("git_auto_commit_failed", exc_info=True)


def init_repo(data_dir: Path) -> bool:
    """Initialize a git repo in the data directory if none exists."""
    try:
        from git import InvalidGitRepositoryError, Repo

        try:
            Repo(str(data_dir))
            return True  # already initialized
        except InvalidGitRepositoryError:
            repo = Repo.init(str(data_dir))

            gitignore = data_dir / ".gitignore"
            if not gitignore.exists():
                gitignore.write_text(".saintsdesk/index.sqlite\n.saintsdesk/logs/\n")

            repo.git.add("-A")
            repo.index.commit("init: Saint's Desk data directory")
            logger.info("git_repo_initialized", path=str(data_dir))
            return True
    except Exception:
        logger.warning("git_init_failed", exc_info=True)
        return False
