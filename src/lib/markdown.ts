/**
 * Dependency-free Markdown <-> TipTap JSON conversion.
 * Export covers every Folia block type; import covers CommonMark essentials + GFM tables/tasks,
 * front-matter, [[wiki links]], ==highlights== and $math$.
 */
import type { JSONContent } from '@tiptap/core';

type Mark = NonNullable<JSONContent['marks']>[number];

/* =========================================================== export */
function escapeMd(s: string) {
  return s.replace(/([\\`*_[\]])/g, '\\$1');
}

function inlineToMd(nodes: JSONContent[] | undefined): string {
  if (!nodes) return '';
  return nodes
    .map((n) => {
      if (n.type === 'hardBreak') return '  \n';
      if (n.type === 'wikiLink') return `[[${n.attrs?.title ?? ''}]]`;
      if (n.type === 'mention') return `@${n.attrs?.label ?? ''}`;
      if (n.type === 'mathInline') return `$${n.attrs?.latex ?? ''}$`;
      if (n.type === 'tagChip') return `\`${n.attrs?.label ?? ''}\``;
      if (n.type === 'dateChip') return `📅 ${n.attrs?.date ?? ''}`;
      if (n.type !== 'text') return inlineToMd(n.content);
      let s = n.text ?? '';
      const marks = n.marks ?? [];
      const isCode = marks.some((m) => m.type === 'code');
      if (!isCode) s = escapeMd(s);
      for (const m of marks) {
        if (m.type === 'code') s = '`' + s + '`';
        else if (m.type === 'bold') s = `**${s}**`;
        else if (m.type === 'italic') s = `*${s}*`;
        else if (m.type === 'strike') s = `~~${s}~~`;
        else if (m.type === 'highlight') s = `==${s}==`;
        else if (m.type === 'underline') s = `<u>${s}</u>`;
      }
      const link = marks.find((m) => m.type === 'link');
      if (link) s = `[${s}](${link.attrs?.href ?? ''})`;
      return s;
    })
    .join('');
}

function blockToMd(n: JSONContent, indent = '', ctx: { ordered?: number } = {}): string {
  const children = (nodes: JSONContent[] | undefined, ind = indent) => (nodes ?? []).map((c) => blockToMd(c, ind)).filter((x) => x !== '');
  switch (n.type) {
    case 'doc':
      return children(n.content).join('\n\n');
    case 'paragraph':
      return indent + inlineToMd(n.content);
    case 'heading':
      return `${'#'.repeat(n.attrs?.level ?? 1)} ${inlineToMd(n.content)}`;
    case 'blockquote':
      return children(n.content)
        .join('\n\n')
        .split('\n')
        .map((l) => `> ${l}`)
        .join('\n');
    case 'bulletList':
      return (n.content ?? []).map((li) => listItemToMd(li, indent, '- ')).join('\n');
    case 'orderedList': {
      const start = n.attrs?.start ?? 1;
      return (n.content ?? []).map((li, k) => listItemToMd(li, indent, `${start + k}. `)).join('\n');
    }
    case 'taskList':
      return (n.content ?? []).map((li) => listItemToMd(li, indent, `- [${li.attrs?.checked ? 'x' : ' '}] `)).join('\n');
    case 'codeBlock':
      return '```' + (n.attrs?.language ?? '') + '\n' + (n.content ?? []).map((c) => c.text ?? '').join('') + '\n```';
    case 'horizontalRule':
      return '---';
    case 'callout': {
      const tone = ({ info: 'NOTE', warn: 'WARNING', success: 'TIP', danger: 'CAUTION' } as Record<string, string>)[n.attrs?.tone ?? 'info'] ?? 'NOTE';
      const body = children(n.content).join('\n\n');
      return [`> [!${tone}] ${n.attrs?.emoji ?? ''}`.trimEnd(), ...body.split('\n').map((l) => `> ${l}`)].join('\n');
    }
    case 'toggle':
      return `<details>\n<summary>${n.attrs?.summary ?? ''}</summary>\n\n${children(n.content).join('\n\n')}\n\n</details>`;
    case 'mathBlock':
      return `$$\n${n.attrs?.latex ?? ''}\n$$`;
    case 'mermaid':
      return '```mermaid\n' + (n.attrs?.code ?? '') + '\n```';
    case 'bookmark':
      return `[${n.attrs?.title || n.attrs?.url}](${n.attrs?.url ?? ''})`;
    case 'imageBlock':
    case 'image': {
      const src = n.attrs?.assetId ? `assets/${n.attrs.assetId}` : (n.attrs?.src ?? '');
      return `![${n.attrs?.caption ?? n.attrs?.alt ?? ''}](${src})`;
    }
    case 'sketch':
      return n.attrs?.svg ? `![Sketch](data:image/svg+xml;utf8,${encodeURIComponent(n.attrs.svg)})` : '';
    case 'columns':
      return children(n.content).join('\n\n');
    case 'column':
      return children(n.content).join('\n\n');
    case 'table': {
      const rows = (n.content ?? []).map((r) => (r.content ?? []).map((c) => (c.content ?? []).map((x) => inlineToMd(x.content)).join(' ').replace(/\|/g, '\\|')));
      if (!rows.length) return '';
      const width = Math.max(...rows.map((r) => r.length));
      const fmt = (r: string[]) => `| ${Array.from({ length: width }, (_, k) => r[k] ?? '').join(' | ')} |`;
      return [fmt(rows[0]!), `| ${Array.from({ length: width }, () => '---').join(' | ')} |`, ...rows.slice(1).map(fmt)].join('\n');
    }
    default:
      return n.content ? children(n.content).join('\n\n') : inlineToMd([n]);
  }
  void ctx;
}

function listItemToMd(li: JSONContent, indent: string, bullet: string): string {
  const [first, ...rest] = li.content ?? [];
  const head = indent + bullet + (first ? (first.type === 'paragraph' ? inlineToMd(first.content) : blockToMd(first, '')) : '');
  const nested = rest.map((c) => blockToMd(c, indent + '  '));
  return [head, ...nested].join('\n');
}

export function docToMarkdown(doc: JSONContent, meta?: { title?: string; tags?: string[]; icon?: string; frontMatter?: boolean; extra?: Record<string, string> }): string {
  const body = blockToMd(doc);
  const lines: string[] = [];
  if (meta?.frontMatter) {
    lines.push('---');
    if (meta.title) lines.push(`title: ${JSON.stringify(meta.title)}`);
    if (meta.icon) lines.push(`icon: ${meta.icon}`);
    if (meta.tags?.length) lines.push(`tags: [${meta.tags.map((t) => JSON.stringify(t)).join(', ')}]`);
    for (const [k, v] of Object.entries(meta.extra ?? {})) lines.push(`${k}: ${JSON.stringify(v)}`);
    lines.push('---', '');
  }
  if (meta?.title) lines.push(`# ${meta.icon ? meta.icon + ' ' : ''}${meta.title}`, '');
  lines.push(body);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/* =========================================================== import */
export interface ParsedMarkdown {
  title?: string;
  tags: string[];
  icon?: string;
  doc: JSONContent;
  frontMatter: Record<string, string | string[]>;
}

export function parseFrontMatter(src: string): { data: Record<string, string | string[]>; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: src };
  const data: Record<string, string | string[]> = {};
  let currentList: string | null = null;
  for (const line of m[1]!.split(/\r?\n/)) {
    const item = line.match(/^\s*-\s+(.*)$/);
    if (item && currentList) {
      (data[currentList] as string[]).push(unquote(item[1]!));
      continue;
    }
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1]!.toLowerCase();
    const val = kv[2]!.trim();
    if (!val) {
      data[key] = [];
      currentList = key;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      data[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => unquote(s.trim()))
        .filter(Boolean);
      currentList = null;
    } else {
      data[key] = unquote(val);
      currentList = null;
    }
  }
  return { data, body: src.slice(m[0].length) };
}

const unquote = (s: string) => s.replace(/^["']|["']$/g, '');

export function parseInline(src: string): JSONContent[] {
  const out: JSONContent[] = [];
  const push = (text: string, marks: Mark[] = []) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last?.type === 'text' && JSON.stringify(last.marks ?? []) === JSON.stringify(marks)) last.text += text;
    else out.push(marks.length ? { type: 'text', text, marks } : { type: 'text', text });
  };
  const rules: { re: RegExp; fn: (m: RegExpExecArray, marks: Mark[]) => void }[] = [
    { re: /^\\([\\`*_[\]{}()#+\-.!|=~$])/, fn: (m, mk) => push(m[1]!, mk) },
    { re: /^`([^`]+)`/, fn: (m, mk) => push(m[1]!, [...mk, { type: 'code' }]) },
    { re: /^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/, fn: (m) => out.push({ type: 'wikiLink', attrs: { title: m[1]!.trim(), noteId: null } }) },
    { re: /^\$([^$\n]+)\$/, fn: (m) => out.push({ type: 'mathInline', attrs: { latex: m[1]! } }) },
    { re: /^!\[([^\]]*)\]\(([^)\s]+)\)/, fn: (m, mk) => push(m[1] || 'image', [...mk, { type: 'link', attrs: { href: m[2]! } }]) },
    { re: /^\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/, fn: (m, mk) => inner(m[1]!, [...mk, { type: 'link', attrs: { href: m[2]! } }]) },
    { re: /^(\*\*|__)(?=\S)([\s\S]+?)(?<=\S)\1/, fn: (m, mk) => inner(m[2]!, [...mk, { type: 'bold' }]) },
    { re: /^~~(?=\S)([\s\S]+?)(?<=\S)~~/, fn: (m, mk) => inner(m[1]!, [...mk, { type: 'strike' }]) },
    { re: /^==(?=\S)([\s\S]+?)(?<=\S)==/, fn: (m, mk) => inner(m[1]!, [...mk, { type: 'highlight' }]) },
    { re: /^<u>([\s\S]+?)<\/u>/, fn: (m, mk) => inner(m[1]!, [...mk, { type: 'underline' }]) },
    { re: /^(\*|_)(?=\S)([\s\S]+?)(?<=\S)\1(?![\w*])/, fn: (m, mk) => inner(m[2]!, [...mk, { type: 'italic' }]) },
    { re: /^(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/, fn: (m, mk) => push(m[1]!, [...mk, { type: 'link', attrs: { href: m[1]! } }]) },
  ];
  function inner(text: string, marks: Mark[]) {
    let rest = text;
    let plain = '';
    outer: while (rest.length) {
      for (const r of rules) {
        const m = r.re.exec(rest);
        if (m) {
          push(plain, marks);
          plain = '';
          r.fn(m, marks);
          rest = rest.slice(m[0].length);
          continue outer;
        }
      }
      plain += rest[0];
      rest = rest.slice(1);
    }
    push(plain, marks);
  }
  inner(src, []);
  return out;
}

const para = (text: string): JSONContent => {
  const content = parseInline(text);
  return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
};

export function markdownToDoc(src: string): JSONContent {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const blocks: JSONContent[] = [];
  let i = 0;

  const listRe = /^(\s*)([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?(.*)$/;

  function parseList(baseIndent: number): JSONContent {
    const first = lines[i]!.match(listRe)!;
    const ordered = /\d/.test(first[2]!);
    const isTask = !!first[3];
    const items: JSONContent[] = [];
    while (i < lines.length) {
      const m = lines[i]!.match(listRe);
      if (!m) {
        if (lines[i]!.trim() === '' && lines[i + 1]?.match(listRe) && lines[i + 1]!.match(listRe)![1]!.length >= baseIndent) {
          i++;
          continue;
        }
        if (lines[i]!.trim() && /^\s{2,}/.test(lines[i]!) && items.length) {
          const lastItem = items[items.length - 1]!;
          lastItem.content!.push(para(lines[i]!.trim()));
          i++;
          continue;
        }
        break;
      }
      const ind = m[1]!.length;
      if (ind < baseIndent) break;
      if (ind > baseIndent && items.length) {
        items[items.length - 1]!.content!.push(parseList(ind));
        continue;
      }
      if (/\d/.test(m[2]!) !== ordered || !!m[3] !== isTask) break;
      const content: JSONContent[] = [para(m[4]!)];
      items.push(isTask ? { type: 'taskItem', attrs: { checked: /x/i.test(m[3]!) }, content } : { type: 'listItem', content });
      i++;
    }
    if (isTask) return { type: 'taskList', content: items };
    return ordered ? { type: 'orderedList', attrs: { start: parseInt(first[2]!, 10) || 1 }, content: items } : { type: 'bulletList', content: items };
  }

  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^\s*(```|~~~)\s*([\w+-]*)/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith(fence[1]!)) body.push(lines[i++]!);
      i++;
      const lang = fence[2] || '';
      if (lang === 'mermaid') blocks.push({ type: 'mermaid', attrs: { code: body.join('\n') } });
      else blocks.push({ type: 'codeBlock', attrs: { language: lang || null }, content: body.length ? [{ type: 'text', text: body.join('\n') }] : [] });
      continue;
    }
    if (line.trim() === '$$') {
      const body: string[] = [];
      i++;
      while (i < lines.length && lines[i]!.trim() !== '$$') body.push(lines[i++]!);
      i++;
      blocks.push({ type: 'mathBlock', attrs: { latex: body.join('\n') } });
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*?)\s*#*$/);
    if (heading) {
      blocks.push({ type: 'heading', attrs: { level: Math.min(3, heading[1]!.length) }, content: parseInline(heading[2]!) });
      i++;
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      blocks.push({ type: 'horizontalRule' });
      i++;
      continue;
    }
    if (line.startsWith('>')) {
      const body: string[] = [];
      while (i < lines.length && lines[i]!.startsWith('>')) body.push(lines[i++]!.replace(/^>\s?/, ''));
      const callout = body[0]?.match(/^\[!(NOTE|TIP|WARNING|CAUTION|IMPORTANT|INFO)\]\s*(.*)$/i);
      if (callout) {
        const tone = ({ note: 'info', info: 'info', tip: 'success', warning: 'warn', caution: 'danger', important: 'warn' } as Record<string, string>)[callout[1]!.toLowerCase()];
        const inner = markdownToDoc(body.slice(1).join('\n')).content ?? [];
        blocks.push({ type: 'callout', attrs: { tone, emoji: callout[2]?.trim() || { info: '💡', success: '✅', warn: '⚠️', danger: '🛑' }[tone!] }, content: inner.length ? inner : [{ type: 'paragraph' }] });
      } else {
        blocks.push({ type: 'blockquote', content: markdownToDoc(body.join('\n')).content });
      }
      continue;
    }
    if (listRe.test(line)) {
      blocks.push(parseList(line.match(listRe)![1]!.length));
      continue;
    }
    if (line.includes('|') && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? '')) {
      const split = (l: string) =>
        l
          .trim()
          .replace(/^\||\|$/g, '')
          .split(/(?<!\\)\|/)
          .map((c) => c.trim().replace(/\\\|/g, '|'));
      const header = split(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.includes('|') && lines[i]!.trim()) rows.push(split(lines[i++]!));
      blocks.push({
        type: 'table',
        content: [header, ...rows].map((r, ri) => ({
          type: 'tableRow',
          content: header.map((_, ci) => ({ type: ri === 0 ? 'tableHeader' : 'tableCell', content: [para(r[ci] ?? '')] })),
        })),
      });
      continue;
    }
    const img = line.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (img) {
      blocks.push({ type: 'imageBlock', attrs: { src: img[2], caption: img[1] || '', width: 100 } });
      i++;
      continue;
    }
    const body: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !/^(#{1,6}\s|>|```|~~~|\$\$)/.test(lines[i]!) &&
      !listRe.test(lines[i]!) &&
      !/^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i]!)
    ) {
      body.push(lines[i++]!);
    }
    const content: JSONContent[] = [];
    body.forEach((l, k) => {
      const hard = /( {2,}|\\)$/.test(l);
      content.push(...parseInline(l.replace(/( {2,}|\\)$/, '')));
      if (k < body.length - 1) content.push(hard ? { type: 'hardBreak' } : { type: 'text', text: ' ' });
    });
    // merge adjacent text nodes with equal marks
    const merged: JSONContent[] = [];
    for (const c of content) {
      const last = merged[merged.length - 1];
      if (last?.type === 'text' && c.type === 'text' && JSON.stringify(last.marks ?? []) === JSON.stringify(c.marks ?? [])) last.text += c.text ?? '';
      else merged.push({ ...c });
    }
    blocks.push(merged.length ? { type: 'paragraph', content: merged } : { type: 'paragraph' });
  }
  return { type: 'doc', content: blocks.length ? blocks : [{ type: 'paragraph' }] };
}

export function parseMarkdownFile(src: string, filename?: string): ParsedMarkdown {
  const { data, body } = parseFrontMatter(src);
  let doc = markdownToDoc(body);
  let title = typeof data.title === 'string' ? data.title : undefined;
  const first = doc.content?.[0];
  if (first?.type === 'heading' && first.attrs?.level === 1) {
    const h1 = (first.content ?? []).map((c) => c.text ?? '').join('');
    if (!title || title === h1) {
      title = h1;
      doc = { ...doc, content: doc.content!.slice(1).length ? doc.content!.slice(1) : [{ type: 'paragraph' }] };
    }
  }
  if (!title && filename) title = filename.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ');
  let icon = typeof data.icon === 'string' ? data.icon : undefined;
  const emoji = title?.match(/^(\p{Extended_Pictographic}️?)\s+(.*)$/u);
  if (emoji && !icon) {
    icon = emoji[1];
    title = emoji[2];
  }
  const rawTags = data.tags ?? data.keywords ?? [];
  const tags = (Array.isArray(rawTags) ? rawTags : rawTags.split(/[,\s]+/)).map((t) => t.replace(/^#/, '').toLowerCase()).filter(Boolean);
  return { title: title?.trim() || 'Untitled', tags, icon, doc, frontMatter: data };
}

export function textToDoc(text: string): JSONContent {
  const paras = text.replace(/\r\n?/g, '\n').split(/\n{2,}/);
  return {
    type: 'doc',
    content: paras.map((p) => {
      const lines = p.split('\n');
      const content: JSONContent[] = [];
      lines.forEach((l, k) => {
        if (l) content.push({ type: 'text', text: l });
        if (k < lines.length - 1) content.push({ type: 'hardBreak' });
      });
      return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
    }),
  };
}
