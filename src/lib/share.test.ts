import { describe, expect, it } from 'vitest';
import { decodeShare, encodeShare, shareUrl } from './share';
import { doc, h, p } from './doc';

describe('share links', () => {
  it('round-trips a note payload', () => {
    const payload = { v: 1 as const, title: 'Hello ✨', icon: '💡', content: doc(h(1, 'Hi'), p('Ünïcödé & <html>')), tags: ['a'], author: 'Keisha', sharedAt: '2024-01-01T00:00:00.000Z' };
    const enc = encodeShare(payload);
    expect(enc).toMatch(/^[A-Za-z0-9+\-$_]+$/);
    expect(decodeShare(enc)).toEqual(payload);
  });

  it('rejects garbage', () => {
    expect(decodeShare('not-a-valid-payload')).toBeNull();
    expect(decodeShare('')).toBeNull();
  });

  it('builds a hash url', () => {
    expect(shareUrl('abc', 'https://x.dev/app/')).toBe('https://x.dev/app/#/s/abc');
  });
});
