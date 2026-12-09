import { describe, expect, it } from 'vitest';
import { diffStats, diffWords } from './diff';

describe('diffWords', () => {
  it('finds added and removed words', () => {
    const ops = diffWords('the quick brown fox', 'the slow brown fox jumps');
    const removed = ops.filter((o) => o.type === 'removed').map((o) => o.text.trim());
    const added = ops.filter((o) => o.type === 'added').map((o) => o.text.trim()).join(' ');
    expect(removed).toContain('quick');
    expect(added).toContain('slow');
    expect(added).toContain('jumps');
    expect(diffStats(ops)).toEqual({ added: 2, removed: 1 });
  });

  it('reconstructs both sides', () => {
    const a = 'alpha beta gamma\ndelta';
    const b = 'alpha gamma\ndelta epsilon';
    const ops = diffWords(a, b);
    expect(ops.filter((o) => o.type !== 'added').map((o) => o.text).join('')).toBe(a);
    expect(ops.filter((o) => o.type !== 'removed').map((o) => o.text).join('')).toBe(b);
  });

  it('handles identical and empty inputs', () => {
    expect(diffWords('same', 'same')).toEqual([{ type: 'equal', text: 'same' }]);
    expect(diffWords('', 'new')).toEqual([{ type: 'added', text: 'new' }]);
  });
});
