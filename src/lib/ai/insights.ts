import { buildCorpus, cosine, topTerms, vectorize, type Corpus } from './tfidf';
import { countSyllables, splitSentences, STOPWORDS, tokens } from './text';
import { summarize } from './summarize';

/* ----------------------------------------------------------- tags */
/** Suggest tags for a note using TF-IDF against the user's corpus, preferring existing tags. */
export function suggestTags(text: string, corpus: Corpus, existingTags: string[] = [], current: string[] = [], n = 5): string[] {
  const v = vectorize(text, corpus);
  const toks = new Set(tokens(text));
  const lowerCurrent = new Set(current.map((c) => c.toLowerCase()));
  const fromExisting = existingTags.filter((t) => !lowerCurrent.has(t.toLowerCase()) && tokens(t).some((tt) => toks.has(tt)));
  const surface = surfaceForms(text);
  const fresh = topTerms(v, n * 3)
    .map((t) => surface.get(t.term) ?? t.term)
    .filter((t) => t.length > 2 && !/^\d+$/.test(t) && !lowerCurrent.has(t.toLowerCase()));
  const out: string[] = [];
  for (const t of [...fromExisting, ...fresh]) {
    const k = t.toLowerCase();
    if (!out.some((o) => o.toLowerCase() === k)) out.push(k);
    if (out.length >= n) break;
  }
  return out;
}

/** Map stems back to the most frequent surface word so suggestions read naturally. */
function surfaceForms(text: string): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const raw of tokens(text, { stem: false })) {
    const s = tokens(raw)[0];
    if (!s) continue;
    const m = counts.get(s) ?? new Map<string, number>();
    m.set(raw, (m.get(raw) ?? 0) + 1);
    counts.set(s, m);
  }
  const out = new Map<string, string>();
  for (const [stem, m] of counts) out.set(stem, [...m.entries()].sort((a, b) => b[1] - a[1])[0]![0]);
  return out;
}

/* ----------------------------------------------------------- related */
export function relatedNotes(targetId: string, docs: { id: string; text: string }[], n = 5, corpus?: Corpus) {
  const c = corpus ?? buildCorpus(docs);
  const target = c.vectors.get(targetId);
  if (!target) return [];
  return docs
    .filter((d) => d.id !== targetId)
    .map((d) => ({ id: d.id, score: cosine(target, c.vectors.get(d.id) ?? new Map()) }))
    .filter((r) => r.score > 0.04)
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
}

/* ----------------------------------------------------------- titles */
export function suggestTitle(text: string): string {
  const first = splitSentences(text)[0] ?? '';
  const heading = text.split('\n').find((l) => l.trim().length > 3 && l.trim().length < 70);
  const candidate = heading && heading.split(/\s+/).length <= 9 ? heading : null;
  if (candidate) return tidyTitle(candidate);
  const keys = topKeywords(text, 3);
  if (keys.length >= 2) return tidyTitle(keys.map(capitalize).join(', ').replace(/, ([^,]*)$/, ' & $1'));
  const words = first.split(/\s+/).slice(0, 7).join(' ');
  return tidyTitle(words || 'Untitled');
}

function tidyTitle(s: string) {
  const t = s.replace(/[.:;,!?\s]+$/, '').replace(/^[-*#>\s]+/, '').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function topKeywords(text: string, n = 8): string[] {
  const freq = new Map<string, number>();
  for (const w of tokens(text, { stem: false })) freq.set(w, (freq.get(w) ?? 0) + 1);
  return [...freq.entries()]
    .filter(([w]) => w.length > 3)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([w]) => w);
}

/* ----------------------------------------------------------- writing */
export interface Readability {
  score: number; // Flesch reading ease 0-100
  grade: number; // Flesch-Kincaid grade level
  label: string;
  words: number;
  sentences: number;
  avgSentenceLength: number;
}

export function readability(text: string): Readability {
  const sentences = splitSentences(text);
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  const syll = words.reduce((s, w) => s + countSyllables(w), 0);
  const S = Math.max(1, sentences.length);
  const W = Math.max(1, words.length);
  const score = Math.max(0, Math.min(100, 206.835 - 1.015 * (W / S) - 84.6 * (syll / W)));
  const grade = Math.max(0, 0.39 * (W / S) + 11.8 * (syll / W) - 15.59);
  const label =
    score >= 80 ? 'Very easy' : score >= 70 ? 'Easy' : score >= 60 ? 'Plain English' : score >= 50 ? 'Fairly difficult' : score >= 30 ? 'Difficult' : 'Very difficult';
  return { score: Math.round(score), grade: Math.round(grade * 10) / 10, label, words: words.length, sentences: sentences.length, avgSentenceLength: Math.round((W / S) * 10) / 10 };
}

export function longSentences(text: string, maxWords = 28): string[] {
  return splitSentences(text).filter((s) => s.split(/\s+/).length > maxWords);
}

export function overusedWords(text: string, n = 8, min = 3): { word: string; count: number }[] {
  const freq = new Map<string, number>();
  const words = text.toLowerCase().match(/[a-z][a-z'-]*/g) ?? [];
  for (const w of words) if (w.length > 3 && !STOPWORDS.has(w)) freq.set(w, (freq.get(w) ?? 0) + 1);
  return [...freq.entries()]
    .filter(([, c]) => c >= min)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([word, count]) => ({ word, count }));
}

/* ----------------------------------------------------------- action items */
const IMPERATIVE = /^(add|ask|book|build|buy|call|check|clean|create|decide|define|deploy|design|do|draft|email|finish|fix|follow up|get|implement|investigate|learn|make|meet|move|order|pay|plan|prepare|publish|read|refactor|remember|remind|research|review|schedule|send|set up|setup|share|sign|start|study|submit|test|update|upload|write)\b/i;
const MODAL = /\b(need to|needs to|have to|has to|must|should|todo|to-do|action:|follow up|don't forget|remember to)\b/i;

export function extractActionItems(text: string, openTasks: string[] = []): string[] {
  const out = new Set<string>(openTasks.map((t) => t.trim()).filter(Boolean));
  for (const raw of text.split('\n')) {
    for (const s of splitSentences(raw)) {
      const clean = s.replace(/^[-*•\d.)\s]+/, '').trim();
      if (clean.length < 6 || clean.length > 160 || clean.endsWith('?')) continue;
      if (IMPERATIVE.test(clean) || MODAL.test(clean)) {
        out.add(clean.replace(/^(todo|action):\s*/i, '').replace(/[.]+$/, ''));
      }
    }
  }
  return [...out].slice(0, 20);
}

export function keyPoints(text: string, n = 5) {
  return summarize(text, n);
}
