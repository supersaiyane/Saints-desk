import { useCallback } from "react";
import {
  AlignLeft, AlignCenter, AlignRight,
  TableIcon, ImageIcon, Code, Link2, Minus, Undo2, Redo2,
  ChevronDown, Highlighter, Palette,
} from "lucide-react";
import type { Editor } from "@tiptap/react";
import { useState } from "react";

const COLORS = [
  { label: "Default", value: "" },
  { label: "Gray", value: "#6b7280" },
  { label: "Red", value: "#dc2626" },
  { label: "Orange", value: "#ea580c" },
  { label: "Yellow", value: "#ca8a04" },
  { label: "Green", value: "#16a34a" },
  { label: "Blue", value: "#2563eb" },
  { label: "Purple", value: "#7c3aed" },
  { label: "Pink", value: "#db2777" },
];

const BLOCK_TYPES = [
  { label: "Body", command: (e: Editor) => e.chain().focus().setParagraph().run(), check: (e: Editor) => e.isActive("paragraph") },
  { label: "Title", command: (e: Editor) => e.chain().focus().toggleHeading({ level: 1 }).run(), check: (e: Editor) => e.isActive("heading", { level: 1 }) },
  { label: "Heading", command: (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }).run(), check: (e: Editor) => e.isActive("heading", { level: 2 }) },
  { label: "Subheading", command: (e: Editor) => e.chain().focus().toggleHeading({ level: 3 }).run(), check: (e: Editor) => e.isActive("heading", { level: 3 }) },
  { label: "Code Block", command: (e: Editor) => e.chain().focus().toggleCodeBlock().run(), check: (e: Editor) => e.isActive("codeBlock") },
  { label: "Bullet List", command: (e: Editor) => e.chain().focus().toggleBulletList().run(), check: (e: Editor) => e.isActive("bulletList") },
  { label: "Numbered List", command: (e: Editor) => e.chain().focus().toggleOrderedList().run(), check: (e: Editor) => e.isActive("orderedList") },
  { label: "Checklist", command: (e: Editor) => e.chain().focus().toggleTaskList().run(), check: (e: Editor) => e.isActive("taskList") },
  { label: "Blockquote", command: (e: Editor) => e.chain().focus().toggleBlockquote().run(), check: (e: Editor) => e.isActive("blockquote") },
];

interface ToolbarProps {
  editor: Editor;
}

export default function Toolbar({ editor }: ToolbarProps) {
  const [showBlockMenu, setShowBlockMenu] = useState(false);
  const [showTextColor, setShowTextColor] = useState(false);
  const [showHighlight, setShowHighlight] = useState(false);

  const currentBlock = BLOCK_TYPES.find((b) => b.check(editor))?.label ?? "Body";

  const insertLink = useCallback(() => {
    const url = window.prompt("URL:");
    if (url) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  }, [editor]);

  return (
    <div className="shrink-0 h-10 border-b border-[var(--border-subtle)] flex items-center px-3 gap-0.5 bg-[#fafafa] overflow-x-auto">
      {/* Group 1: Block type */}
      <div className="relative">
        <button
          onClick={() => { setShowBlockMenu(!showBlockMenu); setShowTextColor(false); setShowHighlight(false); }}
          className="flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium text-[var(--text-secondary)] hover:bg-black/5 transition-colors"
        >
          {currentBlock}
          <ChevronDown size={12} />
        </button>
        {showBlockMenu && (
          <div className="absolute top-full left-0 mt-1 bg-white rounded-xl shadow-[var(--shadow-lg)] border border-[var(--border-subtle)] py-1 w-44 z-50">
            {BLOCK_TYPES.map((b) => (
              <button
                key={b.label}
                onClick={() => { b.command(editor); setShowBlockMenu(false); }}
                className={`w-full text-left px-3 py-1.5 text-[12px] transition-colors ${
                  b.check(editor) ? "text-[var(--accent)] bg-blue-50 font-medium" : "text-[var(--text-secondary)] hover:bg-[#f5f5f7]"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <Divider />

      {/* Group 2: Colors */}
      <div className="relative">
        <ToolbarButton
          icon={<Palette size={14} />}
          isActive={false}
          onClick={() => { setShowTextColor(!showTextColor); setShowHighlight(false); setShowBlockMenu(false); }}
          title="Text color"
        />
        {showTextColor && (
          <ColorPicker
            colors={COLORS}
            onSelect={(color) => {
              if (color) {
                editor.chain().focus().setColor(color).run();
              } else {
                editor.chain().focus().unsetColor().run();
              }
              setShowTextColor(false);
            }}
          />
        )}
      </div>
      <div className="relative">
        <ToolbarButton
          icon={<Highlighter size={14} />}
          isActive={editor.isActive("highlight")}
          onClick={() => { setShowHighlight(!showHighlight); setShowTextColor(false); setShowBlockMenu(false); }}
          title="Highlight"
        />
        {showHighlight && (
          <ColorPicker
            colors={COLORS}
            onSelect={(color) => {
              if (color) {
                editor.chain().focus().toggleHighlight({ color }).run();
              } else {
                editor.chain().focus().unsetHighlight().run();
              }
              setShowHighlight(false);
            }}
          />
        )}
      </div>

      <Divider />

      {/* Group 3: Alignment */}
      <ToolbarButton icon={<AlignLeft size={14} />} isActive={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()} title="Align left" />
      <ToolbarButton icon={<AlignCenter size={14} />} isActive={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()} title="Align center" />
      <ToolbarButton icon={<AlignRight size={14} />} isActive={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()} title="Align right" />

      <Divider />

      {/* Group 4: Quick inserts */}
      <ToolbarButton icon={<TableIcon size={14} />} isActive={false} onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert table" />
      <ToolbarButton icon={<ImageIcon size={14} />} isActive={false} onClick={() => { const url = window.prompt("Image URL:"); if (url) editor.chain().focus().setImage({ src: url }).run(); }} title="Insert image" />
      <ToolbarButton icon={<Link2 size={14} />} isActive={editor.isActive("link")} onClick={insertLink} title="Insert link" />
      <ToolbarButton icon={<Code size={14} />} isActive={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code block" />
      <ToolbarButton icon={<Minus size={14} />} isActive={false} onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Horizontal rule" />

      <div className="flex-1" />

      {/* Group 5: Undo/Redo */}
      <ToolbarButton icon={<Undo2 size={14} />} isActive={false} onClick={() => editor.chain().focus().undo().run()} title="Undo (Cmd+Z)" disabled={!editor.can().undo()} />
      <ToolbarButton icon={<Redo2 size={14} />} isActive={false} onClick={() => editor.chain().focus().redo().run()} title="Redo (Cmd+Shift+Z)" disabled={!editor.can().redo()} />
    </div>
  );
}

function ToolbarButton({
  icon,
  isActive,
  onClick,
  title,
  disabled = false,
}: {
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
  title: string;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${
        disabled
          ? "text-[var(--text-muted)]/40 cursor-default"
          : isActive
            ? "bg-[var(--accent)]/10 text-[var(--accent)]"
            : "text-[var(--text-muted)] hover:bg-black/5 hover:text-[var(--text-secondary)]"
      }`}
    >
      {icon}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-black/8 mx-1" />;
}

function ColorPicker({
  colors,
  onSelect,
}: {
  colors: Array<{ label: string; value: string }>;
  onSelect: (color: string) => void;
}) {
  return (
    <div className="absolute top-full left-0 mt-1 bg-white rounded-xl shadow-[var(--shadow-lg)] border border-[var(--border-subtle)] p-2 z-50">
      <div className="grid grid-cols-5 gap-1.5">
        {colors.map((c) => (
          <button
            key={c.label}
            onClick={() => onSelect(c.value)}
            title={c.label}
            className="w-6 h-6 rounded-full border border-black/10 hover:scale-110 transition-transform"
            style={{ backgroundColor: c.value || "#1a1a2e" }}
          />
        ))}
      </div>
    </div>
  );
}
