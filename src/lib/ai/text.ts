export const STOPWORDS = new Set(
  `a about above after again against all also am an and any are aren't as at be because been before being below between both but by
can can't cannot could couldn't did didn't do does doesn't doing don't down during each even ever every few for from further get gets got
had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's however i i'd i'll i'm
i've if in into is isn't it it's its itself just let's like make made many may me might more most much must mustn't my myself need new no nor
not now of off often on once one only or other ought our ours ourselves out over own per really same shan't she she'd she'll she's should
shouldn't so some still such than that that's the their theirs them themselves then there there's these they they'd they'll they're they've
this those through thus to too under until up upon us use used using very via was wasn't we we'd we'll we're we've were weren't what what's
when when's where where's which while who who's whom why why's will with within without won't would wouldn't yet you you'd you'll you're you've
your yours yourself yourselves etc e.g i.e vs today tomorrow yesterday thing things way ways lot lots want going goes went`.split(/\s+/),
);

/** Lower-cased word tokens without stopwords, with a light English stemmer. */
export function tokens(text: string, { stem = true, keepStop = false } = {}): string[] {
  const words = text.toLowerCase().match(/[\p{L}][\p{L}\p{N}'’-]*/gu) ?? [];
  const out: string[] = [];
  for (let w of words) {
    w = w.replace(/['’]s$/, '').replace(/^-+|-+$/g, '');
    if (w.length < 2) continue;
    if (!keepStop && STOPWORDS.has(w)) continue;
    out.push(stem ? stemWord(w) : w);
  }
  return out;
}

/** Tiny suffix stemmer — good enough for keyword grouping, cheap and deterministic. */
export function stemWord(w: string): string {
  if (w.length <= 3) return w;
  if (w.length === 4) return w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is') ? w.slice(0, -1) : w;
  if (w.endsWith('ies') && w.length > 5) return w.slice(0, -3) + 'y';
  if (w.endsWith('sses')) return w.slice(0, -2);
  if (w.endsWith('ing') && w.length > 6) return w.slice(0, -3);
  if (w.endsWith('edly')) return w.slice(0, -4);
  if (w.endsWith('ed') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('ly') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) return w.slice(0, -1);
  return w;
}

/** Sentence splitter that respects common abbreviations and list lines. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  for (const block of text.split(/\n+/)) {
    const line = block.trim();
    if (!line) continue;
    const parts = line
      .replace(/\b(e\.g|i\.e|etc|vs|Mr|Mrs|Dr|Prof|St)\./gi, (m) => m.replace('.', '∯'))
      .split(/(?<=[.!?])\s+(?=[\p{Lu}"“(\d])/u)
      .map((s) => s.replace(/∯/g, '.').trim())
      .filter(Boolean);
    out.push(...parts);
  }
  return out;
}

export function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = trimmed.match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}
