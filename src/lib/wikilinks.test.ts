import { describe, expect, it } from 'vitest';
import { backlinksFor, buildLinkGraph, findNoteByTitle, parseWikiLinks } from './wikilinks';
import { doc, p, wiki } from './doc';

describe('wiki links', () => {
  it('parses [[links]] with aliases', () => {
    expect(parseWikiLinks('See [[Project Ideas]] and [[Reading list|books]]. Not [[ ]] or [single].')).toEqual([
      { title: 'Project Ideas', alias: undefined, index: 4 },
      { title: 'Reading list', alias: 'books', index: 26 },
    ]);
  });

  it('builds a backlink graph ignoring deleted notes and self links', () => {
    const notes = [
      { id: 'a', content: doc(p(wiki('B', 'b'), wiki('A', 'a'))), deletedAt: null },
      { id: 'b', content: doc(p('nothing')), deletedAt: null },
      { id: 'c', content: doc(p(wiki('B', 'b'))), deletedAt: null },
      { id: 'd', content: doc(p(wiki('B', 'b'))), deletedAt: '2024-01-01' },
    ];
    const g = buildLinkGraph(notes);
    expect(backlinksFor('b', g).sort()).toEqual(['a', 'c']);
    expect(backlinksFor('a', g)).toEqual([]);
    expect(g.outgoing.get('a')).toEqual(['b']);
  });

  it('finds notes by title case-insensitively', () => {
    const notes = [{ title: 'Hello World', deletedAt: null }, { title: 'gone', deletedAt: 'x' }];
    expect(findNoteByTitle(notes, ' hello world ')).toBe(notes[0]);
    expect(findNoteByTitle(notes, 'gone')).toBeUndefined();
  });
});
