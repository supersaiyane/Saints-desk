import { useEffect, useRef, useState } from "react";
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
    }, 150);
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
    <div className="fixed inset-0 bg-black/30 flex items-start justify-center pt-24 z-50">
      <div className="bg-white rounded-lg shadow-xl w-[500px] overflow-hidden">
        <div className="p-3 border-b border-gray-100">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full text-sm outline-none placeholder-gray-400"
            placeholder="Search notes or type a command..."
          />
        </div>
        <div className="max-h-72 overflow-y-auto py-1">
          {allItems.length === 0 && query.trim() && (
            <p className="px-4 py-3 text-sm text-gray-400">No results</p>
          )}
          {allItems.map((item, i) => (
            <button
              key={`${item.label}-${i}`}
              onClick={item.action}
              className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between ${
                i === selectedIndex
                  ? "bg-blue-50 text-blue-800"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <span>{item.label}</span>
              <span className="text-xs text-gray-400">{item.shortcut}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
