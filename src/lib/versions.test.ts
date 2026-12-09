import { describe, expect, it } from 'vitest';
import { pruneVersions, shouldSnapshot } from './versions';
import { migrate, CURRENT_SCHEMA_VERSION } from './storage/migrations';
import type { NoteVersion } from './types';

describe('shouldSnapshot', () => {
  const now = new Date('2024-01-01T12:00:00Z');
  const last = { createdAt: '2024-01-01T11:58:00Z', plainText: 'hello' };
  it('snapshots the first non-empty state', () => {
    expect(shouldSnapshot(undefined, 'hi', now)).toBe(true);
    expect(shouldSnapshot(undefined, '  ', now)).toBe(false);
  });
  it('waits for the interval unless the change is big', () => {
    expect(shouldSnapshot(last, 'hello!', now)).toBe(false);
    expect(shouldSnapshot(last, 'hello' + 'x'.repeat(300), now)).toBe(true);
    expect(shouldSnapshot({ ...last, createdAt: '2024-01-01T11:50:00Z' }, 'hello!', now)).toBe(true);
    expect(shouldSnapshot({ ...last, createdAt: '2024-01-01T11:50:00Z' }, 'hello', now)).toBe(false);
  });
});

describe('pruneVersions', () => {
  it('keeps the newest N per note', () => {
    const v = (id: string, noteId: string, t: number): NoteVersion => ({ id, noteId, title: '', content: {}, plainText: '', createdAt: new Date(t).toISOString(), reason: 'auto' });
    const all = [v('a1', 'a', 1), v('a2', 'a', 2), v('a3', 'a', 3), v('b1', 'b', 1)];
    expect(pruneVersions(all, 'a', 2).map((x) => x.id)).toEqual(['a2', 'a3', 'b1']);
    expect(pruneVersions(all, 'b', 2)).toBe(all);
  });
});

describe('migrations', () => {
  it('upgrades v1 state without losing data', () => {
    const s = migrate({ schemaVersion: 1, notes: { n1: { id: 'n1', title: 'Keep me', pinned: true } }, settings: { theme: 'dark' } }, 1);
    expect(s.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    const n = (s.notes as Record<string, Record<string, unknown>>).n1!;
    expect(n.title).toBe('Keep me');
    expect(n.pinned).toBe(true);
    expect(n.locked).toBe(false);
    const settings = s.settings as Record<string, unknown>;
    expect(settings.theme).toBe('dark');
    expect((settings.ai as { enabled: boolean }).enabled).toBe(false);
  });
});
