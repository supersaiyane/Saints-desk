import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignLeft, AlignCenter, AlignRight,
  TableIcon, ImageIcon, Code, Link2, Minus, Undo2, Redo2,
  ChevronDown, Highlighter, Palette,
  Plus, Trash2, ArrowDown, ArrowRight,
} from "lucide-react";
import type { Editor } from "@tiptap/react";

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
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const currentBlock = BLOCK_TYPES.find((b) => b.check(editor))?.label ?? "Body";

  // Close menus on click outside
  useEffect(() => {
    if (!openMenu) return;
    const handler = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openMenu]);

  const toggleMenu = (name: string) => {
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  const insertLink = useCallback(() => {
    const url = window.prompt("URL:");
    if (url) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  }, [editor]);

  const isInTable = editor.isActive("table");

  return (
    <div ref={toolbarRef} className="shrink-0 border-b border-[var(--border-subtle)] flex flex-wrap items-center px-3 py-1.5 gap-0.5 bg-[#fafafa]">
      {/* Group 1: Block type dropdown */}
      <div className="relative">
        <button
          onMouseDown={(e) => { e.preventDefault(); toggleMenu("block"); }}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[12px] font-medium text-[var(--text-secondary)] hover:bg-black/5 transition-colors"
        >
          {currentBlock}
          <ChevronDown size={12} />
        </button>
        {openMenu === "block" && (
          <Dropdown>
            {BLOCK_TYPES.map((b) => (
              <button
                key={b.label}
                onMouseDown={(e) => { e.preventDefault(); b.command(editor); setOpenMenu(null); }}
                className={`w-full text-left px-3 py-1.5 text-[12px] transition-colors ${
                  b.check(editor) ? "text-[var(--accent)] bg-blue-50 font-medium" : "text-[var(--text-secondary)] hover:bg-[#f5f5f7]"
                }`}
              >
                {b.label}
              </button>
            ))}
          </Dropdown>
        )}
      </div>

      <Divider />

      {/* Group 2: Text color */}
      <div className="relative">
        <ToolbarButton
          icon={<Palette size={14} />}
          isActive={false}
          onMouseDown={() => toggleMenu("color")}
          title="Text color"
        />
        {openMenu === "color" && (
          <Dropdown>
            <div className="p-2">
              <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-2 px-1">Text Color</p>
              <div className="grid grid-cols-5 gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c.label}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (c.value) { editor.chain().focus().setColor(c.value).run(); }
                      else { editor.chain().focus().unsetColor().run(); }
                      setOpenMenu(null);
                    }}
                    title={c.label}
                    className="w-7 h-7 rounded-full border border-black/10 hover:scale-110 transition-transform"
                    style={{ backgroundColor: c.value || "#1a1a2e" }}
                  />
                ))}
              </div>
            </div>
          </Dropdown>
        )}
      </div>

      {/* Highlight */}
      <div className="relative">
        <ToolbarButton
          icon={<Highlighter size={14} />}
          isActive={editor.isActive("highlight")}
          onMouseDown={() => toggleMenu("highlight")}
          title="Highlight"
        />
        {openMenu === "highlight" && (
          <Dropdown>
            <div className="p-2">
              <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-2 px-1">Highlight</p>
              <div className="grid grid-cols-5 gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c.label}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (c.value) { editor.chain().focus().toggleHighlight({ color: c.value }).run(); }
                      else { editor.chain().focus().unsetHighlight().run(); }
                      setOpenMenu(null);
                    }}
                    title={c.label}
                    className="w-7 h-7 rounded-full border border-black/10 hover:scale-110 transition-transform"
                    style={{ backgroundColor: c.value || "#f5f5f5" }}
                  />
                ))}
              </div>
            </div>
          </Dropdown>
        )}
      </div>

      <Divider />

      {/* Group 3: Alignment */}
      <ToolbarButton icon={<AlignLeft size={14} />} isActive={editor.isActive({ textAlign: "left" })} onMouseDown={() => editor.chain().focus().setTextAlign("left").run()} title="Align left" />
      <ToolbarButton icon={<AlignCenter size={14} />} isActive={editor.isActive({ textAlign: "center" })} onMouseDown={() => editor.chain().focus().setTextAlign("center").run()} title="Align center" />
      <ToolbarButton icon={<AlignRight size={14} />} isActive={editor.isActive({ textAlign: "right" })} onMouseDown={() => editor.chain().focus().setTextAlign("right").run()} title="Align right" />

      <Divider />

      {/* Group 4: Table insert with grid picker */}
      <div className="relative">
        <ToolbarButton
          icon={<TableIcon size={14} />}
          isActive={isInTable}
          onMouseDown={() => toggleMenu("table")}
          title="Insert table"
        />
        {openMenu === "table" && (
          <Dropdown>
            <TableGridPicker
              onSelect={(rows, cols) => {
                editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
                setOpenMenu(null);
              }}
            />
          </Dropdown>
        )}
      </div>

      <ToolbarButton icon={<ImageIcon size={14} />} isActive={false} onMouseDown={() => { const url = window.prompt("Image URL:"); if (url) editor.chain().focus().setImage({ src: url }).run(); }} title="Insert image" />
      <ToolbarButton icon={<Link2 size={14} />} isActive={editor.isActive("link")} onMouseDown={insertLink} title="Insert link" />
      <ToolbarButton icon={<Code size={14} />} isActive={editor.isActive("codeBlock")} onMouseDown={() => editor.chain().focus().toggleCodeBlock().run()} title="Code block" />
      <ToolbarButton icon={<Minus size={14} />} isActive={false} onMouseDown={() => editor.chain().focus().setHorizontalRule().run()} title="Horizontal rule" />

      {/* Table controls — show when cursor is in a table */}
      {isInTable && (
        <>
          <Divider />
          <ToolbarButton icon={<><ArrowDown size={12} /><Plus size={8} /></>} isActive={false} onMouseDown={() => editor.chain().focus().addRowAfter().run()} title="Add row below" />
          <ToolbarButton icon={<><ArrowRight size={12} /><Plus size={8} /></>} isActive={false} onMouseDown={() => editor.chain().focus().addColumnAfter().run()} title="Add column right" />
          <ToolbarButton icon={<><ArrowDown size={12} /><Trash2 size={8} /></>} isActive={false} onMouseDown={() => editor.chain().focus().deleteRow().run()} title="Delete row" />
          <ToolbarButton icon={<><ArrowRight size={12} /><Trash2 size={8} /></>} isActive={false} onMouseDown={() => editor.chain().focus().deleteColumn().run()} title="Delete column" />
          <ToolbarButton icon={<Trash2 size={14} />} isActive={false} onMouseDown={() => editor.chain().focus().deleteTable().run()} title="Delete table" />
        </>
      )}

      <div className="flex-1" />

      {/* Group 5: Undo/Redo */}
      <ToolbarButton icon={<Undo2 size={14} />} isActive={false} onMouseDown={() => editor.chain().focus().undo().run()} title="Undo (Cmd+Z)" disabled={!editor.can().undo()} />
      <ToolbarButton icon={<Redo2 size={14} />} isActive={false} onMouseDown={() => editor.chain().focus().redo().run()} title="Redo (Cmd+Shift+Z)" disabled={!editor.can().redo()} />
    </div>
  );
}

function ToolbarButton({
  icon,
  isActive,
  onMouseDown,
  title,
  disabled = false,
}: {
  icon: React.ReactNode;
  isActive: boolean;
  onMouseDown: () => void;
  title: string;
  disabled?: boolean;
}) {
  return (
    <button
      onMouseDown={(e) => { e.preventDefault(); if (!disabled) onMouseDown(); }}
      disabled={disabled}
      title={title}
      className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${
        disabled
          ? "text-gray-300 cursor-default"
          : isActive
            ? "bg-blue-100 text-[var(--accent)]"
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

function Dropdown({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute top-full left-0 mt-1 bg-white rounded-xl shadow-[var(--shadow-lg)] border border-[var(--border-subtle)] py-1 z-50 min-w-[160px]">
      {children}
    </div>
  );
}

function TableGridPicker({ onSelect }: { onSelect: (rows: number, cols: number) => void }) {
  const [hoverRow, setHoverRow] = useState(0);
  const [hoverCol, setHoverCol] = useState(0);
  const maxRows = 10;
  const maxCols = 10;

  return (
    <div className="p-3">
      <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-2">
        {hoverRow > 0 ? `${hoverRow} x ${hoverCol} table` : "Select size"}
      </p>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${maxCols}, 1fr)` }}>
        {Array.from({ length: maxRows * maxCols }, (_, i) => {
          const r = Math.floor(i / maxCols) + 1;
          const c = (i % maxCols) + 1;
          const isHighlighted = r <= hoverRow && c <= hoverCol;
          return (
            <button
              key={i}
              onMouseEnter={() => { setHoverRow(r); setHoverCol(c); }}
              onMouseDown={(e) => { e.preventDefault(); onSelect(r, c); }}
              className={`w-4 h-4 rounded-[2px] border transition-colors ${
                isHighlighted
                  ? "bg-[var(--accent)] border-[var(--accent)]"
                  : "bg-white border-gray-200 hover:border-gray-300"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
