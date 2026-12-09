import { describe, expect, it } from 'vitest';
import { initialReview, isDue, review } from './sm2';

describe('SM-2', () => {
  const now = new Date('2024-01-01T00:00:00Z');
  it('grows intervals on success', () => {
    let s = initialReview('c', now);
    expect(isDue(s, now)).toBe(true);
    s = review(s, 4, now);
    expect(s.interval).toBe(1);
    s = review(s, 4, now);
    expect(s.interval).toBe(6);
    s = review(s, 4, now);
    expect(s.interval).toBe(15);
    expect(isDue(s, now)).toBe(false);
  });
  it('resets on failure and keeps ease >= 1.3', () => {
    let s = review(review(initialReview('c', now), 5, now), 5, now);
    s = review(s, 1, now);
    expect(s.repetitions).toBe(0);
    expect(s.interval).toBe(1);
    for (let i = 0; i < 10; i++) s = review(s, 0, now);
    expect(s.ease).toBe(1.3);
  });
  it('treats missing state as due', () => {
    expect(isDue(undefined)).toBe(true);
  });
});
