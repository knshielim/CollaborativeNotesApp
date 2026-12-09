import { describe, expect, it } from 'vitest';
import { IncrementalIndex, makeSnippet, parseQuery, searchNotes } from './search';
import type { Note, Workspace } from './types';

const base = (o: Partial<Note>): Note => ({
  id: 'x', workspaceId: 'w1', title: '', content: { type: 'doc' }, plainText: '', tags: [], favorite: false, pinned: false, locked: false, isTemplate: false,
  createdAt: '2024-01-01', updatedAt: '2024-01-01', ...o,
});

const ws: Workspace[] = [
  { id: 'w1', name: 'Study', icon: 'S', color: 'indigo', order: 0, createdAt: '' },
  { id: 'w2', name: 'Projects', icon: 'P', color: 'teal', order: 1, createdAt: '' },
];

describe('parseQuery', () => {
  it('extracts filters', () => {
    expect(parseQuery('react hooks tag:frontend in:study is:favorite status:done #ui')).toEqual({
      text: 'react hooks', tags: ['frontend', 'ui'], workspace: 'study', is: ['favorite'], status: 'done',
    });
  });
});

describe('searchNotes', () => {
  const notes = [
    base({ id: 'a', title: 'React hooks cheatsheet', plainText: 'useEffect runs after render', tags: ['frontend'], favorite: true }),
    base({ id: 'b', title: 'Garden plan', plainText: 'Plant tomatoes in spring', workspaceId: 'w2', updatedAt: '2024-02-01' }),
    base({ id: 'c', title: 'Deleted', plainText: 'react', deletedAt: '2024-01-02' }),
  ];
  const idx = new IncrementalIndex();
  idx.sync(notes);

  it('finds by title and content, skipping trash', () => {
    expect(searchNotes(idx, notes, ws, 'react').map((h) => h.note.id)).toEqual(['a']);
    expect(searchNotes(idx, notes, ws, 'tomato').map((h) => h.note.id)).toEqual(['b']);
  });

  it('applies filters', () => {
    expect(searchNotes(idx, notes, ws, 'is:favorite').map((h) => h.note.id)).toEqual(['a']);
    expect(searchNotes(idx, notes, ws, 'in:projects').map((h) => h.note.id)).toEqual(['b']);
    expect(searchNotes(idx, notes, ws, 'tag:frontend react').map((h) => h.note.id)).toEqual(['a']);
    expect(searchNotes(idx, notes, ws, 'tag:nope')).toEqual([]);
  });

  it('updates incrementally', () => {
    const updated = notes.map((n) => (n.id === 'b' ? { ...n, plainText: 'Plant basil', updatedAt: '2024-03-01' } : n));
    idx.sync(updated);
    expect(searchNotes(idx, updated, ws, 'tomatoes')).toEqual([]);
    expect(searchNotes(idx, updated, ws, 'basil').map((h) => h.note.id)).toEqual(['b']);
    idx.sync(updated.filter((n) => n.id !== 'b'));
    expect(searchNotes(idx, updated, ws, 'basil')).toEqual([]);
  });
});

describe('makeSnippet', () => {
  it('highlights matches', () => {
    const parts = makeSnippet('The useEffect hook runs after every render.', ['render']);
    expect(parts.find((p) => p.match)?.text.toLowerCase()).toBe('render');
  });
  it('handles empty text', () => {
    expect(makeSnippet('', ['x'])).toEqual([]);
    expect(makeSnippet('abc', [])).toEqual([{ text: 'abc', match: false }]);
  });
});
