import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";

interface SlashMenuItem {
  title: string;
  description: string;
  icon: string;
  action: (editor: Editor) => void;
}

const ITEMS: SlashMenuItem[] = [
  {
    title: "Heading 1",
    description: "Large heading",
    icon: "H1",
    action: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    title: "Heading 2",
    description: "Medium heading",
    icon: "H2",
    action: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    title: "Heading 3",
    description: "Small heading",
    icon: "H3",
    action: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    title: "Bullet List",
    description: "Unordered list",
    icon: "•",
    action: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    title: "Numbered List",
    description: "Ordered list",
    icon: "1.",
    action: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    title: "Task List",
    description: "Checklist with checkboxes",
    icon: "☑",
    action: (e) => e.chain().focus().toggleTaskList().run(),
  },
  {
    title: "Code Block",
    description: "Code with syntax highlighting",
    icon: "<>",
    action: (e) => e.chain().focus().toggleCodeBlock().run(),
  },
  {
    title: "Blockquote",
    description: "Quote block",
    icon: "❝",
    action: (e) => e.chain().focus().toggleBlockquote().run(),
  },
  {
    title: "Horizontal Rule",
    description: "Divider line",
    icon: "—",
    action: (e) => e.chain().focus().setHorizontalRule().run(),
  },
  {
    title: "Table",
    description: "3×3 table",
    icon: "⊞",
    action: (e) =>
      e
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run(),
  },
];

interface SlashMenuProps {
  editor: Editor;
  isOpen: boolean;
  onClose: () => void;
  position: { top: number; left: number };
}

export default function SlashMenu({
  editor,
  isOpen,
  onClose,
  position,
}: SlashMenuProps) {
  const [filter, setFilter] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  const filtered = ITEMS.filter(
    (item) =>
      item.title.toLowerCase().includes(filter.toLowerCase()) ||
      item.description.toLowerCase().includes(filter.toLowerCase()),
  );

  const execute = useCallback(
    (item: SlashMenuItem) => {
      // Delete the slash and any filter text
      const { from } = editor.state.selection;
      const textBefore = editor.state.doc.textBetween(
        Math.max(0, from - filter.length - 1),
        from,
      );
      const slashPos = textBefore.lastIndexOf("/");
      if (slashPos >= 0) {
        editor
          .chain()
          .focus()
          .deleteRange({
            from: from - filter.length - 1,
            to: from,
          })
          .run();
      }
      item.action(editor);
      onClose();
    },
    [editor, filter, onClose],
  );

  useEffect(() => {
    if (!isOpen) {
      setFilter("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        e.preventDefault();
      } else if (e.key === "ArrowDown") {
        setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
        e.preventDefault();
      } else if (e.key === "ArrowUp") {
        setSelectedIndex((i) => Math.max(i - 1, 0));
        e.preventDefault();
      } else if (e.key === "Enter") {
        if (filtered[selectedIndex]) {
          execute(filtered[selectedIndex]);
        }
        e.preventDefault();
      } else if (e.key === "Backspace" && filter === "") {
        onClose();
      } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
        setFilter((f) => f + e.key);
        setSelectedIndex(0);
      }
    };

    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [isOpen, filter, selectedIndex, filtered, execute, onClose]);

  if (!isOpen || filtered.length === 0) return null;

  return (
    <div
      ref={menuRef}
      className="fixed bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl shadow-[var(--shadow-lg)] py-1.5 w-[260px] z-50 max-h-80 overflow-y-auto"
      style={{ top: position.top, left: position.left }}
    >
      {filtered.map((item, i) => (
        <button
          key={item.title}
          onClick={() => execute(item)}
          className={`w-full text-left px-3 py-2 flex items-center gap-3 text-[13px] transition-colors ${
            i === selectedIndex ? "bg-[var(--sidebar-active)] text-[var(--sidebar-active-text)]" : "text-[var(--text-secondary)] hover:bg-[var(--sidebar-hover)]"
          }`}
        >
          <span className="w-7 h-7 flex items-center justify-center rounded-lg bg-[var(--sidebar-bg)] text-[var(--text-muted)] text-[11px] font-mono shrink-0">
            {item.icon}
          </span>
          <div>
            <div className="font-medium">{item.title}</div>
            <div className="text-xs text-gray-400">{item.description}</div>
          </div>
        </button>
      ))}
    </div>
  );
}
