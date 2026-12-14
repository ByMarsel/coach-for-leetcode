// When to ask for a Chrome Web Store rating: once, right after an Accepted, from the third different problem on.

import type { HistoryEntry } from './types.ts';

export interface ReviewAsk {
  // Rated, wrote to support, or said "Don't ask again": never ask again.
  done: boolean;
  // Times the prompt was put off with "Maybe later", ×, Esc or a click outside.
  snoozes: number;
  // The prompt waits until this many different problems are solved.
  askAfter: number;
}

export const REVIEW_MIN_SOLVED = 3;
export const REVIEW_SNOOZE_SOLVED = 5;
// Only the problem just solved counts: opening an old solved problem does not bring the prompt up.
export const REVIEW_FRESH_MS = 30 * 60_000;
// Two showings at most: the second time it is put off, the prompt stops for good.
export const REVIEW_MAX_SHOWS = 2;
// The page and the panel read the clock on the same machine; allow a little drift.
const CLOCK_SKEW_MS = 60_000;

export const NEW_REVIEW_ASK: ReviewAsk = { done: false, snoozes: 0, askAfter: REVIEW_MIN_SOLVED };

export function normalizeReviewAsk(raw: unknown): ReviewAsk {
  if (!raw || typeof raw !== 'object') return { ...NEW_REVIEW_ASK };
  const r = raw as Partial<Record<keyof ReviewAsk, unknown>>;
  const count = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback);
  return {
    done: r.done === true,
    snoozes: count(r.snoozes, 0),
    askAfter: Math.max(REVIEW_MIN_SOLVED, count(r.askAfter, REVIEW_MIN_SOLVED)),
  };
}

// A reset attempt puts the same problem in History again, so count problems, not entries.
export function solvedProblemCount(history: readonly Pick<HistoryEntry, 'slug'>[]): number {
  return new Set(history.map((h) => h.slug)).size;
}

export function shouldAskReview(input: {
  solvedAt: number | null;
  solved: number;
  ask: ReviewAsk;
  storeInstall: boolean;
  now: number;
}): boolean {
  const { solvedAt, solved, ask, storeInstall, now } = input;
  if (!storeInstall || ask.done || solvedAt === null) return false;
  const age = now - solvedAt;
  if (age > REVIEW_FRESH_MS || age < -CLOCK_SKEW_MS) return false;
  return solved >= Math.max(REVIEW_MIN_SOLVED, ask.askAfter);
}

export function snoozeReviewAsk(ask: ReviewAsk, solved: number): ReviewAsk {
  const snoozes = ask.snoozes + 1;
  return { done: ask.done || snoozes >= REVIEW_MAX_SHOWS, snoozes, askAfter: solved + REVIEW_SNOOZE_SOLVED };
}

export function finishReviewAsk(ask: ReviewAsk): ReviewAsk {
  return { ...ask, done: true };
}

// Only the store adds `update_url`; an unpacked build has none, and an unpublished extension has no review page.
export function isStoreInstall(manifest: { update_url?: string }): boolean {
  return typeof manifest.update_url === 'string' && manifest.update_url.startsWith('https://clients2.google.com/service/update2/crx');
}

// A store install keeps the store's ID, so the link needs no hard-coded ID.
export function reviewUrl(extensionId: string): string {
  return `https://chromewebstore.google.com/detail/${encodeURIComponent(extensionId)}/reviews`;
}
