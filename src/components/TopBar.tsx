import { Search } from "lucide-react";
import { useNotesStore } from "../stores/notes";

interface TopBarProps {
  onSearch: () => void;
}

export default function TopBar({ onSearch }: TopBarProps) {
  const { isDirty } = useNotesStore();

  return (
    <header className="h-12 border-b border-gray-200 flex items-center justify-between px-4 bg-white">
      <div className="flex items-center gap-2">
        {isDirty && (
          <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
            Unsaved
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onSearch}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          title="Search (Cmd+Shift+F)"
        >
          <Search size={18} />
        </button>
      </div>
    </header>
  );
}
