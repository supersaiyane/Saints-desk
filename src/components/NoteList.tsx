import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useNotesStore } from "../stores/notes";
import type { NotePreview } from "../api/client";

interface NoteListProps {
  section: string | null;
}

export default function NoteList({ section }: NoteListProps) {
  const { sectionNotes, activeNoteId, fetchSectionNotes, selectNote, createNote } = useNotesStore();
  const [filter, setFilter] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const newTitleRef = useRef<HTMLInputElement>(null);

  const handleQuickCreate = async () => {
    if (!newTitle.trim()) { setIsCreating(false); return; }
    const targetSection = section && !section.startsWith("__") ? section : "projects";
    const note = await createNote(targetSection, newTitle.trim());
    await selectNote(note.id);
    setNewTitle("");
    setIsCreating(false);
  };

  useEffect(() => {
    if (isCreating) {
      setTimeout(() => newTitleRef.current?.focus(), 50);
    }
  }, [isCreating]);

  // Determine section label
  const sectionLabel = section === null ? "All Notes"
    : section === "__pinned" ? "Pinned"
    : section === "__archived" ? "Archived"
    : section.charAt(0).toUpperCase() + section.slice(1);

  // Fetch notes for the section
  useEffect(() => {
    if (section && !section.startsWith("__")) {
      fetchSectionNotes(section);
    } else if (section === null) {
      // Fetch all sections
      for (const s of ["today", "week", "projects", "ideas", "content", "metrics", "reference"]) {
        fetchSectionNotes(s);
      }
    }
  }, [section, fetchSectionNotes]);

  // Collect notes based on active section
  const allNotes = useMemo(() => {
    if (section === null) {
      return Object.values(sectionNotes).flat();
    }
    if (section === "__pinned") {
      return Object.values(sectionNotes).flat().filter((n) => n.title); // TODO: need pinned field
    }
    if (section === "__archived") {
      return []; // TODO: fetch archived notes
    }
    return sectionNotes[section] || [];
  }, [section, sectionNotes]);

  // Filter
  const filtered = useMemo(() => {
    if (!filter.trim()) return allNotes;
    const q = filter.toLowerCase();
    return allNotes.filter(
      (n) => n.title.toLowerCase().includes(q) || n.preview.toLowerCase().includes(q),
    );
  }, [allNotes, filter]);

  // Group by time buckets
  const groups = useMemo(() => groupByTime(filtered), [filtered]);

  return (
    <div className="w-[300px] shrink-0 bg-white flex flex-col h-full border-r border-[var(--border-subtle)] select-none">
      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">{sectionLabel}</h2>
          <div className="flex items-center gap-1">
            <span className="text-[12px] text-[var(--text-muted)] tabular-nums">{filtered.length}</span>
            <button
              onClick={() => setIsCreating(true)}
              className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-black/5 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
              title={`New note in ${sectionLabel}`}
            >
              <Plus size={15} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Filter */}
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter this list"
            className="w-full pl-8 pr-3 py-1.5 text-[12px] bg-[#f5f5f7] rounded-lg outline-none placeholder:text-[var(--text-muted)] focus:ring-1 focus:ring-[var(--accent)]/30 transition-all"
          />
        </div>
      </div>

      {/* Inline create */}
      {isCreating && (
        <div className="px-4 pb-2">
          <input
            ref={newTitleRef}
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleQuickCreate();
              if (e.key === "Escape") { setIsCreating(false); setNewTitle(""); }
            }}
            onBlur={handleQuickCreate}
            placeholder="Note title — Enter to create"
            className="w-full px-3 py-2 text-[13px] bg-blue-50 border border-[var(--accent)]/30 rounded-lg outline-none placeholder:text-[var(--text-muted)] focus:ring-2 focus:ring-[var(--accent)]/20"
          />
        </div>
      )}

      {/* Note list */}
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {groups.length === 0 && !isCreating && (
          <p className="px-3 py-8 text-[13px] text-[var(--text-muted)] text-center">
            No notes{filter ? " match your filter" : " yet"}. Press Cmd+N to create one.
          </p>
        )}

        {groups.map((group) => (
          <div key={group.label} className="mb-1">
            <div className="sticky top-0 bg-white/90 backdrop-blur-sm px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider z-10">
              {group.label}
            </div>
            {group.notes.map((note) => (
              <NoteItem
                key={note.id}
                note={note}
                isActive={activeNoteId === note.id}
                onClick={() => selectNote(note.id)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function NoteItem({
  note,
  isActive,
  onClick,
}: {
  note: NotePreview;
  isActive: boolean;
  onClick: () => void;
}) {
  const timeStr = formatRelativeTime(note.updated_at);

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-2.5 py-2.5 rounded-lg mb-px transition-all duration-100 ${
        isActive
          ? "bg-[var(--accent)] text-white"
          : "hover:bg-[#f5f5f7]"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className={`text-[13px] font-medium truncate ${isActive ? "text-white" : "text-[var(--text-primary)]"}`}>
          {note.title}
        </span>
        <span className={`text-[11px] shrink-0 tabular-nums ${isActive ? "text-white/60" : "text-[var(--text-muted)]"}`}>
          {timeStr}
        </span>
      </div>
      {note.preview && (
        <p className={`text-[12px] mt-0.5 truncate leading-snug ${isActive ? "text-white/70" : "text-[var(--text-muted)]"}`}>
          {note.preview.slice(0, 120)}
        </p>
      )}
    </button>
  );
}

interface TimeGroup {
  label: string;
  notes: NotePreview[];
}

function groupByTime(notes: NotePreview[]): TimeGroup[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const prev7 = new Date(today.getTime() - 7 * 86400000);
  const prev30 = new Date(today.getTime() - 30 * 86400000);

  const sorted = [...notes].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  );

  const buckets: Record<string, NotePreview[]> = {};

  for (const note of sorted) {
    const d = new Date(note.updated_at);
    let label: string;
    if (d >= today) {
      label = "Today";
    } else if (d >= yesterday) {
      label = "Yesterday";
    } else if (d >= prev7) {
      label = "Previous 7 Days";
    } else if (d >= prev30) {
      label = "Previous 30 Days";
    } else {
      label = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }
    if (!buckets[label]) buckets[label] = [];
    buckets[label].push(note);
  }

  return Object.entries(buckets).map(([label, notes]) => ({ label, notes }));
}

function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);

  if (d >= today) {
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  if (d >= yesterday) {
    return "Yesterday";
  }
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
