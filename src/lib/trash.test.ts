import { describe, expect, it } from 'vitest';
import { daysLeft, descendantIds, isExpired, partitionExpired, wouldCycle } from './trash';

const now = new Date('2024-03-31T00:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();

describe('trash', () => {
  it('expires after 30 days', () => {
    expect(isExpired({ deletedAt: daysAgo(31) }, now)).toBe(true);
    expect(isExpired({ deletedAt: daysAgo(29) }, now)).toBe(false);
    expect(isExpired({ deletedAt: null }, now)).toBe(false);
    expect(daysLeft({ deletedAt: daysAgo(10) }, now)).toBe(20);
    expect(daysLeft({ deletedAt: daysAgo(40) }, now)).toBe(0);
  });

  it('partitions expired notes', () => {
    const r = partitionExpired([{ id: 'a', deletedAt: daysAgo(31) }, { id: 'b', deletedAt: daysAgo(1) }, { id: 'c', deletedAt: null }], now);
    expect(r.purged).toEqual(['a']);
    expect(r.keep.map((n) => n.id)).toEqual(['b', 'c']);
  });

  it('finds descendants and detects cycles', () => {
    const notes = [{ id: 'a' }, { id: 'b', parentId: 'a' }, { id: 'c', parentId: 'b' }, { id: 'd', parentId: 'a' }];
    expect(descendantIds(notes, 'a').sort()).toEqual(['b', 'c', 'd']);
    expect(wouldCycle(notes, 'a', 'c')).toBe(true);
    expect(wouldCycle(notes, 'c', 'd')).toBe(false);
    expect(wouldCycle(notes, 'a', 'a')).toBe(true);
    expect(wouldCycle(notes, 'a', null)).toBe(false);
  });
});
