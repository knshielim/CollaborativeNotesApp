import type { Note } from './types';

export const TRASH_RETENTION_DAYS = 30;

export function isExpired(note: Pick<Note, 'deletedAt'>, now = new Date(), days = TRASH_RETENTION_DAYS) {
  if (!note.deletedAt) return false;
  return now.getTime() - new Date(note.deletedAt).getTime() > days * 86_400_000;
}

export function daysLeft(note: Pick<Note, 'deletedAt'>, now = new Date(), days = TRASH_RETENTION_DAYS) {
  if (!note.deletedAt) return days;
  const left = days - (now.getTime() - new Date(note.deletedAt).getTime()) / 86_400_000;
  return Math.max(0, Math.ceil(left));
}

/** Split notes into those to keep and the ids that should be purged permanently. */
export function partitionExpired<T extends Pick<Note, 'id' | 'deletedAt'>>(notes: T[], now = new Date()) {
  const keep: T[] = [];
  const purged: string[] = [];
  for (const n of notes) (isExpired(n, now) ? purged.push(n.id) : keep.push(n));
  return { keep, purged };
}

/** All descendants of a note (for cascading trash / restore of nested pages). */
export function descendantIds(notes: Pick<Note, 'id' | 'parentId'>[], rootId: string): string[] {
  const children = new Map<string, string[]>();
  for (const n of notes) {
    if (!n.parentId) continue;
    const arr = children.get(n.parentId) ?? [];
    arr.push(n.id);
    children.set(n.parentId, arr);
  }
  const out: string[] = [];
  const stack = [...(children.get(rootId) ?? [])];
  const seen = new Set<string>([rootId]);
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    stack.push(...(children.get(id) ?? []));
  }
  return out;
}

/** Would making `parentId` the parent of `id` create a cycle? */
export function wouldCycle(notes: Pick<Note, 'id' | 'parentId'>[], id: string, parentId: string | null | undefined) {
  if (!parentId) return false;
  if (parentId === id) return true;
  return descendantIds(notes, id).includes(parentId);
}
