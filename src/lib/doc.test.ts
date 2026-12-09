import { describe, expect, it } from 'vitest';
import { countWords, doc, extractHeadings, extractLinkedNoteIds, extractTasks, h, p, readingTimeMinutes, renameWikiLinks, tasks, toPlainText, ul, wiki, b, callout, table } from './doc';

describe('doc helpers', () => {
  const d = doc(h(1, 'Title'), p('Hello ', b('world'), '.'), ul('one', 'two'), tasks(['Buy milk'], ['Ship it', true]), p('See ', wiki('Other', 'n2')), callout('info', '💡', 'Note this'), table([['A', 'B'], ['1', '2']]));

  it('extracts plain text with block boundaries', () => {
    const text = toPlainText(d);
    expect(text).toContain('Title\nHello world.\none\ntwo');
    expect(text).toContain('See Other');
    expect(text).toContain('Note this');
    expect(text).toContain('A\nB\n1\n2');
  });

  it('extracts headings and tasks', () => {
    expect(extractHeadings(d)).toEqual([{ level: 1, text: 'Title', index: 0 }]);
    expect(extractTasks(d)).toEqual([
      { text: 'Buy milk', checked: false },
      { text: 'Ship it', checked: true },
    ]);
  });

  it('extracts wiki link ids', () => {
    expect(extractLinkedNoteIds(d)).toEqual(['n2']);
  });

  it('counts words and reading time', () => {
    expect(countWords("It's a lovely day — isn't it?")).toBe(6);
    expect(countWords('')).toBe(0);
    expect(readingTimeMinutes(10)).toBe(1);
    expect(readingTimeMinutes(660)).toBe(3);
  });

  it('renames wiki links', () => {
    const r = renameWikiLinks(d, 'n2', 'Renamed');
    expect(r.changed).toBe(true);
    expect(toPlainText(r.doc)).toContain('See Renamed');
    expect(renameWikiLinks(d, 'zzz', 'x').changed).toBe(false);
  });
});
