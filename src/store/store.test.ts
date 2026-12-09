import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from './index';
import { doc, p, wiki } from '@/lib/doc';

const S = () => useStore.getState();

describe('store', () => {
  beforeEach(() => {
    S().clearAll();
    S().startFresh();
  });

  it('starts fresh with workspaces and a welcome note', () => {
    expect(S().workspaces).toHaveLength(4);
    const notes = Object.values(S().notes);
    expect(notes).toHaveLength(1);
    expect(notes[0]!.title).toBe('Welcome to Folia');
    expect(S().settings.onboarded).toBe(true);
  });

  it('creates notes from templates and updates content', () => {
    const n = S().createNote({ templateId: 'tpl-meeting' });
    expect(n.title).toBe('Meeting — ');
    expect(n.plainText).toContain('Agenda');
    expect(S().tags.map((t) => t.name)).toContain('meeting');
    S().updateContent(n.id, doc(p('Hello world')));
    expect(S().notes[n.id]!.plainText).toBe('Hello world');
    expect(S().versions.some((v) => v.noteId === n.id)).toBe(true);
  });

  it('respects locked notes', () => {
    const n = S().createNote({ title: 'Locked' });
    S().toggleLocked(n.id);
    S().updateContent(n.id, doc(p('nope')));
    expect(S().notes[n.id]!.plainText).toBe('');
  });

  it('trashes and restores nested pages', () => {
    const parent = S().createNote({ title: 'Parent' });
    const child = S().createNote({ title: 'Child', parentId: parent.id });
    const ids = S().trashNote(parent.id);
    expect(ids.sort()).toEqual([parent.id, child.id].sort());
    expect(S().notes[child.id]!.deletedAt).toBeTruthy();
    S().restoreNote(parent.id);
    expect(S().notes[child.id]!.deletedAt).toBeNull();
    S().trashNote(parent.id);
    S().emptyTrash();
    expect(S().notes[parent.id]).toBeUndefined();
    expect(S().notes[child.id]).toBeUndefined();
  });

  it('prevents cyclic moves', () => {
    const a = S().createNote({ title: 'A' });
    const b = S().createNote({ title: 'B', parentId: a.id });
    expect(S().moveNote(a.id, a.workspaceId, b.id)).toBe(false);
    expect(S().moveNote(b.id, 'ws-study', null)).toBe(true);
    expect(S().notes[b.id]!.workspaceId).toBe('ws-study');
  });

  it('renames wiki links when a title changes', () => {
    const target = S().createNote({ title: 'Target' });
    const src = S().createNote({ title: 'Source', content: doc(p('see ', wiki('Target', target.id))) });
    S().updateNote(target.id, { title: 'New name' });
    expect(S().notes[src.id]!.plainText).toBe('see New name');
  });

  it('creates one daily note per day', () => {
    const a = S().getOrCreateDaily('2024-05-01');
    const b = S().getOrCreateDaily('2024-05-01');
    expect(a.id).toBe(b.id);
    expect(a.isDaily).toBe(true);
    expect(a.plainText).toContain('Focus');
  });

  it('restores versions', () => {
    const n = S().createNote({ title: 'V', content: doc(p('first')) });
    S().snapshot(n.id, 'manual');
    const v = S().versions.find((x) => x.noteId === n.id)!;
    S().updateContent(n.id, doc(p('second')));
    S().restoreVersion(v.id);
    expect(S().notes[n.id]!.plainText).toBe('first');
  });

  it('manages tags and workspaces', () => {
    const n = S().createNote({ title: 'T', tags: ['old'] });
    S().renameTag('old', 'new');
    expect(S().notes[n.id]!.tags).toEqual(['new']);
    S().deleteTag('new');
    expect(S().notes[n.id]!.tags).toEqual([]);
    const ws = S().createWorkspace('Club', 'rose');
    S().moveNote(n.id, ws.id);
    S().deleteWorkspace(ws.id, 'ws-personal');
    expect(S().notes[n.id]!.workspaceId).toBe('ws-personal');
    expect(S().workspaces.find((w) => w.id === ws.id)).toBeUndefined();
  });

  it('loads demo data with comments, versions and trash', () => {
    S().loadDemo();
    const notes = Object.values(S().notes);
    expect(notes.length).toBeGreaterThan(20);
    expect(notes.filter((n) => n.deletedAt)).toHaveLength(2);
    expect(S().comments.length).toBeGreaterThan(3);
    expect(S().versions.length).toBeGreaterThan(3);
  });

  it('handles comments', () => {
    const n = S().createNote({ title: 'C' });
    const c = S().addComment({ noteId: n.id, authorId: 'me', body: 'hi', anchor: { quote: 'x' } });
    S().addComment({ noteId: n.id, authorId: 'me', body: 'reply', parentId: c.id });
    S().updateComment(c.id, { resolved: true });
    expect(S().comments.find((x) => x.id === c.id)!.resolved).toBe(true);
    S().deleteComment(c.id);
    expect(S().comments).toHaveLength(0);
  });
});
