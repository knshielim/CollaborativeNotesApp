/**
 * Word-level diff (LCS) for version history previews. Runs in O(n·m) on words, but we cap the
 * input and fall back to a line diff for very large documents to keep the UI responsive.
 */
export type DiffOp = { type: 'equal' | 'added' | 'removed'; text: string };

function tokenize(s: string): string[] {
  return s.match(/\s+|[^\s]+/g) ?? [];
}

function lcsDiff(a: string[], b: string[]): DiffOp[] {
  const n = a.length;
  const m = b.length;
  // trim common prefix / suffix
  let start = 0;
  while (start < n && start < m && a[start] === b[start]) start++;
  let endA = n;
  let endB = m;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const A = a.slice(start, endA);
  const B = b.slice(start, endB);
  const rows = A.length + 1;
  const cols = B.length + 1;
  const dp = new Uint32Array(rows * cols);
  for (let i = A.length - 1; i >= 0; i--) {
    for (let j = B.length - 1; j >= 0; j--) {
      dp[i * cols + j] = A[i] === B[j] ? dp[(i + 1) * cols + j + 1]! + 1 : Math.max(dp[(i + 1) * cols + j]!, dp[i * cols + j + 1]!);
    }
  }
  const ops: DiffOp[] = [];
  const push = (type: DiffOp['type'], text: string) => {
    const last = ops[ops.length - 1];
    if (last && last.type === type) last.text += text;
    else ops.push({ type, text });
  };
  if (start) push('equal', a.slice(0, start).join(''));
  let i = 0;
  let j = 0;
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) {
      push('equal', A[i]!);
      i++;
      j++;
    } else if (dp[(i + 1) * cols + j]! >= dp[i * cols + j + 1]!) {
      push('removed', A[i++]!);
    } else {
      push('added', B[j++]!);
    }
  }
  while (i < A.length) push('removed', A[i++]!);
  while (j < B.length) push('added', B[j++]!);
  if (endA < n) push('equal', a.slice(endA).join(''));
  return ops;
}

export function diffWords(before: string, after: string): DiffOp[] {
  const a = tokenize(before);
  const b = tokenize(after);
  if (a.length * b.length > 4_000_000) {
    return lcsDiff(before.split(/(?<=\n)/), after.split(/(?<=\n)/));
  }
  return lcsDiff(a, b);
}

export function diffStats(ops: DiffOp[]) {
  let added = 0;
  let removed = 0;
  for (const o of ops) {
    const words = o.text.trim() ? o.text.trim().split(/\s+/).length : 0;
    if (o.type === 'added') added += words;
    if (o.type === 'removed') removed += words;
  }
  return { added, removed };
}
