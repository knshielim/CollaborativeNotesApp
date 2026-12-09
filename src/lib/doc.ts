/**
 * Pure helpers for working with TipTap/ProseMirror JSON documents without an editor instance.
 * Used by search indexing, backlinks, AI helpers, exports and seed data.
 */
import type { JSONContent } from '@tiptap/core';

const BLOCK_TYPES = new Set([
  'paragraph', 'heading', 'blockquote', 'codeBlock', 'listItem', 'taskItem', 'tableCell', 'tableHeader',
  'callout', 'toggle', 'mathBlock', 'mermaid', 'bookmark', 'imageBlock', 'horizontalRule',
]);

/** Walk every node depth-first. Return false from the visitor to skip children. */
export function walk(node: JSONContent | undefined, visit: (n: JSONContent, parent?: JSONContent) => void | false, parent?: JSONContent) {
  if (!node) return;
  if (visit(node, parent) === false) return;
  node.content?.forEach((c) => walk(c, visit, node));
}

export function inlineText(node: JSONContent): string {
  if (node.type === 'text') return node.text ?? '';
  if (node.type === 'hardBreak') return '\n';
  if (node.type === 'wikiLink') return `${node.attrs?.title ?? ''}`;
  if (node.type === 'mention') return `@${node.attrs?.label ?? node.attrs?.id ?? ''}`;
  if (node.type === 'mathInline') return node.attrs?.latex ?? '';
  if (node.type === 'tagChip') return `${node.attrs?.label ?? ''}`;
  if (node.type === 'dateChip') return `${node.attrs?.date ?? ''}`;
  return (node.content ?? []).map(inlineText).join('');
}

/** Plain text with block boundaries preserved as newlines. */
export function toPlainText(doc: JSONContent | undefined): string {
  if (!doc) return '';
  const out: string[] = [];
  const rec = (n: JSONContent) => {
    if (n.type === 'mathBlock') return void out.push(n.attrs?.latex ?? '');
    if (n.type === 'mermaid') return void out.push(n.attrs?.code ?? '');
    if (n.type === 'bookmark') return void out.push([n.attrs?.title, n.attrs?.url].filter(Boolean).join(' '));
    if (n.type === 'imageBlock') return void (n.attrs?.caption && out.push(n.attrs.caption));
    const hasBlockChildren = n.content?.some((c) => BLOCK_TYPES.has(c.type ?? '') || c.type?.endsWith('List') || c.type === 'table' || c.type === 'tableRow' || c.type === 'columns' || c.type === 'column');
    if (hasBlockChildren || n.type === 'doc') {
      n.content?.forEach(rec);
      return;
    }
    if (BLOCK_TYPES.has(n.type ?? '')) {
      const t = inlineText(n).trim();
      if (t) out.push(t);
      return;
    }
    n.content?.forEach(rec);
  };
  rec(doc);
  return out.join('\n');
}

export interface Heading {
  level: number;
  text: string;
  index: number;
}

export function extractHeadings(doc: JSONContent | undefined): Heading[] {
  const out: Heading[] = [];
  walk(doc, (n) => {
    if (n.type === 'heading') {
      out.push({ level: n.attrs?.level ?? 1, text: inlineText(n).trim(), index: out.length });
      return false;
    }
  });
  return out.filter((h) => h.text);
}

export interface TaskInfo {
  text: string;
  checked: boolean;
}

export function extractTasks(doc: JSONContent | undefined): TaskInfo[] {
  const out: TaskInfo[] = [];
  walk(doc, (n) => {
    if (n.type === 'taskItem') {
      const first = n.content?.find((c) => c.type === 'paragraph');
      out.push({ text: first ? inlineText(first).trim() : '', checked: !!n.attrs?.checked });
    }
  });
  return out;
}

/** Ids of notes referenced via wikiLink nodes. */
export function extractLinkedNoteIds(doc: JSONContent | undefined): string[] {
  const ids = new Set<string>();
  walk(doc, (n) => {
    if (n.type === 'wikiLink' && n.attrs?.noteId) ids.add(n.attrs.noteId as string);
  });
  return [...ids];
}

export function countWords(text: string): number {
  const m = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu);
  return m ? m.length : 0;
}

export function readingTimeMinutes(words: number, wpm = 220) {
  return Math.max(1, Math.round(words / wpm));
}

export function hasImages(doc: JSONContent | undefined) {
  let found = false;
  walk(doc, (n) => {
    if (n.type === 'imageBlock' || n.type === 'image') found = true;
  });
  return found;
}

/* --------------------------------------------------------------- builders */
export const t = (text: string, marks?: JSONContent['marks']): JSONContent => (marks ? { type: 'text', text, marks } : { type: 'text', text });
export const b = (text: string) => t(text, [{ type: 'bold' }]);
export const i = (text: string) => t(text, [{ type: 'italic' }]);
export const code = (text: string) => t(text, [{ type: 'code' }]);
export const hl = (text: string, color = '#fef08a') => t(text, [{ type: 'highlight', attrs: { color } }]);
export const link = (text: string, href: string) => t(text, [{ type: 'link', attrs: { href } }]);

type Inline = string | JSONContent;
const inl = (parts: Inline[]): JSONContent[] => parts.filter((p) => p !== '').map((p) => (typeof p === 'string' ? t(p) : p));

export const p = (...parts: Inline[]): JSONContent => (parts.length ? { type: 'paragraph', content: inl(parts) } : { type: 'paragraph' });
export const h = (level: 1 | 2 | 3, ...parts: Inline[]): JSONContent => ({ type: 'heading', attrs: { level }, content: inl(parts) });
export const li = (...parts: Inline[]): JSONContent => ({ type: 'listItem', content: [p(...parts)] });
export const ul = (...items: (Inline | Inline[])[]): JSONContent => ({
  type: 'bulletList',
  content: items.map((it) => (Array.isArray(it) ? li(...it) : li(it))),
});
export const ol = (...items: (Inline | Inline[])[]): JSONContent => ({
  type: 'orderedList',
  attrs: { start: 1 },
  content: items.map((it) => (Array.isArray(it) ? li(...it) : li(it))),
});
export const task = (text: Inline, checked = false): JSONContent => ({ type: 'taskItem', attrs: { checked }, content: [p(text)] });
export const tasks = (...items: [Inline, boolean?][]): JSONContent => ({ type: 'taskList', content: items.map(([x, c]) => task(x, !!c)) });
export const quote = (...parts: Inline[]): JSONContent => ({ type: 'blockquote', content: [p(...parts)] });
export const hr = (): JSONContent => ({ type: 'horizontalRule' });
export const codeBlock = (text: string, language = 'typescript'): JSONContent => ({ type: 'codeBlock', attrs: { language }, content: text ? [t(text)] : [] });
export const callout = (tone: 'info' | 'warn' | 'success' | 'danger', emoji: string, ...parts: Inline[]): JSONContent => ({
  type: 'callout',
  attrs: { tone, emoji },
  content: [p(...parts)],
});
export const toggle = (summary: string, ...children: JSONContent[]): JSONContent => ({
  type: 'toggle',
  attrs: { summary, open: false },
  content: children.length ? children : [p()],
});
export const tag = (label: string, tone: 'high' | 'medium' | 'low' | 'neutral' = 'neutral'): JSONContent => ({ type: 'tagChip', attrs: { label, tone } });
export const wiki = (title: string, noteId: string | null): JSONContent => ({ type: 'wikiLink', attrs: { title, noteId } });
export const math = (latex: string): JSONContent => ({ type: 'mathBlock', attrs: { latex } });
export const mathInline = (latex: string): JSONContent => ({ type: 'mathInline', attrs: { latex } });
export const mermaid = (src: string): JSONContent => ({ type: 'mermaid', attrs: { code: src } });
export const table = (rows: string[][], header = true): JSONContent => ({
  type: 'table',
  content: rows.map((r, ri) => ({
    type: 'tableRow',
    content: r.map((cell) => ({ type: ri === 0 && header ? 'tableHeader' : 'tableCell', content: [p(cell)] })),
  })),
});
export const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content: content.length ? content : [p()] });

export const emptyDoc = (): JSONContent => ({ type: 'doc', content: [{ type: 'paragraph' }] });

/** Replace every wikiLink pointing at `fromId` with `toId` (used when copying templates / shares). */
export function mapNodes(node: JSONContent, fn: (n: JSONContent) => JSONContent): JSONContent {
  const next = fn({ ...node });
  if (next.content) next.content = next.content.map((c) => mapNodes(c, fn));
  return next;
}

/** Rename references when a note's title changes so wiki links display fresh titles. */
export function renameWikiLinks(docNode: JSONContent, noteId: string, title: string): { doc: JSONContent; changed: boolean } {
  let changed = false;
  const d = mapNodes(docNode, (n) => {
    if (n.type === 'wikiLink' && n.attrs?.noteId === noteId && n.attrs?.title !== title) {
      changed = true;
      return { ...n, attrs: { ...n.attrs, title } };
    }
    return n;
  });
  return { doc: d, changed };
}
