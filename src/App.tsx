import { useCallback, useEffect, useState } from "react";
import SectionsPane from "./components/SectionsPane";
import NoteList from "./components/NoteList";
import TopBar from "./components/TopBar";
import Editor from "./components/Editor";
import QuickCapture from "./components/QuickCapture";
import CommandPalette from "./components/CommandPalette";
import { useNotesStore } from "./stores/notes";

function App() {
  const { createNote, selectNote, snapshot, fetchDashboard, error, clearError } = useNotesStore();
  const [activeSection, setActiveSection] = useState<string | null>("projects");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQuickCapture, setShowQuickCapture] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  // Fetch dashboard on mount
  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;

      // Cmd+N — new note
      if (meta && e.key === "n" && !e.shiftKey) {
        e.preventDefault();
        setShowCreateModal(true);
      }
      // Cmd+Shift+N — quick capture
      if (meta && e.key === "N" && e.shiftKey) {
        e.preventDefault();
        setShowQuickCapture(true);
      }
      // Cmd+K — command palette
      if (meta && e.key === "k") {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
      }
      // Cmd+T — go to today
      if (meta && e.key === "t" && !e.shiftKey) {
        e.preventDefault();
        if (snapshot?.today) {
          selectNote(snapshot.today.id);
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [snapshot, selectNote]);

  const handleCreateNote = useCallback(() => {
    setShowCreateModal(true);
  }, []);

  const handleCreateSubmit = useCallback(
    async (section: string, title: string) => {
      const note = await createNote(section, title);
      await selectNote(note.id);
      setShowCreateModal(false);
    },
    [createNote, selectNote],
  );

  return (
    <div className="flex h-screen bg-white text-[var(--text-primary)] overflow-hidden">
      {/* Pane 1: Sections */}
      <SectionsPane
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onCreateNote={handleCreateNote}
      />

      {/* Pane 2: Note List */}
      <NoteList
        section={activeSection}
        onCreateNote={handleCreateNote}
      />

      {/* Pane 3: Editor */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onSearch={() => setShowCommandPalette(true)} />
        <Editor />
      </div>

      {/* Error toast */}
      {error && (
        <div className="fixed bottom-5 right-5 bg-white border border-red-100 text-red-700 px-4 py-3 rounded-xl shadow-[var(--shadow-lg)] text-[13px] z-50 animate-[slideUp_0.3s_ease]">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
            <span>{error}</span>
            <button onClick={clearError} className="text-red-300 hover:text-red-500 transition-colors ml-2">
              <span className="text-lg leading-none">&times;</span>
            </button>
          </div>
        </div>
      )}

      {/* Create note modal */}
      {showCreateModal && (
        <CreateNoteModal
          onSubmit={handleCreateSubmit}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* Quick Capture */}
      <QuickCapture
        isOpen={showQuickCapture}
        onClose={() => setShowQuickCapture(false)}
      />

      {/* Command Palette */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        onCreateNote={handleCreateNote}
        onQuickCapture={() => {
          setShowCommandPalette(false);
          setShowQuickCapture(true);
        }}
      />
    </div>
  );
}

function CreateNoteModal({
  onSubmit,
  onClose,
}: {
  onSubmit: (section: string, title: string) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [section, setSection] = useState("projects");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onSubmit(section, title.trim());
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-modal flex items-center justify-center z-50">
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--surface-raised)] rounded-2xl shadow-[var(--shadow-lg)] p-6 w-[400px] border border-[var(--border-subtle)]"
      >
        <h2 className="text-[17px] font-semibold text-[var(--text-primary)] mb-5">Create Note</h2>
        <div className="space-y-4">
          <div>
            <label className="text-[12px] font-medium text-[var(--text-secondary)] uppercase tracking-wider block mb-1.5">Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-[14px] bg-[var(--sidebar-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition-all"
            >
              <option value="projects">Projects</option>
              <option value="ideas">Ideas</option>
              <option value="content">Content</option>
              <option value="metrics">Metrics</option>
              <option value="reference">Reference</option>
            </select>
          </div>
          <div>
            <label className="text-[12px] font-medium text-[var(--text-secondary)] uppercase tracking-wider block mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-[14px] bg-[var(--sidebar-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition-all placeholder:text-[var(--text-muted)]"
              placeholder="What's this about?"
              autoFocus
            />
          </div>
        </div>
        <div className="flex justify-end gap-2.5 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)] rounded-xl transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!title.trim()}
            className="px-4 py-2 text-[13px] font-medium bg-[var(--accent)] text-white rounded-xl hover:bg-[var(--accent-hover)] disabled:opacity-40 shadow-sm hover:shadow-md transition-all active:scale-[0.97]"
          >
            Create
          </button>
        </div>
      </form>
    </div>
  );
}

export default App;
