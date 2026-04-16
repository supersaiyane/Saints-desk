import { useEffect, useRef, useState } from "react";
import { useNotesStore } from "../stores/notes";

interface QuickCaptureProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function QuickCapture({ isOpen, onClose }: QuickCaptureProps) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { createNote, selectNote } = useNotesStore();

  useEffect(() => {
    if (isOpen) {
      setText("");
      setTimeout(() => textareaRef.current?.focus(), 50);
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

  const handleSubmit = async () => {
    if (!text.trim()) return;
    const title = text.trim().split("\n")[0].slice(0, 80);
    const note = await createNote("ideas", title);
    if (text.trim().split("\n").length > 1) {
      const { api } = await import("../api/client");
      await api.updateNote(note.id, { body: text.trim() });
    }
    await selectNote(note.id);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-modal flex items-start justify-center pt-28 z-50">
      <div className="bg-[var(--surface-raised)] rounded-2xl shadow-[var(--shadow-lg)] w-[480px] overflow-hidden border border-[var(--border-subtle)]">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="text-[13px] font-medium text-[var(--text-primary)]">
              Quick Capture
            </span>
          </div>
          <kbd className="text-[10px] bg-gray-100 text-[var(--text-muted)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] font-mono">
            Cmd+Enter
          </kbd>
        </div>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full p-5 text-[14px] outline-none resize-none min-h-[140px] leading-relaxed placeholder:text-[var(--text-muted)]"
          placeholder="What's on your mind?"
        />
        <div className="px-5 py-3 border-t border-[var(--border-subtle)] flex justify-between items-center">
          <span className="text-[11px] text-[var(--text-muted)]">Saves to Ideas</span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)] rounded-lg transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!text.trim()}
              className="px-3.5 py-1.5 text-[13px] font-medium bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent-hover)] disabled:opacity-40 shadow-sm transition-all active:scale-[0.97]"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
