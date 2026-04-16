import { useCallback, useEffect, useRef } from "react";
import { useNotesStore } from "../../stores/notes";

export default function Editor() {
  const { activeNote, updateBody, saveNote, isDirty } = useNotesStore();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-save on debounce
  const scheduleSave = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveNote();
    }, 1500);
  }, [saveNote]);

  // Save on Cmd+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        saveNote();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [saveNote]);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // Save before unload
  useEffect(() => {
    const handler = () => {
      if (isDirty) {
        saveNote();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, saveNote]);

  if (!activeNote) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        <div className="text-center">
          <p className="text-lg">Select a note from the sidebar</p>
          <p className="text-sm mt-1">or press Cmd+N to create one</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Title */}
      <div className="px-8 pt-6 pb-2">
        <h1 className="text-2xl font-bold text-gray-900 outline-none">
          {activeNote.title}
        </h1>
        <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
          <span>{activeNote.section}</span>
          {activeNote.tags.length > 0 && (
            <>
              <span>·</span>
              {activeNote.tags.map((tag) => (
                <span
                  key={tag}
                  className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded"
                >
                  {tag}
                </span>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-8 py-4">
        <textarea
          ref={textareaRef}
          value={activeNote.body}
          onChange={(e) => {
            updateBody(e.target.value);
            scheduleSave();
          }}
          className="w-full h-full min-h-[500px] resize-none outline-none text-gray-800 font-mono text-sm leading-relaxed"
          placeholder="Start writing..."
          spellCheck={false}
        />
      </div>
    </div>
  );
}
