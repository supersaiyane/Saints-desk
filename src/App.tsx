import { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import Editor from "./components/Editor";
import QuickCapture from "./components/QuickCapture";
import CommandPalette from "./components/CommandPalette";
import { useNotesStore } from "./stores/notes";

function App() {
  const { createNote, selectNote, snapshot, error, clearError } = useNotesStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQuickCapture, setShowQuickCapture] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);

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
    <div className="flex h-screen bg-white text-gray-900 overflow-hidden">
      <Sidebar onCreateNote={handleCreateNote} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onSearch={() => setShowCommandPalette(true)} />
        <Editor />
      </div>

      {/* Error toast */}
      {error && (
        <div className="fixed bottom-4 right-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg shadow-lg text-sm">
          <div className="flex items-center gap-2">
            <span>{error}</span>
            <button onClick={clearError} className="text-red-400 hover:text-red-600">
              x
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
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow-xl p-6 w-96"
      >
        <h2 className="text-lg font-semibold mb-4">New Note</h2>
        <div className="space-y-3">
          <div>
            <label className="text-sm text-gray-600 block mb-1">Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
            >
              <option value="projects">Projects</option>
              <option value="ideas">Ideas</option>
              <option value="content">Content</option>
              <option value="metrics">Metrics</option>
              <option value="reference">Reference</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-gray-600 block mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              placeholder="Note title"
              autoFocus
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!title.trim()}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Create
          </button>
        </div>
      </form>
    </div>
  );
}

export default App;
