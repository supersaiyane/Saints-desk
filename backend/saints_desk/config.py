"""Configuration for Saint's Desk."""

from __future__ import annotations

import os
from pathlib import Path

from pydantic import BaseModel


class Config(BaseModel):
    """Application configuration."""

    data_dir: Path = Path(os.path.expanduser("~/saintsdesk"))
    host: str = "127.0.0.1"
    port: int = 8741
    git_auto_commit: bool = False
    log_level: str = "INFO"

    @property
    def index_path(self) -> Path:
        return self.data_dir / ".saintsdesk" / "index.sqlite"

    @property
    def config_path(self) -> Path:
        return self.data_dir / ".saintsdesk" / "config.yaml"

    @property
    def logs_dir(self) -> Path:
        return self.data_dir / ".saintsdesk" / "logs"

    @property
    def attachments_dir(self) -> Path:
        return self.data_dir / "attachments"


def load_config() -> Config:
    """Load config from environment and defaults."""
    data_dir = os.environ.get("SAINTSDESK_DATA_DIR")
    if data_dir:
        return Config(data_dir=Path(data_dir))
    return Config()
