import { describe, expect, it } from 'vitest';
import { dayKey, greeting, relativeTime, updatedLabel } from './dates';

describe('dates', () => {
  const now = new Date(2024, 4, 15, 15, 0, 0);
  it('formats relative times', () => {
    expect(relativeTime(new Date(2024, 4, 15, 14, 59, 50).toISOString(), now)).toBe('just now');
    expect(relativeTime(new Date(2024, 4, 15, 14, 58).toISOString(), now)).toBe('2m ago');
    expect(relativeTime(new Date(2024, 4, 15, 9, 30).toISOString(), now)).toBe('Today, 9:30 AM');
    expect(relativeTime(new Date(2024, 4, 14, 9, 30).toISOString(), now)).toBe('Yesterday');
    expect(relativeTime(new Date(2024, 4, 11).toISOString(), now)).toBe('Saturday');
    expect(relativeTime(new Date(2024, 0, 2).toISOString(), now)).toBe('Jan 2');
    expect(relativeTime(new Date(2022, 0, 2).toISOString(), now)).toBe('Jan 2, 2022');
    expect(updatedLabel(new Date(2024, 4, 15, 14, 58).toISOString(), now)).toBe('Updated 2m ago');
  });
  it('greets by time of day', () => {
    expect(greeting(new Date(2024, 0, 1, 8))).toBe('Good morning');
    expect(greeting(new Date(2024, 0, 1, 13))).toBe('Good afternoon');
    expect(greeting(new Date(2024, 0, 1, 20))).toBe('Good evening');
    expect(greeting(new Date(2024, 0, 1, 2))).toMatch(/midnight/);
  });
  it('builds day keys', () => {
    expect(dayKey(new Date(2024, 0, 5))).toBe('2024-01-05');
  });
});
