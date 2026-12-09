import { buildCorpus, cosine, vectorize } from './tfidf';
import { splitSentences, tokens } from './text';

export interface Passage {
  noteId: string;
  title: string;
  text: string;
  score: number;
}

/**
 * Retrieval for "Ask your notes": chunk every note into ~3-sentence passages, score them with
 * TF-IDF cosine similarity plus an exact-term bonus, and return the best passages with citations.
 */
export function retrievePassages(question: string, notes: { id: string; title: string; text: string }[], k = 5): Passage[] {
  const chunks: { id: string; noteId: string; title: string; text: string }[] = [];
  for (const n of notes) {
    const sentences = splitSentences(n.text);
    for (let i = 0; i < sentences.length; i += 2) {
      const text = sentences.slice(i, i + 3).join(' ');
      if (text.length > 20) chunks.push({ id: `${n.id}:${i}`, noteId: n.id, title: n.title, text });
    }
    if (!sentences.length && n.title) chunks.push({ id: `${n.id}:t`, noteId: n.id, title: n.title, text: n.title });
  }
  if (!chunks.length) return [];
  const corpus = buildCorpus(chunks.map((c) => ({ id: c.id, text: `${c.title} ${c.text}` })));
  const qv = vectorize(question, corpus);
  const qTerms = new Set(tokens(question));
  const scored = chunks.map((c) => {
    const sim = cosine(qv, corpus.vectors.get(c.id)!);
    const titleHit = tokens(c.title).filter((t) => qTerms.has(t)).length * 0.05;
    return { noteId: c.noteId, title: c.title, text: c.text, score: sim + titleHit };
  });
  const best: Passage[] = [];
  const perNote = new Map<string, number>();
  for (const s of scored.sort((a, b) => b.score - a.score)) {
    if (s.score <= 0.02) break;
    const count = perNote.get(s.noteId) ?? 0;
    if (count >= 2) continue;
    perNote.set(s.noteId, count + 1);
    best.push(s);
    if (best.length >= k) break;
  }
  return best;
}

/** Compose a short extractive answer from the top passages. */
export function composeAnswer(question: string, passages: Passage[]): string {
  if (!passages.length) return "I couldn't find anything about that in your notes yet. Try different words, or write a note about it!";
  const qTerms = new Set(tokens(question));
  const sentences = passages.flatMap((p) => splitSentences(p.text).map((s) => ({ s, score: tokens(s).filter((t) => qTerms.has(t)).length + p.score })));
  const top = sentences
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.s);
  return [...new Set(top)].join(' ');
}
