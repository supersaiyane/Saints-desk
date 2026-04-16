import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useNotesStore } from "../stores/notes";
import type { NotePreview } from "../api/client";
import { api } from "../api/client";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateNote: () => void;
  onQuickCapture: () => void;
}

export default function CommandPalette({
  isOpen,
  onClose,
  onCreateNote,
  onQuickCapture,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NotePreview[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { selectNote, snapshot } = useNotesStore();

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setResults([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        // Use FTS search for real full-text search across all notes
        const hits = await api.searchNotes(query);
        const mapped: NotePreview[] = hits.map((h) => ({
          id: h.note.id,
          title: h.note.title,
          section: h.note.section,
          preview: h.snippet,
          tags: h.note.tags,
          updated_at: h.note.updated_at,
        }));
        setResults(mapped.slice(0, 10));
        setSelectedIndex(0);
      } catch {
        // Fallback to listing if search fails
        try {
          const notes = await api.listNotes();
          const filtered = notes.filter(
            (n) =>
              n.title.toLowerCase().includes(query.toLowerCase()) ||
              n.section.toLowerCase().includes(query.toLowerCase()),
          );
          setResults(filtered.slice(0, 10));
          setSelectedIndex(0);
        } catch {
          // ignore
        }
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const commands = [
    {
      label: "New note",
      shortcut: "Cmd+N",
      action: () => {
        onClose();
        onCreateNote();
      },
    },
    {
      label: "Quick capture idea",
      shortcut: "Cmd+Shift+N",
      action: () => {
        onClose();
        onQuickCapture();
      },
    },
    {
      label: "Open today",
      shortcut: "Cmd+T",
      action: () => {
        if (snapshot?.today) {
          selectNote(snapshot.today.id);
        }
        onClose();
      },
    },
  ];

  const allItems = query.trim()
    ? results.map((r) => ({
        label: r.title,
        shortcut: r.section,
        action: () => {
          selectNote(r.id);
          onClose();
        },
      }))
    : commands;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      setSelectedIndex((i) => Math.min(i + 1, allItems.length - 1));
      e.preventDefault();
    } else if (e.key === "ArrowUp") {
      setSelectedIndex((i) => Math.max(i - 1, 0));
      e.preventDefault();
    } else if (e.key === "Enter" && allItems[selectedIndex]) {
      allItems[selectedIndex].action();
      e.preventDefault();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-modal flex items-start justify-center pt-[15vh] z-50">
      <div className="bg-[var(--surface-raised)] rounded-2xl shadow-[var(--shadow-lg)] w-[520px] overflow-hidden border border-[var(--border-subtle)]">
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center gap-3">
          <Search size={16} className="text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full text-[14px] outline-none placeholder:text-[var(--text-muted)] bg-transparent"
            placeholder="Search notes or type a command..."
          />
        </div>
        <div className="max-h-[320px] overflow-y-auto py-1.5">
          {allItems.length === 0 && query.trim() && (
            <p className="px-4 py-6 text-[13px] text-[var(--text-muted)] text-center">No results found</p>
          )}
          {allItems.map((item, i) => (
            <button
              key={`${item.label}-${i}`}
              onClick={item.action}
              className={`w-full text-left px-4 py-2.5 text-[13px] flex items-center justify-between transition-colors ${
                i === selectedIndex
                  ? "bg-[var(--sidebar-active)] text-[var(--sidebar-active-text)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)]"
              }`}
            >
              <span className="font-medium">{item.label}</span>
              <span className="text-[11px] text-[var(--text-muted)] bg-[var(--sidebar-bg)] px-1.5 py-0.5 rounded">{item.shortcut}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
