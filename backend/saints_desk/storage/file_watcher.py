"""File system watcher — detects external changes and triggers reindex."""

from __future__ import annotations

import threading
from collections.abc import Callable
from pathlib import Path

import structlog
from watchdog.events import FileSystemEvent, FileSystemEventHandler
from watchdog.observers import Observer

logger = structlog.get_logger()


class NoteFileHandler(FileSystemEventHandler):
    """Handles file system events for markdown files."""

    def __init__(self, callback: Callable[[Path, str], None]) -> None:
        self._callback = callback

    def on_created(self, event: FileSystemEvent) -> None:
        if not event.is_directory and str(event.src_path).endswith(".md"):
            self._callback(Path(str(event.src_path)), "created")

    def on_modified(self, event: FileSystemEvent) -> None:
        if not event.is_directory and str(event.src_path).endswith(".md"):
            self._callback(Path(str(event.src_path)), "modified")

    def on_deleted(self, event: FileSystemEvent) -> None:
        if not event.is_directory and str(event.src_path).endswith(".md"):
            self._callback(Path(str(event.src_path)), "deleted")


class FileWatcher:
    """Watch the data directory for markdown file changes."""

    def __init__(self, data_dir: Path, callback: Callable[[Path, str], None]) -> None:
        self._data_dir = data_dir
        self._callback = callback
        self._observer: Observer | None = None  # type: ignore[valid-type]
        self._lock = threading.Lock()

    def start(self) -> None:
        """Start watching for file changes."""
        with self._lock:
            if self._observer is not None:
                return
            handler = NoteFileHandler(self._callback)
            self._observer = Observer()
            self._observer.schedule(handler, str(self._data_dir), recursive=True)
            self._observer.daemon = True
            self._observer.start()
            logger.info("file_watcher_started", path=str(self._data_dir))

    def stop(self) -> None:
        """Stop watching for file changes."""
        with self._lock:
            if self._observer is not None:
                self._observer.stop()
                self._observer.join(timeout=5)
                self._observer = None
                logger.info("file_watcher_stopped")

    @property
    def is_running(self) -> bool:
        return self._observer is not None and self._observer.is_alive()
