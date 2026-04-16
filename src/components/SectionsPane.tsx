import { useEffect, useRef, useState } from "react";
import { Calendar, CalendarDays, Folder, Lightbulb, PenLine, BarChart3, BookOpen, Pin, Archive, FileText, FolderPlus, type LucideIcon } from "lucide-react";
import { api } from "../api/client";

const BUILTIN_ICONS: Record<string, LucideIcon> = {
  today: Calendar,
  week: CalendarDays,
  projects: Folder,
  ideas: Lightbulb,
  content: PenLine,
  metrics: BarChart3,
  reference: BookOpen,
};

interface SectionInfo {
  key: string;
  label: string;
  builtin: boolean;
  count: number;
}

interface SectionsPaneProps {
  activeSection: string | null;
  onSelectSection: (section: string | null) => void;
}

export default function SectionsPane({ activeSection, onSelectSection }: SectionsPaneProps) {
  const [sections, setSections] = useState<SectionInfo[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchSections = async () => {
    try {
      const data = await api.listSections();
      setSections(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchSections();
  }, []);

  const totalCount = sections.reduce((sum, s) => sum + s.count, 0);

  const handleCreateSection = async (name: string) => {
    await api.createSection(name);
    await fetchSections();
    setShowCreateModal(false);
  };

  return (
    <div className="w-[220px] shrink-0 bg-white flex flex-col h-full border-r border-[var(--border-subtle)] select-none">
      {/* Header */}
      <div className="px-4 pt-8 pb-3 flex items-center justify-between">
        <h1 className="text-[13px] font-semibold text-[var(--text-primary)] tracking-tight uppercase">
          Saint&apos;s Desk
        </h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-black/5 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
          title="Create category"
        >
          <FolderPlus size={15} strokeWidth={2} />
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

        {/* Dynamic sections — built-in first, then custom */}
        {sections.map((s) => (
          <SectionItem
            key={s.key}
            icon={BUILTIN_ICONS[s.key] ?? Folder}
            label={s.label}
            count={s.count}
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

      {/* Create Category Modal */}
      {showCreateModal && (
        <CreateCategoryModal
          onSubmit={handleCreateSection}
          onClose={() => setShowCreateModal(false)}
        />
      )}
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
      <Icon size={15} className={isActive ? "text-white/80" : "text-[var(--text-muted)]"} />
      <span className="flex-1 truncate">{label}</span>
      {count !== null && count > 0 && (
        <span className={`text-[11px] tabular-nums ${isActive ? "text-white/70" : "text-[var(--text-muted)]"}`}>
          {count}
        </span>
      )}
    </button>
  );
}

function CreateCategoryModal({
  onSubmit,
  onClose,
}: {
  onSubmit: (name: string) => void | Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!name.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSubmit(name.trim());
    } catch {
      // handled by caller
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-modal flex items-center justify-center z-[100]" onClick={(e) => e.stopPropagation()}>
      <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-[var(--shadow-lg)] p-6 w-[380px] border border-[var(--border-subtle)]">
        <h2 className="text-[17px] font-semibold text-[var(--text-primary)] mb-1">New Category</h2>
        <p className="text-[13px] text-[var(--text-muted)] mb-5">
          Creates a new folder in your notes directory.
        </p>
        <input
          ref={inputRef}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition-all placeholder:text-[var(--text-muted)]"
          placeholder="e.g. journal, work, personal"
        />
        <div className="flex justify-end gap-2.5 mt-5">
          <button type="button" onClick={onClose} className="px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)] rounded-xl transition-all">
            Cancel
          </button>
          <button type="submit" disabled={!name.trim() || isSubmitting} className="px-4 py-2 text-[13px] font-medium bg-[var(--accent)] text-white rounded-xl hover:bg-[var(--accent-hover)] disabled:opacity-40 shadow-sm transition-all active:scale-[0.97]">
            {isSubmitting ? "Creating..." : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
