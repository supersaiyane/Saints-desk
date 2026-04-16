import { BubbleMenu, type Editor } from "@tiptap/react";
import { Bold, Italic, Underline as UnderlineIcon, Strikethrough, Code, Link2, Highlighter } from "lucide-react";
import { useCallback } from "react";

interface SelectionPopupProps {
  editor: Editor;
}

export default function SelectionPopup({ editor }: SelectionPopupProps) {
  const insertLink = useCallback(() => {
    const url = window.prompt("URL:");
    if (url) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  }, [editor]);

  return (
    <BubbleMenu
      editor={editor}
      tippyOptions={{
        duration: [80, 0],
        placement: "top",
        offset: [0, 8],
      }}
      className="bg-[#1a1a2e] rounded-lg shadow-[var(--shadow-lg)] flex items-center gap-0.5 px-1 py-0.5"
    >
      <BubbleButton
        isActive={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
        label="Bold"
      >
        <Bold size={14} />
      </BubbleButton>

      <BubbleButton
        isActive={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        label="Italic"
      >
        <Italic size={14} />
      </BubbleButton>

      <BubbleButton
        isActive={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        label="Underline"
      >
        <UnderlineIcon size={14} />
      </BubbleButton>

      <BubbleButton
        isActive={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        label="Strikethrough"
      >
        <Strikethrough size={14} />
      </BubbleButton>

      <BubbleButton
        isActive={editor.isActive("code")}
        onClick={() => editor.chain().focus().toggleCode().run()}
        label="Code"
      >
        <Code size={14} />
      </BubbleButton>

      <div className="w-px h-4 bg-white/20 mx-0.5" />

      <BubbleButton
        isActive={editor.isActive("link")}
        onClick={insertLink}
        label="Link"
      >
        <Link2 size={14} />
      </BubbleButton>

      <BubbleButton
        isActive={editor.isActive("highlight")}
        onClick={() => editor.chain().focus().toggleHighlight({ color: "#fef08a" }).run()}
        label="Highlight"
      >
        <Highlighter size={14} />
      </BubbleButton>
    </BubbleMenu>
  );
}

function BubbleButton({
  isActive,
  onClick,
  label,
  children,
}: {
  isActive: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${
        isActive
          ? "bg-white/20 text-white"
          : "text-white/60 hover:text-white hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}
