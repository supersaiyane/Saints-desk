import { useEffect, useState } from "react";
import { Save, Search, Check, Command, X, Trash2 } from "lucide-react";
import { useNotesStore } from "../stores/notes";

interface TopBarProps {
  onSearch: () => void;
}

export default function TopBar({ onSearch }: TopBarProps) {
  const { isDirty, saveNote, activeNote, closeNote, deleteNote } = useNotesStore();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Close modal if note gets cleared (e.g., after archive)
  useEffect(() => {
    if (!activeNote) setShowDeleteConfirm(false);
  }, [activeNote]);

  const handleDelete = async () => {
    if (!activeNote) return;
    const id = activeNote.id;
    setShowDeleteConfirm(false); // close modal immediately
    await deleteNote(id);
  };

  return (
    <>
      <header className="h-12 shrink-0 border-b border-[var(--border-subtle)] flex items-center justify-between px-5 bg-[var(--surface)]">
        <div className="flex items-center gap-2">
          {activeNote && (
            <div className="flex items-center gap-1.5 text-[12px]">
              <span className="text-[var(--text-muted)] capitalize">{activeNote.section}</span>
              <span className="text-[var(--text-muted)]">/</span>
              <span className="text-[var(--text-secondary)] font-medium truncate max-w-[280px]">
                {activeNote.title}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          {activeNote && (
            <>
              {/* Save */}
              <button
                onClick={() => saveNote()}
                disabled={!isDirty}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-200 ${
                  isDirty
                    ? "bg-[var(--accent)] text-white shadow-sm hover:bg-[var(--accent-hover)] hover:shadow-md active:scale-[0.97]"
                    : "text-emerald-600 bg-emerald-50"
                }`}
                title="Save (Cmd+S)"
              >
                {isDirty ? (
                  <>
                    <Save size={13} />
                    Save
                  </>
                ) : (
                  <>
                    <Check size={13} />
                    Saved
                  </>
                )}
              </button>

              {/* Delete */}
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 transition-all duration-150"
                title="Archive note"
              >
                <Trash2 size={14} />
              </button>

              {/* Close */}
              <button
                onClick={() => closeNote()}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)] transition-all duration-150"
                title="Close note"
              >
                <X size={14} />
              </button>
            </>
          )}

          <div className="w-px h-5 bg-[var(--border-subtle)] mx-1" />

          {/* Search / Command Palette */}
          <button
            onClick={onSearch}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] text-[var(--text-muted)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--text-secondary)] transition-all duration-150"
            title="Command palette (Cmd+K)"
          >
            <Search size={14} />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden sm:inline text-[10px] bg-gray-100 text-[var(--text-muted)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] font-mono">
              <Command size={9} className="inline" />K
            </kbd>
          </button>
        </div>
      </header>

      {/* Delete confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-modal flex items-center justify-center z-50">
          <div className="bg-[var(--surface-raised)] rounded-2xl shadow-[var(--shadow-lg)] p-6 w-[360px] border border-[var(--border-subtle)]">
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Archive note?</h3>
            <p className="text-[13px] text-[var(--text-secondary)] mt-2">
              &ldquo;{activeNote?.title}&rdquo; will be archived. You can find it later in archived notes.
            </p>
            <div className="flex justify-end gap-2.5 mt-5">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)] rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 text-[13px] font-medium bg-red-500 text-white rounded-xl hover:bg-red-600 shadow-sm transition-all active:scale-[0.97]"
              >
                Archive
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
