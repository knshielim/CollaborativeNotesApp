import { tokens } from './text';

export type Vector = Map<string, number>;

export interface Corpus {
  idf: Map<string, number>;
  vectors: Map<string, Vector>;
  docCount: number;
}

export function termFrequencies(toks: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
}

export function buildCorpus(docs: { id: string; text: string }[]): Corpus {
  const df = new Map<string, number>();
  const tfs = new Map<string, Map<string, number>>();
  for (const d of docs) {
    const tf = termFrequencies(tokens(d.text));
    tfs.set(d.id, tf);
    for (const term of tf.keys()) df.set(term, (df.get(term) ?? 0) + 1);
  }
  const N = docs.length || 1;
  const idf = new Map<string, number>();
  for (const [term, f] of df) idf.set(term, Math.log((N + 1) / (f + 1)) + 1);
  const vectors = new Map<string, Vector>();
  for (const [id, tf] of tfs) vectors.set(id, weigh(tf, idf));
  return { idf, vectors, docCount: N };
}

export function weigh(tf: Map<string, number>, idf: Map<string, number>): Vector {
  const v: Vector = new Map();
  let total = 0;
  for (const c of tf.values()) total += c;
  for (const [term, c] of tf) v.set(term, (c / (total || 1)) * (idf.get(term) ?? 1));
  return v;
}

export function vectorize(text: string, corpus: Corpus): Vector {
  return weigh(termFrequencies(tokens(text)), corpus.idf);
}

export function cosine(a: Vector, b: Vector): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  for (const [t, w] of small) {
    const o = big.get(t);
    if (o) dot += w * o;
  }
  for (const w of a.values()) na += w * w;
  for (const w of b.values()) nb += w * w;
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export function topTerms(v: Vector, n: number): { term: string; weight: number }[] {
  return [...v.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, n)
    .map(([term, weight]) => ({ term, weight }));
}
