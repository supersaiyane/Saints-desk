import { useEffect, useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { useNotesStore } from "../stores/notes";
import type { NotePreview } from "../api/client";

const SECTIONS = [
  { key: "today", label: "TODAY", icon: "📅" },
  { key: "week", label: "Week", icon: "📆" },
  { key: "projects", label: "PROJECTS", icon: "📁" },
  { key: "ideas", label: "IDEAS", icon: "💡" },
  { key: "content", label: "CONTENT", icon: "📝" },
  { key: "metrics", label: "METRICS", icon: "📊" },
  { key: "reference", label: "Reference", icon: "📚" },
] as const;

interface SidebarProps {
  onCreateNote: () => void;
}

export default function Sidebar({ onCreateNote }: SidebarProps) {
  const {
    snapshot,
    sectionNotes,
    activeNoteId,
    fetchDashboard,
    fetchSectionNotes,
    selectNote,
  } = useNotesStore();

  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(["projects"]),
  );

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
        if (!sectionNotes[key]) {
          fetchSectionNotes(key);
        }
      }
      return next;
    });
  };

  const handleTodayClick = () => {
    if (snapshot?.today) {
      selectNote(snapshot.today.id);
    }
  };

  const handleWeekClick = () => {
    if (snapshot?.week) {
      selectNote(snapshot.week.id);
    }
  };

  return (
    <aside className="w-64 shrink-0 border-r border-gray-200 bg-gray-50 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-800">
          Saint&apos;s Desk
        </h1>
        <button
          onClick={onCreateNote}
          className="p-1 rounded hover:bg-gray-200 text-gray-500"
          title="New note (Cmd+N)"
        >
          <Plus size={18} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {/* Today */}
        <button
          onClick={handleTodayClick}
          className={`w-full text-left px-3 py-2 rounded text-sm font-medium ${
            snapshot?.today && activeNoteId === snapshot.today.id
              ? "bg-blue-100 text-blue-800"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          📅 TODAY
        </button>

        {/* Week */}
        <button
          onClick={handleWeekClick}
          className={`w-full text-left px-3 py-2 rounded text-sm font-medium ${
            snapshot?.week && activeNoteId === snapshot.week.id
              ? "bg-blue-100 text-blue-800"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          📆 Week
        </button>

        <div className="border-t border-gray-200 my-2" />

        {/* Expandable sections */}
        {SECTIONS.filter(
          (s) => s.key !== "today" && s.key !== "week",
        ).map((section) => (
          <SectionGroup
            key={section.key}
            sectionKey={section.key}
            label={section.label}
            icon={section.icon}
            notes={sectionNotes[section.key] || []}
            expanded={expandedSections.has(section.key)}
            activeNoteId={activeNoteId}
            onToggle={() => toggleSection(section.key)}
            onSelectNote={selectNote}
            count={getSectionCount(snapshot, section.key)}
          />
        ))}
      </nav>
    </aside>
  );
}

function getSectionCount(
  snapshot: ReturnType<typeof useNotesStore.getState>["snapshot"],
  key: string,
): number | null {
  if (!snapshot) return null;
  if (key === "projects") return snapshot.projects.length;
  if (key === "ideas") return snapshot.ideas_count;
  if (key === "content") return snapshot.content_upcoming;
  if (key === "reference") return snapshot.reference_count;
  return null;
}

interface SectionGroupProps {
  sectionKey: string;
  label: string;
  icon: string;
  notes: NotePreview[];
  expanded: boolean;
  activeNoteId: string | null;
  onToggle: () => void;
  onSelectNote: (id: string) => void;
  count: number | null;
}

function SectionGroup({
  label,
  icon,
  notes,
  expanded,
  activeNoteId,
  onToggle,
  onSelectNote,
  count,
}: SectionGroupProps) {
  return (
    <div>
      <button
        onClick={onToggle}
        className="w-full text-left px-3 py-2 rounded text-sm font-medium text-gray-700 hover:bg-gray-100 flex items-center justify-between"
      >
        <span className="flex items-center gap-2">
          <ChevronRight
            size={14}
            className={`transition-transform ${expanded ? "rotate-90" : ""}`}
          />
          {icon} {label}
        </span>
        {count !== null && (
          <span className="text-xs text-gray-400">{count}</span>
        )}
      </button>

      {expanded && (
        <div className="ml-4 space-y-0.5">
          {notes.map((note) => (
            <button
              key={note.id}
              onClick={() => onSelectNote(note.id)}
              className={`w-full text-left px-3 py-1.5 rounded text-sm truncate ${
                activeNoteId === note.id
                  ? "bg-blue-100 text-blue-800"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {note.title}
            </button>
          ))}
          {notes.length === 0 && (
            <p className="px-3 py-1 text-xs text-gray-400">No notes</p>
          )}
        </div>
      )}
    </div>
  );
}
