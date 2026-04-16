"""Tests for first-run scaffolding."""

from __future__ import annotations

from pathlib import Path

import pytest

from saints_desk.core.scaffold import scaffold_if_empty
from saints_desk.models.note import Section
from saints_desk.storage.indexer import Indexer
from saints_desk.storage.markdown_store import MarkdownStore


@pytest.fixture
def store(tmp_path: Path) -> MarkdownStore:
    return MarkdownStore(tmp_path)


@pytest.fixture
def indexer(tmp_path: Path) -> Indexer:
    idx = Indexer(tmp_path / ".saintsdesk" / "index.sqlite")
    idx.open()
    yield idx
    idx.close()


def test_scaffold_creates_notes(store: MarkdownStore, indexer: Indexer) -> None:
    result = scaffold_if_empty(store, indexer)
    assert result is True

    notes = store.read_all()
    assert len(notes) == 7

    sections_found = {n.section for n in notes}
    for section in Section:
        assert section in sections_found


def test_scaffold_skips_if_notes_exist(store: MarkdownStore, indexer: Indexer) -> None:
    scaffold_if_empty(store, indexer)
    result = scaffold_if_empty(store, indexer)
    assert result is False


def test_scaffold_creates_directories(store: MarkdownStore, indexer: Indexer) -> None:
    scaffold_if_empty(store, indexer)
    for section in Section:
        assert store.section_dir(section).is_dir()


def test_scaffold_indexes_notes(store: MarkdownStore, indexer: Indexer) -> None:
    scaffold_if_empty(store, indexer)
    assert indexer.count() == 7
