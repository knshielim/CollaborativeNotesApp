import MiniSearch from 'minisearch';
import type { Note, Workspace } from './types';

export interface ParsedQuery {
  text: string;
  tags: string[];
  workspace?: string;
  is: string[];
  status?: string;
}

/** Parse filter tokens: `tag:react in:study is:favorite status:done`. */
export function parseQuery(q: string): ParsedQuery {
  const out: ParsedQuery = { text: '', tags: [], is: [] };
  const rest: string[] = [];
  for (const tok of q.match(/(?:[^\s"]+|"[^"]*")+/g) ?? []) {
    const m = tok.match(/^(tag|in|is|status|#):?(.+)$/i);
    if (tok.startsWith('#') && tok.length > 1) {
      out.tags.push(tok.slice(1).toLowerCase());
    } else if (m && tok.includes(':')) {
      const key = m[1]!.toLowerCase();
      const val = m[2]!.replace(/^"|"$/g, '').toLowerCase();
      if (key === 'tag') out.tags.push(val);
      else if (key === 'in') out.workspace = val;
      else if (key === 'is') out.is.push(val);
      else if (key === 'status') out.status = val;
    } else rest.push(tok.replace(/^"|"$/g, ''));
  }
  out.text = rest.join(' ').trim();
  return out;
}

export type SearchDoc = { id: string; title: string; plainText: string; tags: string };

export function createIndex() {
  return new MiniSearch<SearchDoc>({
    fields: ['title', 'plainText', 'tags'],
    storeFields: ['title'],
    searchOptions: { boost: { title: 3, tags: 2 }, prefix: true, fuzzy: 0.15, combineWith: 'AND' },
  });
}

export type SearchIndex = ReturnType<typeof createIndex>;

export const toSearchDoc = (n: Note): SearchDoc => ({ id: n.id, title: n.title, plainText: n.plainText, tags: n.tags.join(' ') });

/** Keep the index in sync incrementally: only (re)index notes whose updatedAt changed. */
export class IncrementalIndex {
  index = createIndex();
  private seen = new Map<string, string>();

  sync(notes: Note[]) {
    const live = new Set<string>();
    for (const n of notes) {
      if (n.deletedAt || n.isTemplate) continue;
      live.add(n.id);
      const stamp = `${n.updatedAt}|${n.title}|${n.tags.join(',')}`;
      if (this.seen.get(n.id) === stamp) continue;
      if (this.seen.has(n.id)) this.index.discard(n.id);
      this.index.add(toSearchDoc(n));
      this.seen.set(n.id, stamp);
    }
    for (const id of [...this.seen.keys()]) {
      if (!live.has(id)) {
        this.index.discard(id);
        this.seen.delete(id);
      }
    }
  }
}

export interface SearchHit {
  note: Note;
  score: number;
  terms: string[];
}

export function searchNotes(idx: IncrementalIndex, notes: Note[], workspaces: Workspace[], q: string, limit = 50): SearchHit[] {
  const pq = parseQuery(q);
  const byId = new Map(notes.map((n) => [n.id, n]));
  let hits: SearchHit[];
  if (pq.text) {
    hits = idx.index
      .search(pq.text)
      .map((r) => ({ note: byId.get(r.id as string)!, score: r.score, terms: r.terms }))
      .filter((h) => h.note);
    if (!hits.length) {
      // fall back to OR semantics so partial matches still surface
      hits = idx.index
        .search(pq.text, { combineWith: 'OR' })
        .map((r) => ({ note: byId.get(r.id as string)!, score: r.score * 0.5, terms: r.terms }))
        .filter((h) => h.note);
    }
  } else {
    hits = notes
      .filter((n) => !n.deletedAt && !n.isTemplate)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((note) => ({ note, score: 0, terms: [] }));
  }
  const ws = pq.workspace
    ? workspaces.find((w) => w.name.toLowerCase() === pq.workspace || w.name.toLowerCase().startsWith(pq.workspace!) || w.id === pq.workspace)
    : undefined;
  return hits
    .filter(({ note }) => {
      if (pq.tags.length && !pq.tags.every((t) => note.tags.some((nt) => nt.toLowerCase() === t))) return false;
      if (pq.workspace && note.workspaceId !== ws?.id) return false;
      if (pq.status && note.status !== pq.status) return false;
      for (const flag of pq.is) {
        if (flag === 'favorite' || flag === 'fav' || flag === 'starred') { if (!note.favorite) return false; }
        else if (flag === 'pinned') { if (!note.pinned) return false; }
        else if (flag === 'locked') { if (!note.locked) return false; }
        else if (flag === 'daily') { if (!note.isDaily) return false; }
        else if (flag === 'shared') { if (!note.sharedFrom) return false; }
      }
      return true;
    })
    .slice(0, limit);
}

export interface SnippetPart {
  text: string;
  match: boolean;
}

/** Build a short snippet around the first match and split it into highlighted parts. */
export function makeSnippet(text: string, terms: string[], radius = 60): SnippetPart[] {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (!flat) return [];
  const clean = terms.filter((t) => t.length > 1).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!clean.length) return [{ text: flat.slice(0, radius * 2) + (flat.length > radius * 2 ? '…' : ''), match: false }];
  const re = new RegExp(`(${clean.join('|')})`, 'gi');
  const first = flat.search(re);
  const start = Math.max(0, (first < 0 ? 0 : first) - radius);
  const end = Math.min(flat.length, start + radius * 2 + 20);
  const window = (start > 0 ? '…' : '') + flat.slice(start, end) + (end < flat.length ? '…' : '');
  return window
    .split(re)
    .filter(Boolean)
    .map((part) => ({ text: part, match: new RegExp(`^(${clean.join('|')})$`, 'i').test(part) }));
}
