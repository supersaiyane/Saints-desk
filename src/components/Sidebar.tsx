import { useEffect, useState } from "react";
import { ChevronRight, Plus, Calendar, CalendarDays, Folder, Lightbulb, PenLine, BarChart3, BookOpen, type LucideIcon } from "lucide-react";
import { useNotesStore } from "../stores/notes";
import type { NotePreview } from "../api/client";

const SECTIONS = [
  { key: "projects", label: "Projects", icon: Folder },
  { key: "ideas", label: "Ideas", icon: Lightbulb },
  { key: "content", label: "Content", icon: PenLine },
  { key: "metrics", label: "Metrics", icon: BarChart3 },
  { key: "reference", label: "Reference", icon: BookOpen },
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

  return (
    <aside className="w-[260px] shrink-0 bg-[var(--sidebar-bg)] flex flex-col h-full overflow-hidden border-r border-[var(--border-subtle)]">
      {/* Header */}
      <div className="px-5 py-4 flex items-center justify-between">
        <h1 className="text-[15px] font-semibold text-[var(--text-primary)] tracking-tight">
          Saint&apos;s Desk
        </h1>
        <button
          onClick={onCreateNote}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[var(--sidebar-hover)] text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-all duration-150"
          title="New note (Cmd+N)"
        >
          <Plus size={16} strokeWidth={2} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
        {/* Today */}
        <NavButton
          icon={<Calendar size={16} />}
          label="Today"
          isActive={!!snapshot?.today && snapshot.today.id === activeNoteId}
          onClick={() => snapshot?.today && selectNote(snapshot.today.id)}
        />

        {/* Week */}
        <NavButton
          icon={<CalendarDays size={16} />}
          label="This Week"
          isActive={!!snapshot?.week && snapshot.week.id === activeNoteId}
          onClick={() => snapshot?.week && selectNote(snapshot.week.id)}
        />

        <div className="h-px bg-[var(--border-subtle)] my-3 mx-2" />

        {/* Expandable sections */}
        {SECTIONS.map((section) => (
          <SectionGroup
            key={section.key}
            sectionKey={section.key}
            label={section.label}
            Icon={section.icon}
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

function NavButton({
  icon,
  label,
  isActive,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2 rounded-lg text-[13px] font-medium flex items-center gap-2.5 transition-all duration-150 ${
        isActive
          ? "bg-[var(--sidebar-active)] text-[var(--sidebar-active-text)]"
          : "text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--text-primary)]"
      }`}
    >
      <span className={isActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}>
        {icon}
      </span>
      {label}
    </button>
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
  Icon: LucideIcon;
  notes: NotePreview[];
  expanded: boolean;
  activeNoteId: string | null;
  onToggle: () => void;
  onSelectNote: (id: string) => void;
  count: number | null;
}

function SectionGroup({
  label,
  Icon,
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
        className="w-full text-left px-3 py-2 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--text-primary)] flex items-center justify-between transition-all duration-150"
      >
        <span className="flex items-center gap-2.5">
          <ChevronRight
            size={12}
            className={`text-[var(--text-muted)] transition-transform duration-200 ${expanded ? "rotate-90" : ""}`}
          />
          <span className="text-[var(--text-muted)]">
            <Icon size={16} />
          </span>
          {label}
        </span>
        {count !== null && (
          <span className="text-[11px] text-[var(--text-muted)] bg-white/60 px-1.5 py-0.5 rounded-md">
            {count}
          </span>
        )}
      </button>

      {expanded && (
        <div className="ml-[26px] mt-0.5 space-y-px border-l border-[var(--border-subtle)] pl-2.5">
          {notes.map((note) => (
            <button
              key={note.id}
              onClick={() => onSelectNote(note.id)}
              className={`w-full text-left px-2.5 py-1.5 rounded-md text-[13px] truncate transition-all duration-150 ${
                activeNoteId === note.id
                  ? "bg-[var(--sidebar-active)] text-[var(--sidebar-active-text)] font-medium"
                  : "text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {note.title}
            </button>
          ))}
          {notes.length === 0 && (
            <p className="px-2.5 py-1.5 text-[12px] text-[var(--text-muted)] italic">
              Empty
            </p>
          )}
        </div>
      )}
    </div>
  );
}
