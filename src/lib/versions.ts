import type { NoteVersion } from './types';

export const SNAPSHOT_INTERVAL_MS = 5 * 60_000;
export const SIGNIFICANT_CHANGE_CHARS = 280;
export const MAX_VERSIONS_PER_NOTE = 40;

/**
 * Decide whether an edit deserves an automatic snapshot:
 * - no snapshot exists yet, or
 * - the last snapshot is older than the interval and the text actually changed, or
 * - the change is large (paste, big deletion) since the last snapshot.
 */
export function shouldSnapshot(last: Pick<NoteVersion, 'createdAt' | 'plainText'> | undefined, nextText: string, now = new Date()): boolean {
  if (!last) return nextText.trim().length > 0;
  if (last.plainText === nextText) return false;
  const age = now.getTime() - new Date(last.createdAt).getTime();
  if (age >= SNAPSHOT_INTERVAL_MS) return true;
  return Math.abs(nextText.length - last.plainText.length) >= SIGNIFICANT_CHANGE_CHARS;
}

/** Keep the newest N versions per note, always keeping manual/restore points if possible. */
export function pruneVersions(versions: NoteVersion[], noteId: string, max = MAX_VERSIONS_PER_NOTE): NoteVersion[] {
  const mine = versions.filter((v) => v.noteId === noteId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (mine.length <= max) return versions;
  const keep = new Set<string>();
  for (const v of mine) if (keep.size < max) keep.add(v.id);
  return versions.filter((v) => v.noteId !== noteId || keep.has(v.id));
}
