import { Save, Search, Check } from "lucide-react";
import { useNotesStore } from "../stores/notes";

interface TopBarProps {
  onSearch: () => void;
}

export default function TopBar({ onSearch }: TopBarProps) {
  const { isDirty, saveNote, activeNote } = useNotesStore();

  return (
    <header className="h-12 shrink-0 border-b border-gray-200 flex items-center justify-between px-4 bg-white">
      <div className="flex items-center gap-2">
        {activeNote && (
          <span className="text-xs text-gray-400 truncate max-w-[300px]">
            {activeNote.section} / {activeNote.title}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {/* Save button */}
        {activeNote && (
          <button
            onClick={() => saveNote()}
            disabled={!isDirty}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
              isDirty
                ? "bg-blue-600 text-white hover:bg-blue-700"
                : "bg-gray-100 text-gray-400 cursor-default"
            }`}
            title="Save (Cmd+S)"
          >
            {isDirty ? (
              <>
                <Save size={14} />
                Save
              </>
            ) : (
              <>
                <Check size={14} />
                Saved
              </>
            )}
          </button>
        )}

        {/* Search */}
        <button
          onClick={onSearch}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          title="Search (Cmd+K)"
        >
          <Search size={18} />
        </button>
      </div>
    </header>
  );
}
