import { useCallback, useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { useNotesStore } from "../../stores/notes";
import { createExtensions } from "./extensions";
import { serializeToMarkdown } from "./MarkdownSerializer";
import SlashMenu from "./SlashMenu";
import Toolbar from "./Toolbar";
import SelectionPopup from "./SelectionPopup";

export default function Editor() {
  const { activeNote, updateBody, saveNote, isDirty } = useNotesStore();
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [slashMenu, setSlashMenu] = useState<{
    isOpen: boolean;
    position: { top: number; left: number };
  }>({ isOpen: false, position: { top: 0, left: 0 } });

  const editor = useEditor({
    extensions: createExtensions(),
    content: "",
    onUpdate: ({ editor: ed }) => {
      const md = serializeToMarkdown(ed.getJSON());
      updateBody(md);
      scheduleSave();
    },
    editorProps: {
      handleKeyDown: (_view, event) => {
        if (event.key === "/" && !slashMenu.isOpen) {
          // Get cursor position for menu placement
          const { top, left } = _view.coordsAtPos(
            _view.state.selection.from,
          );
          setTimeout(() => {
            setSlashMenu({
              isOpen: true,
              position: { top: top + 24, left },
            });
          }, 0);
        }
        return false;
      },
    },
  });

  // Set editor content when active note changes
  useEffect(() => {
    if (editor && activeNote) {
      // Prevent update loop: only set content if it actually changed
      const currentMd = serializeToMarkdown(editor.getJSON());
      if (currentMd !== activeNote.body) {
        editor.commands.setContent(markdownToHtml(activeNote.body));
      }
    }
  }, [editor, activeNote?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save debounce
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
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Save before unload
  useEffect(() => {
    const handler = () => {
      if (isDirty) saveNote();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, saveNote]);

  if (!activeNote) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
            <span className="text-2xl">&#9998;</span>
          </div>
          <div>
            <p className="text-[15px] font-medium text-[var(--text-secondary)]">No note selected</p>
            <p className="text-[13px] text-[var(--text-muted)] mt-1">
              Pick one from the sidebar or press <kbd className="text-[11px] bg-gray-100 px-1.5 py-0.5 rounded border border-[var(--border-subtle)] font-mono">Cmd+N</kbd> to create
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[var(--surface)]">
      {/* Title area */}
      <div className="px-10 pt-6 pb-2">
        <h1 className="text-[24px] font-bold text-[var(--text-primary)] tracking-tight leading-tight">
          {activeNote.title}
        </h1>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-[11px] text-[var(--text-muted)] capitalize">{activeNote.section}</span>
          {activeNote.tags.length > 0 && (
            <>
              <span className="text-[var(--text-muted)]">·</span>
              {activeNote.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[11px] font-medium text-[var(--accent)] bg-blue-50 px-2 py-0.5 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Persistent Toolbar */}
      {editor && <Toolbar editor={editor} />}

      {/* Tiptap Editor */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="max-w-[720px] mx-auto px-10 py-6">
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Selection Popup (Bubble Menu) */}
      {editor && <SelectionPopup editor={editor} />}

      {/* Slash Menu */}
      {editor && (
        <SlashMenu
          editor={editor}
          isOpen={slashMenu.isOpen}
          onClose={() => setSlashMenu({ ...slashMenu, isOpen: false })}
          position={slashMenu.position}
        />
      )}

      {/* Status footer */}
      <div className="shrink-0 h-6 border-t border-[var(--border-subtle)] flex items-center justify-end px-4 text-[10px] text-[var(--text-muted)] bg-[#fafafa]">
        {isDirty ? "Unsaved changes" : "Saved"}
      </div>
    </div>
  );
}

/**
 * Simple markdown → HTML for Tiptap's setContent.
 * Handles common constructs. Tiptap parses HTML well.
 */
function markdownToHtml(md: string): string {
  let html = md;

  // Code blocks (must be done before inline code)
  html = html.replace(
    /```(\w*)\n([\s\S]*?)```/g,
    (_match, lang, code) =>
      `<pre><code class="language-${lang}">${escapeHtml(code.trim())}</code></pre>`,
  );

  // Headings
  html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
  html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
  html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>");

  // Task lists
  html = html.replace(
    /^- \[x\] (.+)$/gm,
    '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked /><span>$1</span></label></li></ul>',
  );
  html = html.replace(
    /^- \[ \] (.+)$/gm,
    '<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox" /><span>$1</span></label></li></ul>',
  );

  // Unordered lists
  html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => {
    if (match.includes('data-type="taskItem"')) return match;
    return `<ul>${match}</ul>`;
  });

  // Bold, italic, inline code, strikethrough
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/~~(.+?)~~/g, "<s>$1</s>");
  html = html.replace(/`(.+?)`/g, "<code>$1</code>");

  // Links
  html = html.replace(
    /\[(.+?)\]\((.+?)\)/g,
    '<a href="$2">$1</a>',
  );

  // Images
  html = html.replace(
    /!\[(.+?)\]\((.+?)\)/g,
    '<img src="$2" alt="$1" />',
  );

  // Blockquotes
  html = html.replace(/^> (.+)$/gm, "<blockquote><p>$1</p></blockquote>");

  // Horizontal rules
  html = html.replace(/^---$/gm, "<hr />");

  // Tables (GFM)
  html = html.replace(
    /(\|.+\|)\n(\|[\s:|-]+\|)\n((?:\|.+\|\n?)+)/g,
    (_match, headerLine: string, _sep: string, bodyLines: string) => {
      const headers = headerLine
        .split("|")
        .filter((c: string) => c.trim())
        .map((c: string) => `<th>${c.trim()}</th>`)
        .join("");
      const rows = bodyLines
        .trim()
        .split("\n")
        .map((line: string) => {
          const cells = line
            .split("|")
            .filter((c: string) => c.trim())
            .map((c: string) => `<td>${c.trim()}</td>`)
            .join("");
          return `<tr>${cells}</tr>`;
        })
        .join("");
      return `<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`;
    },
  );

  // Paragraphs: wrap remaining non-block lines
  html = html
    .split("\n\n")
    .map((block) => {
      const trimmed = block.trim();
      if (
        !trimmed ||
        trimmed.startsWith("<h") ||
        trimmed.startsWith("<ul") ||
        trimmed.startsWith("<ol") ||
        trimmed.startsWith("<pre") ||
        trimmed.startsWith("<blockquote") ||
        trimmed.startsWith("<hr") ||
        trimmed.startsWith("<table") ||
        trimmed.startsWith("<img")
      ) {
        return trimmed;
      }
      return `<p>${trimmed.replace(/\n/g, "<br />")}</p>`;
    })
    .join("");

  return html;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
