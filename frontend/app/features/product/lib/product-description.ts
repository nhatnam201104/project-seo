export type DescriptionBlock =
  | { readonly kind: "paragraph"; readonly text: string }
  | { readonly kind: "list"; readonly items: readonly string[] };

export type DescriptionParts = {
  readonly lead: DescriptionBlock | null;
  readonly more: readonly DescriptionBlock[];
  readonly expandable: boolean;
};

const LIST_ITEM_PREFIX = "- ";
const EMPTY_LIST_MARKER = "-";
const LEAD_EXPANDABLE_LENGTH = 220;
const BLOCK_SEPARATOR = /\n\s*\n/;

function blockLength(block: DescriptionBlock): number {
  return block.kind === "paragraph"
    ? block.text.length
    : block.items.reduce((total, item) => total + item.length, 0);
}

function parseBlock(rawBlock: string): DescriptionBlock[] {
  const lines = rawBlock
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const paragraphLines: string[] = [];
  const items: string[] = [];
  for (const line of lines) {
    if (line === EMPTY_LIST_MARKER || line.startsWith(LIST_ITEM_PREFIX)) {
      const item = line.slice(LIST_ITEM_PREFIX.length).trim();
      if (item.length > 0) items.push(item);
    } else {
      paragraphLines.push(line);
    }
  }
  const blocks: DescriptionBlock[] = [];
  if (paragraphLines.length > 0) {
    blocks.push({ kind: "paragraph", text: paragraphLines.join(" ") });
  }
  if (items.length > 0) {
    blocks.push({ kind: "list", items });
  }
  return blocks;
}

export function parseDescription(text: string | null): readonly DescriptionBlock[] {
  if (!text) return [];
  return text
    .split(BLOCK_SEPARATOR)
    .flatMap(parseBlock)
    .filter((block) => blockLength(block) > 0);
}

export function splitDescription(text: string | null): DescriptionParts {
  const [lead, ...more] = parseDescription(text);
  return {
    lead: lead ?? null,
    more,
    expandable:
      more.length > 0 ||
      (lead !== undefined && blockLength(lead) > LEAD_EXPANDABLE_LENGTH),
  };
}

export function descriptionAsPlainText(text: string | null): string {
  return parseDescription(text)
    .flatMap((block) => (block.kind === "paragraph" ? [block.text] : block.items))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
