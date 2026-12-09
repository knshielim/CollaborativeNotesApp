import type { Note } from './types';
import { extractLinkedNoteIds } from './doc';

/** Parse `[[Page name]]` / `[[Page name|alias]]` occurrences in raw text. */
export function parseWikiLinks(text: string): { title: string; alias?: string; index: number }[] {
  const out: { title: string; alias?: string; index: number }[] = [];
  const re = /\[\[([^[\]|\n]+?)(?:\|([^[\]\n]+?))?\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const title = m[1]!.trim();
    if (title) out.push({ title, alias: m[2]?.trim() || undefined, index: m.index });
  }
  return out;
}

export type LinkGraph = {
  /** note id → ids it links to */
  outgoing: Map<string, string[]>;
  /** note id → ids that link to it */
  incoming: Map<string, string[]>;
};

export function buildLinkGraph(notes: Pick<Note, 'id' | 'content' | 'deletedAt'>[]): LinkGraph {
  const alive = new Set(notes.filter((n) => !n.deletedAt).map((n) => n.id));
  const outgoing = new Map<string, string[]>();
  const incoming = new Map<string, string[]>();
  for (const n of notes) {
    if (n.deletedAt) continue;
    const targets = extractLinkedNoteIds(n.content).filter((id) => id !== n.id && alive.has(id));
    outgoing.set(n.id, targets);
    for (const tId of targets) {
      const arr = incoming.get(tId) ?? [];
      if (!arr.includes(n.id)) arr.push(n.id);
      incoming.set(tId, arr);
    }
  }
  return { outgoing, incoming };
}

export function backlinksFor(noteId: string, graph: LinkGraph): string[] {
  return graph.incoming.get(noteId) ?? [];
}

/** Case-insensitive title lookup used to resolve `[[Title]]` text into note ids. */
export function findNoteByTitle<T extends Pick<Note, 'title' | 'deletedAt'>>(notes: T[], title: string): T | undefined {
  const q = title.trim().toLowerCase();
  return notes.find((n) => !n.deletedAt && n.title.trim().toLowerCase() === q);
}
