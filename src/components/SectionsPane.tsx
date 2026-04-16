import { Calendar, CalendarDays, Folder, Lightbulb, PenLine, BarChart3, BookOpen, Pin, Archive, FileText, Plus, type LucideIcon } from "lucide-react";
import { useNotesStore } from "../stores/notes";

const SECTIONS: Array<{ key: string; label: string; icon: LucideIcon }> = [
  { key: "today", label: "Today", icon: Calendar },
  { key: "week", label: "Week", icon: CalendarDays },
  { key: "projects", label: "Projects", icon: Folder },
  { key: "ideas", label: "Ideas", icon: Lightbulb },
  { key: "content", label: "Content", icon: PenLine },
  { key: "metrics", label: "Metrics", icon: BarChart3 },
  { key: "reference", label: "Reference", icon: BookOpen },
];

interface SectionsPaneProps {
  activeSection: string | null;
  onSelectSection: (section: string | null) => void;
  onCreateNote: () => void;
}

export default function SectionsPane({ activeSection, onSelectSection, onCreateNote }: SectionsPaneProps) {
  const { snapshot } = useNotesStore();

  const getCount = (key: string): number => {
    if (!snapshot) return 0;
    if (key === "today") return snapshot.today ? 1 : 0;
    if (key === "week") return snapshot.week ? 1 : 0;
    if (key === "projects") return snapshot.projects.length;
    if (key === "ideas") return snapshot.ideas_count;
    if (key === "content") return snapshot.content_upcoming;
    if (key === "reference") return snapshot.reference_count;
    return 0;
  };

  const totalCount = SECTIONS.reduce((sum, s) => sum + getCount(s.key), 0);

  return (
    <div className="w-[220px] shrink-0 bg-[#f5f5f7] flex flex-col h-full border-r border-[var(--border-subtle)] select-none">
      {/* Header */}
      <div className="px-4 pt-8 pb-3 flex items-center justify-between">
        <h1 className="text-[13px] font-semibold text-[var(--text-primary)] tracking-tight uppercase">
          Saint&apos;s Desk
        </h1>
        <button
          onClick={onCreateNote}
          className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-black/5 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
          title="New note (Cmd+N)"
        >
          <Plus size={15} strokeWidth={2.5} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-4">
        {/* All Notes */}
        <SectionItem
          icon={FileText}
          label="All Notes"
          count={totalCount}
          isActive={activeSection === null}
          onClick={() => onSelectSection(null)}
        />

        {/* Pinned */}
        <SectionItem
          icon={Pin}
          label="Pinned"
          count={null}
          isActive={activeSection === "__pinned"}
          onClick={() => onSelectSection("__pinned")}
        />

        <div className="h-px bg-black/5 my-2 mx-2" />

        {/* Sections */}
        {SECTIONS.map((s) => (
          <SectionItem
            key={s.key}
            icon={s.icon}
            label={s.label}
            count={getCount(s.key)}
            isActive={activeSection === s.key}
            onClick={() => onSelectSection(s.key)}
          />
        ))}

        <div className="h-px bg-black/5 my-2 mx-2" />

        {/* Archived */}
        <SectionItem
          icon={Archive}
          label="Archived"
          count={null}
          isActive={activeSection === "__archived"}
          onClick={() => onSelectSection("__archived")}
          muted
        />
      </nav>
    </div>
  );
}

function SectionItem({
  icon: Icon,
  label,
  count,
  isActive,
  onClick,
  muted = false,
}: {
  icon: LucideIcon;
  label: string;
  count: number | null;
  isActive: boolean;
  onClick: () => void;
  muted?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-2.5 py-[7px] rounded-lg text-[13px] flex items-center gap-2.5 transition-all duration-100 ${
        isActive
          ? "bg-[var(--accent)] text-white font-medium"
          : muted
            ? "text-[var(--text-muted)] hover:bg-black/[0.03]"
            : "text-[var(--text-secondary)] hover:bg-black/[0.03] hover:text-[var(--text-primary)]"
      }`}
    >
      <Icon size={15} className={isActive ? "text-white/80" : muted ? "text-[var(--text-muted)]" : "text-[var(--text-muted)]"} />
      <span className="flex-1 truncate">{label}</span>
      {count !== null && count > 0 && (
        <span className={`text-[11px] tabular-nums ${isActive ? "text-white/70" : "text-[var(--text-muted)]"}`}>
          {count}
        </span>
      )}
    </button>
  );
}
