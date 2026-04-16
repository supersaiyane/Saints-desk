import type { JSONContent } from "@tiptap/react";

/**
 * Serialize Tiptap JSON to canonical markdown.
 *
 * Invariant: markdown → editor → markdown must round-trip losslessly
 * for all supported constructs.
 */
export function serializeToMarkdown(doc: JSONContent): string {
  if (!doc.content) return "";
  return doc.content.map((node) => serializeNode(node)).join("\n\n");
}

function serializeNode(node: JSONContent, indent: string = ""): string {
  switch (node.type) {
    case "paragraph":
      return indent + serializeInline(node.content ?? []);

    case "heading": {
      const level = (node.attrs?.level as number) ?? 1;
      const prefix = "#".repeat(level);
      return `${prefix} ${serializeInline(node.content ?? [])}`;
    }

    case "bulletList":
      return (node.content ?? [])
        .map((item) => serializeListItem(item, indent, "-"))
        .join("\n");

    case "orderedList":
      return (node.content ?? [])
        .map((item, i) => serializeListItem(item, indent, `${i + 1}.`))
        .join("\n");

    case "taskList":
      return (node.content ?? [])
        .map((item) => {
          const checked = item.attrs?.checked ? "x" : " ";
          const content = serializeListItemContent(item);
          return `${indent}- [${checked}] ${content}`;
        })
        .join("\n");

    case "codeBlock": {
      const lang = (node.attrs?.language as string) ?? "";
      const code = node.content?.map((c) => c.text ?? "").join("") ?? "";
      return `\`\`\`${lang}\n${code}\n\`\`\``;
    }

    case "blockquote":
      return (node.content ?? [])
        .map((child) => `> ${serializeNode(child)}`)
        .join("\n");

    case "horizontalRule":
      return "---";

    case "image": {
      const src = (node.attrs?.src as string) ?? "";
      const alt = (node.attrs?.alt as string) ?? "";
      return `![${alt}](${src})`;
    }

    case "table":
      return serializeTable(node);

    default:
      return serializeInline(node.content ?? []);
  }
}

function serializeListItem(
  item: JSONContent,
  indent: string,
  bullet: string,
): string {
  const content = serializeListItemContent(item);
  const nested = (item.content ?? [])
    .filter(
      (child) =>
        child.type === "bulletList" ||
        child.type === "orderedList" ||
        child.type === "taskList",
    )
    .map((child) => serializeNode(child, indent + "  "))
    .join("\n");

  const line = `${indent}${bullet} ${content}`;
  return nested ? `${line}\n${nested}` : line;
}

function serializeListItemContent(item: JSONContent): string {
  return (item.content ?? [])
    .filter(
      (child) =>
        child.type !== "bulletList" &&
        child.type !== "orderedList" &&
        child.type !== "taskList",
    )
    .map((child) => serializeInline(child.content ?? []))
    .join("\n");
}

function serializeInline(nodes: JSONContent[]): string {
  return nodes.map(serializeInlineNode).join("");
}

function serializeInlineNode(node: JSONContent): string {
  if (node.type === "text") {
    let text = node.text ?? "";
    const marks = node.marks ?? [];

    for (const mark of marks) {
      switch (mark.type) {
        case "bold":
          text = `**${text}**`;
          break;
        case "italic":
          text = `*${text}*`;
          break;
        case "strike":
          text = `~~${text}~~`;
          break;
        case "code":
          text = `\`${text}\``;
          break;
        case "link":
          text = `[${text}](${(mark.attrs?.href as string) ?? ""})`;
          break;
      }
    }
    return text;
  }

  if (node.type === "hardBreak") {
    return "\n";
  }

  return node.text ?? "";
}

function serializeTable(node: JSONContent): string {
  const rows = node.content ?? [];
  if (rows.length === 0) return "";

  const serializedRows = rows.map((row) =>
    (row.content ?? []).map((cell) =>
      serializeInline(cell.content?.[0]?.content ?? []),
    ),
  );

  const colCount = serializedRows[0]?.length ?? 0;

  // Header row
  const header = `| ${serializedRows[0]?.join(" | ") ?? ""} |`;
  const separator = `| ${Array(colCount).fill("---").join(" | ")} |`;
  const body = serializedRows
    .slice(1)
    .map((row) => `| ${row.join(" | ")} |`)
    .join("\n");

  return [header, separator, body].filter(Boolean).join("\n");
}
