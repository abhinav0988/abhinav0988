/**
 * Notes are stored as TipTap (StarterKit) JSON by the website. Mobile edits them as lightweight
 * markdown and converts back, preserving headings, lists, quotes, code blocks, rules and the
 * bold / italic / code / strike marks. Plain-text legacy notes pass through unchanged.
 */

export interface Mark {
  type: string;
}
export interface Node {
  type: string;
  text?: string;
  marks?: Mark[];
  attrs?: Record<string, unknown>;
  content?: Node[];
}

export function parseDoc(content: string | null | undefined): Node | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content);
    return parsed && typeof parsed === 'object' && parsed.type === 'doc' ? (parsed as Node) : null;
  } catch {
    return null;
  }
}

const WRAP: Record<string, string> = { bold: '**', italic: '*', code: '`', strike: '~~' };

function inlineToMd(nodes: Node[] = []): string {
  return nodes
    .map((n) => {
      if (n.type === 'hardBreak') return '\n';
      let t = n.text ?? '';
      for (const m of n.marks ?? []) if (WRAP[m.type]) t = `${WRAP[m.type]}${t}${WRAP[m.type]}`;
      return t;
    })
    .join('');
}

function blockToMd(n: Node, indent = ''): string {
  switch (n.type) {
    case 'heading':
      return `${'#'.repeat(Number(n.attrs?.level ?? 1))} ${inlineToMd(n.content)}`;
    case 'paragraph':
      return indent + inlineToMd(n.content);
    case 'bulletList':
    case 'orderedList':
      return (n.content ?? [])
        .map((li, i) => {
          const prefix = n.type === 'bulletList' ? '- ' : `${i + 1}. `;
          const [first, ...rest] = li.content ?? [];
          const head = `${indent}${prefix}${first ? inlineToMd(first.content) : ''}`;
          const nested = rest.map((c) => blockToMd(c, `${indent}  `)).join('\n');
          return nested ? `${head}\n${nested}` : head;
        })
        .join('\n');
    case 'blockquote':
      return (n.content ?? []).map((c) => `> ${blockToMd(c)}`).join('\n');
    case 'codeBlock':
      return `\`\`\`\n${(n.content ?? []).map((c) => c.text ?? '').join('')}\n\`\`\``;
    case 'horizontalRule':
      return '---';
    default:
      return inlineToMd(n.content);
  }
}

/** TipTap JSON (or legacy plain text) → editable markdown. */
export function toMarkdown(content: string | null | undefined): string {
  const doc = parseDoc(content);
  if (!doc) return content ?? '';
  return (doc.content ?? []).map((b) => blockToMd(b)).join('\n\n');
}

const INLINE_RE = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*]+\*)/g;

export function parseInline(text: string): Node[] {
  const out: Node[] = [];
  for (const part of text.split(INLINE_RE)) {
    if (!part) continue;
    const m =
      part.startsWith('**') && part.endsWith('**') && part.length > 4
        ? ['bold', part.slice(2, -2)]
        : part.startsWith('~~') && part.endsWith('~~') && part.length > 4
          ? ['strike', part.slice(2, -2)]
          : part.startsWith('`') && part.endsWith('`') && part.length > 2
            ? ['code', part.slice(1, -1)]
            : part.startsWith('*') && part.endsWith('*') && part.length > 2
              ? ['italic', part.slice(1, -1)]
              : null;
    out.push(m ? { type: 'text', text: m[1], marks: [{ type: m[0] }] } : { type: 'text', text: part });
  }
  return out;
}

const para = (text: string): Node => (text ? { type: 'paragraph', content: parseInline(text) } : { type: 'paragraph' });

/** Editable markdown → TipTap JSON string accepted by the website editor. */
export function fromMarkdown(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks: Node[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    if (line.startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      blocks.push({ type: 'codeBlock', content: code.length ? [{ type: 'text', text: code.join('\n') }] : undefined });
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      blocks.push({ type: 'heading', attrs: { level: h[1].length }, content: parseInline(h[2]) });
      i++;
      continue;
    }
    if (/^-{3,}$/.test(line.trim())) {
      blocks.push({ type: 'horizontalRule' });
      i++;
      continue;
    }
    const listMatch = (l: string) => l.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    const first = listMatch(line);
    if (first) {
      const ordered = /\d/.test(first[2]);
      const items: Node[] = [];
      while (i < lines.length) {
        const m = listMatch(lines[i]);
        if (!m || /\d/.test(m[2]) !== ordered) break;
        items.push({ type: 'listItem', content: [para(m[3])] });
        i++;
      }
      blocks.push({ type: ordered ? 'orderedList' : 'bulletList', ...(ordered ? { attrs: { start: 1 } } : {}), content: items });
      continue;
    }
    if (line.startsWith('> ')) {
      const quote: Node[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) quote.push(para(lines[i++].slice(2)));
      blocks.push({ type: 'blockquote', content: quote });
      continue;
    }
    const text: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|>\s|\s*([-*]|\d+\.)\s)/.test(lines[i])) text.push(lines[i++]);
    const content: Node[] = [];
    text.forEach((t, idx) => {
      if (idx > 0) content.push({ type: 'hardBreak' });
      content.push(...parseInline(t));
    });
    blocks.push({ type: 'paragraph', content });
  }
  return JSON.stringify({ type: 'doc', content: blocks.length ? blocks : [{ type: 'paragraph' }] });
}

/** Flat text for list previews and search. */
export function noteText(content: string | null | undefined): string {
  const doc = parseDoc(content);
  if (!doc) return (content ?? '').replace(/\s+/g, ' ').trim();
  const out: string[] = [];
  const walk = (n: Node) => {
    if (n.text) out.push(n.text);
    n.content?.forEach(walk);
    if (n.type === 'paragraph' || n.type === 'heading' || n.type === 'listItem') out.push(' ');
  };
  walk(doc);
  return out.join('').replace(/\s+/g, ' ').trim();
}
