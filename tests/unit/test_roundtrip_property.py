"""Property-based tests for frontmatter round-trip fidelity."""

from __future__ import annotations

import tempfile
from datetime import UTC, datetime
from pathlib import Path

from hypothesis import HealthCheck, given, settings
from hypothesis import strategies as st

from saints_desk.models.note import Note, Section
from saints_desk.storage.markdown_store import MarkdownStore

sections = st.sampled_from(list(Section))

safe_text = st.text(
    alphabet=st.characters(
        whitelist_categories=("L", "N", "P", "Z"),
        blacklist_characters="\x00",
    ),
    min_size=1,
    max_size=200,
).filter(lambda s: s.strip() != "")

tag_text = st.text(
    alphabet=st.characters(whitelist_categories=("L", "N"), blacklist_characters="\x00"),
    min_size=1,
    max_size=30,
)

body_text = st.text(
    alphabet=st.characters(
        whitelist_categories=("L", "N", "P", "Z", "S"),
        blacklist_characters="\x00",
    ),
    min_size=0,
    max_size=1000,
)


@given(
    title=safe_text,
    section=sections,
    tags=st.lists(tag_text, max_size=5),
    body=body_text,
)
@settings(
    max_examples=50,
    deadline=5000,
    suppress_health_check=[HealthCheck.function_scoped_fixture],
)
def test_frontmatter_roundtrip(
    tmp_path: Path,
    title: str,
    section: Section,
    tags: list[str],
    body: str,
) -> None:
    # Use a unique subdirectory per example to avoid filename collisions
    work_dir = Path(tempfile.mkdtemp(dir=str(tmp_path)))
    store = MarkdownStore(work_dir)
    now = datetime.now(tz=UTC)

    note = Note(
        id=store.generate_id(),
        title=title,
        section=section,
        tags=tags,
        created_at=now,
        updated_at=now,
        body=body,
    )

    path = store.write_note(note)
    read_back = store.read_note(path)

    assert read_back.id == note.id
    assert read_back.title == note.title
    assert read_back.section == note.section
    assert read_back.tags == note.tags
    # python-frontmatter strips trailing whitespace from body
    assert read_back.body.strip() == note.body.strip()
