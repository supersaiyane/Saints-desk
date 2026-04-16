"""Smoke test for config loading."""

from saints_desk.config import Config, load_config


def test_default_config() -> None:
    config = Config()
    assert config.host == "127.0.0.1"
    assert config.port == 8741
    assert config.git_auto_commit is False
    assert config.data_dir.name == "saintsdesk"


def test_load_config() -> None:
    config = load_config()
    assert config.port == 8741
