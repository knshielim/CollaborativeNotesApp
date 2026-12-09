import { splitSentences, tokens } from './text';

/**
 * Extractive summary via TextRank: sentences are graph nodes, edges are word-overlap similarity,
 * PageRank picks the most central sentences. Output keeps original order for readability.
 */
export function summarize(text: string, maxSentences = 3): string[] {
  const sentences = splitSentences(text).filter((s) => s.split(/\s+/).length >= 4);
  if (sentences.length <= maxSentences) return sentences;
  const toks = sentences.map((s) => new Set(tokens(s)));
  const n = sentences.length;
  const W: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = toks[i]!;
      const b = toks[j]!;
      if (!a.size || !b.size) continue;
      let overlap = 0;
      for (const t of a) if (b.has(t)) overlap++;
      const sim = overlap / (Math.log(a.size + 1) + Math.log(b.size + 1));
      W[i]![j] = sim;
      W[j]![i] = sim;
    }
  }
  const outSum = W.map((row) => row.reduce((s, x) => s + x, 0));
  let scores = new Array<number>(n).fill(1 / n);
  const d = 0.85;
  for (let iter = 0; iter < 40; iter++) {
    const next = new Array<number>(n).fill((1 - d) / n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (W[j]![i] && outSum[j]) next[i]! += (d * W[j]![i]! * scores[j]!) / outSum[j]!;
      }
    }
    const delta = next.reduce((s, x, k) => s + Math.abs(x - scores[k]!), 0);
    scores = next;
    if (delta < 1e-6) break;
  }
  // small positional prior: earlier sentences tend to carry the thesis
  const ranked = scores.map((s, i) => ({ i, s: s * (1 + 0.15 / (1 + i)) })).sort((a, b) => b.s - a.s);
  return ranked
    .slice(0, maxSentences)
    .sort((a, b) => a.i - b.i)
    .map((r) => sentences[r.i]!);
}
