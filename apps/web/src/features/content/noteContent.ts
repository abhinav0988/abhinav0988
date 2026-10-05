/** Lightweight note content helpers — no TipTap dependency (safe for list previews). */

type JsonNode = {
  text?: string;
  type?: string;
  content?: JsonNode[];
};

export function parseNoteContent(content: string): JsonNode | string {
  if (!content) return '';
  try {
    const parsed = JSON.parse(content);
    return parsed && typeof parsed === 'object' ? (parsed as JsonNode) : content;
  } catch {
    return content;
  }
}

export function noteText(content: string): string {
  const doc = parseNoteContent(content);
  if (typeof doc === 'string') return doc;
  const out: string[] = [];
  const walk = (n: JsonNode) => {
    if (n.text) out.push(n.text);
    n.content?.forEach(walk);
    if (n.type === 'paragraph' || n.type === 'heading') out.push(' ');
  };
  walk(doc);
  return out.join('').replace(/\s+/g, ' ').trim();
}
