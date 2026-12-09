import type { JSONContent } from '@tiptap/core';

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function inline(nodes: JSONContent[] | undefined): string {
  return (nodes ?? [])
    .map((n) => {
      if (n.type === 'hardBreak') return '<br>';
      if (n.type === 'wikiLink') return `<span class="wiki">${escapeHtml(n.attrs?.title ?? '')}</span>`;
      if (n.type === 'mention') return `<span class="mention">@${escapeHtml(n.attrs?.label ?? '')}</span>`;
      if (n.type === 'mathInline') return `<code class="math">${escapeHtml(n.attrs?.latex ?? '')}</code>`;
      if (n.type === 'tagChip') return `<span class="tag tag-${escapeHtml(n.attrs?.tone ?? 'neutral')}">${escapeHtml(n.attrs?.label ?? '')}</span>`;
      if (n.type === 'dateChip') return `<span class="tag">📅 ${escapeHtml(n.attrs?.date ?? '')}</span>`;
      if (n.type !== 'text') return inline(n.content);
      let s = escapeHtml(n.text ?? '');
      for (const m of n.marks ?? []) {
        if (m.type === 'bold') s = `<strong>${s}</strong>`;
        else if (m.type === 'italic') s = `<em>${s}</em>`;
        else if (m.type === 'underline') s = `<u>${s}</u>`;
        else if (m.type === 'strike') s = `<s>${s}</s>`;
        else if (m.type === 'code') s = `<code>${s}</code>`;
        else if (m.type === 'highlight') s = `<mark>${s}</mark>`;
        else if (m.type === 'link') s = `<a href="${escapeHtml(m.attrs?.href ?? '#')}">${s}</a>`;
      }
      return s;
    })
    .join('');
}

export function docToHtml(n: JSONContent, resolveAsset?: (id: string) => string | undefined): string {
  const kids = () => (n.content ?? []).map((c) => docToHtml(c, resolveAsset)).join('\n');
  switch (n.type) {
    case 'doc': return kids();
    case 'paragraph': return `<p>${inline(n.content)}</p>`;
    case 'heading': return `<h${n.attrs?.level ?? 1}>${inline(n.content)}</h${n.attrs?.level ?? 1}>`;
    case 'bulletList': return `<ul>${kids()}</ul>`;
    case 'orderedList': return `<ol>${kids()}</ol>`;
    case 'listItem': return `<li>${kids()}</li>`;
    case 'taskList': return `<ul class="tasks">${kids()}</ul>`;
    case 'taskItem': return `<li><input type="checkbox" disabled ${n.attrs?.checked ? 'checked' : ''}> ${kids()}</li>`;
    case 'blockquote': return `<blockquote>${kids()}</blockquote>`;
    case 'codeBlock': return `<pre><code>${escapeHtml((n.content ?? []).map((c) => c.text ?? '').join(''))}</code></pre>`;
    case 'horizontalRule': return '<hr>';
    case 'callout': return `<aside class="callout callout-${escapeHtml(n.attrs?.tone ?? 'info')}"><span>${escapeHtml(n.attrs?.emoji ?? '')}</span><div>${kids()}</div></aside>`;
    case 'toggle': return `<details><summary>${escapeHtml(n.attrs?.summary ?? '')}</summary>${kids()}</details>`;
    case 'mathBlock': return `<pre class="math">${escapeHtml(n.attrs?.latex ?? '')}</pre>`;
    case 'mermaid': return `<pre class="mermaid">${escapeHtml(n.attrs?.code ?? '')}</pre>`;
    case 'bookmark': return `<p><a href="${escapeHtml(n.attrs?.url ?? '')}">${escapeHtml(n.attrs?.title || n.attrs?.url || '')}</a></p>`;
    case 'imageBlock':
    case 'image': {
      const src = (n.attrs?.assetId && resolveAsset?.(n.attrs.assetId)) || n.attrs?.src || '';
      return `<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(n.attrs?.caption ?? n.attrs?.alt ?? '')}">${n.attrs?.caption ? `<figcaption>${escapeHtml(n.attrs.caption)}</figcaption>` : ''}</figure>`;
    }
    case 'sketch': return n.attrs?.svg ? `<figure>${n.attrs.svg}</figure>` : '';
    case 'columns': return `<div class="columns">${kids()}</div>`;
    case 'column': return `<div>${kids()}</div>`;
    case 'table': return `<table>${kids()}</table>`;
    case 'tableRow': return `<tr>${kids()}</tr>`;
    case 'tableHeader': return `<th>${kids()}</th>`;
    case 'tableCell': return `<td>${kids()}</td>`;
    default: return n.content ? kids() : inline([n]);
  }
}

export function standaloneHtml(title: string, bodyHtml: string, icon = '') {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
body{font:16px/1.7 system-ui,-apple-system,Segoe UI,Inter,sans-serif;color:#111424;max-width:760px;margin:48px auto;padding:0 20px}
h1{font-family:Georgia,serif;font-size:2.2rem;line-height:1.2}h2,h3{margin-top:1.6em}
pre{background:#f3f4f9;padding:14px;border-radius:10px;overflow:auto}code{background:#f3f4f9;padding:1px 5px;border-radius:5px}
pre code{background:none;padding:0}blockquote{border-left:3px solid #4f46e5;margin:0;padding-left:16px;color:#545b74}
.callout{display:flex;gap:10px;background:#eef0ff;padding:12px 16px;border-radius:12px;margin:12px 0}.callout-warn{background:#fef3e0}.callout-success{background:#e2f6ea}.callout-danger{background:#fee6e6}
.callout>div>p{margin:0}.tag{display:inline-block;font-size:12px;padding:1px 8px;border-radius:99px;background:#eef0ff}
.tag-high{background:#e2f6ea;color:#15803d}.tag-medium{background:#fef3e0;color:#b45309}.tag-low{background:#e4eeff;color:#1d5fd6}
.wiki{color:#4f46e5;background:#eef0ff;border-radius:5px;padding:0 4px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #e6e8f0;padding:6px 10px;text-align:left}
ul.tasks{list-style:none;padding-left:4px}img{max-width:100%;border-radius:10px}figcaption{font-size:13px;color:#707790;text-align:center}
.columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:24px}mark{background:#fef08a}
</style></head><body><h1>${icon ? escapeHtml(icon) + ' ' : ''}${escapeHtml(title)}</h1>
${bodyHtml}
<footer style="margin-top:48px;font-size:12px;color:#707790">Exported from Folia</footer></body></html>`;
}
