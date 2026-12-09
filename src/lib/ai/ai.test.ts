import { describe, expect, it } from 'vitest';
import { buildCorpus, composeAnswer, cosine, countSyllables, extractActionItems, flashcardsFromDoc, longSentences, overusedWords, readability, relatedNotes, retrievePassages, splitSentences, stemWord, suggestTags, suggestTitle, summarize, tokens, topKeywords } from './index';
import { b, doc, h, p, ul } from '../doc';

const ARTICLE = `Photosynthesis is the process plants use to turn light into chemical energy. It happens inside the chloroplasts of plant cells.
Chlorophyll absorbs mostly blue and red light, which is why leaves look green. The light reactions split water and release oxygen.
The Calvin cycle then uses carbon dioxide to build sugars. Without photosynthesis there would be almost no oxygen in the atmosphere.
My cat likes sleeping on the windowsill. Plants and the energy they capture power nearly every food chain on Earth.`;

describe('text utils', () => {
  it('tokenises and stems', () => {
    expect(tokens('The cats are running quickly!')).toEqual(['cat', 'runn', 'quick']);
    expect(stemWord('studies')).toBe('study');
    expect(splitSentences('Hello there. E.g. this works! Next one?\nNew line')).toEqual(['Hello there.', 'E.g. this works!', 'Next one?', 'New line']);
    expect(countSyllables('beautiful')).toBe(3);
    expect(countSyllables('cat')).toBe(1);
  });
});

describe('summarize', () => {
  it('returns central sentences in original order', () => {
    const s = summarize(ARTICLE, 2);
    expect(s).toHaveLength(2);
    expect(s.join(' ')).not.toContain('cat likes');
    expect(ARTICLE.indexOf(s[0]!)).toBeLessThan(ARTICLE.indexOf(s[1]!));
  });
  it('returns everything for short text', () => {
    expect(summarize('Just one sentence here, really.', 3)).toEqual(['Just one sentence here, really.']);
  });
});

describe('tfidf + related + tags', () => {
  const docs = [
    { id: 'a', text: 'React hooks useEffect useState components rendering' },
    { id: 'b', text: 'React components and hooks for state management' },
    { id: 'c', text: 'Sourdough bread recipe flour water salt starter' },
  ];
  it('finds related notes', () => {
    const r = relatedNotes('a', docs);
    expect(r[0]?.id).toBe('b');
    expect(r.find((x) => x.id === 'c')).toBeUndefined();
  });
  it('computes cosine similarity', () => {
    const c = buildCorpus(docs);
    expect(cosine(c.vectors.get('a')!, c.vectors.get('a')!)).toBeCloseTo(1);
    expect(cosine(new Map(), c.vectors.get('a')!)).toBe(0);
  });
  it('suggests tags, preferring existing ones', () => {
    const c = buildCorpus(docs);
    const tags = suggestTags('Sourdough starter needs flour and water daily. Sourdough is great.', c, ['baking', 'bread'], []);
    expect(tags[0]).toBe('sourdough');
    expect(tags).not.toContain('baking');
    expect(suggestTags('bread bread bread', c, ['bread'], [])).toContain('bread');
  });
});

describe('writing helpers', () => {
  it('scores readability', () => {
    const easy = readability('The cat sat on the mat. It was a good cat.');
    const hard = readability('Notwithstanding considerable methodological heterogeneity, the investigators systematically operationalised multidimensional constructs.');
    expect(easy.score).toBeGreaterThan(hard.score);
    expect(easy.label).toMatch(/easy/i);
    expect(hard.grade).toBeGreaterThan(easy.grade);
  });
  it('flags long sentences and overused words', () => {
    const long = Array.from({ length: 35 }, (_, i) => `word${i}`).join(' ') + '.';
    expect(longSentences(`Short one. ${long}`)).toHaveLength(1);
    expect(overusedWords('really really really great great great great idea')).toEqual([{ word: 'great', count: 4 }]);
  });
  it('extracts action items', () => {
    const items = extractActionItems('We met today.\nSend the slides to Maya.\nWe should book a room for Friday.\nIs this done?\nTODO: fix login bug', ['Open task']);
    expect(items).toEqual(['Open task', 'Send the slides to Maya', 'We should book a room for Friday', 'fix login bug']);
  });
  it('suggests titles and keywords', () => {
    expect(suggestTitle('Weekly sync\nWe discussed the launch.')).toBe('Weekly sync');
    expect(topKeywords('garden garden tomato tomato tomato basil', 2)).toEqual(['tomato', 'garden']);
    expect(suggestTitle('')).toBe('Untitled');
  });
});

describe('flashcards', () => {
  it('builds cards from :: lines, headings and bold bullets', () => {
    const d = doc(p('Mitosis :: cell division producing two identical cells'), h(2, '1. Organelles'), ul('Nucleus', 'Ribosome'), ul([b('ATP'), ' — energy currency of the cell']));
    const cards = flashcardsFromDoc('n1', d);
    expect(cards.map((c) => c.front)).toEqual(['Mitosis', 'Organelles', 'ATP']);
    expect(cards[1]!.back).toBe('• Nucleus\n• Ribosome');
    expect(flashcardsFromDoc('n1', d)[0]!.id).toBe(cards[0]!.id);
  });
});

describe('ask your notes', () => {
  const notes = [
    { id: 'bio', title: 'Biology', text: ARTICLE },
    { id: 'cook', title: 'Pasta', text: 'Boil salted water. Cook pasta for nine minutes. Toss with olive oil and garlic.' },
  ];
  it('retrieves relevant passages with citations', () => {
    const r = retrievePassages('Where does photosynthesis happen?', notes);
    expect(r[0]?.noteId).toBe('bio');
    expect(composeAnswer('Where does photosynthesis happen?', r)).toMatch(/chloroplast/i);
  });
  it('handles no matches gracefully', () => {
    expect(retrievePassages('quantum chromodynamics', notes)).toEqual([]);
    expect(composeAnswer('x', [])).toMatch(/couldn't find/);
  });
});
