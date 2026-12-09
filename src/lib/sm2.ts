import type { ReviewState } from './types';

/** Grades follow SM-2: 0–5. We expose 4 buttons: again (1), hard (3), good (4), easy (5). */
export type Grade = 0 | 1 | 2 | 3 | 4 | 5;

export function initialReview(cardId: string, now = new Date()): ReviewState {
  return { cardId, ease: 2.5, interval: 0, repetitions: 0, due: now.toISOString() };
}

export function review(state: ReviewState, grade: Grade, now = new Date()): ReviewState {
  let { ease, interval, repetitions } = state;
  if (grade < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) interval = 1;
    else if (repetitions === 2) interval = 6;
    else interval = Math.round(interval * ease);
    if (grade === 5) interval = Math.round(interval * 1.3);
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  const due = new Date(now.getTime() + interval * 86_400_000);
  return { ...state, ease: Math.round(ease * 100) / 100, interval, repetitions, due: due.toISOString(), lastReviewed: now.toISOString() };
}

export function isDue(state: ReviewState | undefined, now = new Date()) {
  return !state || new Date(state.due).getTime() <= now.getTime();
}
