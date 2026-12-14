import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  NEW_REVIEW_ASK,
  REVIEW_FRESH_MS,
  REVIEW_SNOOZE_SOLVED,
  finishReviewAsk,
  isStoreInstall,
  normalizeReviewAsk,
  reviewUrl,
  shouldAskReview,
  snoozeReviewAsk,
  solvedProblemCount,
} from './review.ts';

const NOW = 1_800_000_000_000;
const base = { solvedAt: NOW - 5_000, solved: 3, ask: NEW_REVIEW_ASK, storeInstall: true, now: NOW };

test('asks right after the third different problem, not before', () => {
  assert.equal(shouldAskReview({ ...base, solved: 1 }), false);
  assert.equal(shouldAskReview({ ...base, solved: 2 }), false);
  assert.equal(shouldAskReview(base), true);
  assert.equal(shouldAskReview({ ...base, solved: 4 }), true);
});

test('counts different problems, not History entries', () => {
  const history = [{ slug: 'two-sum' }, { slug: 'two-sum' }, { slug: 'valid-anagram' }];
  assert.equal(solvedProblemCount(history), 2);
  assert.equal(shouldAskReview({ ...base, solved: solvedProblemCount(history) }), false);
  assert.equal(solvedProblemCount([...history, { slug: 'merge-intervals' }]), 3);
});

test('asks only for a problem solved just now', () => {
  assert.equal(shouldAskReview({ ...base, solvedAt: null }), false);
  assert.equal(shouldAskReview({ ...base, solvedAt: NOW - REVIEW_FRESH_MS }), true);
  assert.equal(shouldAskReview({ ...base, solvedAt: NOW - REVIEW_FRESH_MS - 1 }), false);
  assert.equal(shouldAskReview({ ...base, solvedAt: NOW + 5_000 }), true, 'small clock drift is fine');
  assert.equal(shouldAskReview({ ...base, solvedAt: NOW + 10 * 60_000 }), false);
});

test('never asks in an unpacked build', () => {
  assert.equal(shouldAskReview({ ...base, storeInstall: false }), false);
  assert.equal(isStoreInstall({}), false);
  assert.equal(isStoreInstall({ update_url: 'https://example.com/updates.xml' }), false);
  assert.equal(isStoreInstall({ update_url: 'https://clients2.google.com/service/update2/crx' }), true);
});

test('never asks again once done', () => {
  assert.equal(shouldAskReview({ ...base, ask: finishReviewAsk(NEW_REVIEW_ASK) }), false);
});

test('putting it off waits five more problems, and the second time stops it', () => {
  const once = snoozeReviewAsk(NEW_REVIEW_ASK, 3);
  assert.deepEqual(once, { done: false, snoozes: 1, askAfter: 3 + REVIEW_SNOOZE_SOLVED });
  assert.equal(shouldAskReview({ ...base, ask: once, solved: 7 }), false);
  assert.equal(shouldAskReview({ ...base, ask: once, solved: 8 }), true);
  const twice = snoozeReviewAsk(once, 8);
  assert.equal(twice.done, true);
  assert.equal(shouldAskReview({ ...base, ask: twice, solved: 50 }), false);
});

test('reads stored state defensively', () => {
  assert.deepEqual(normalizeReviewAsk(undefined), NEW_REVIEW_ASK);
  assert.deepEqual(normalizeReviewAsk('junk'), NEW_REVIEW_ASK);
  assert.deepEqual(normalizeReviewAsk({ done: 'yes', snoozes: -1, askAfter: 1 }), NEW_REVIEW_ASK);
  assert.deepEqual(normalizeReviewAsk({ done: true, snoozes: 1, askAfter: 9 }), { done: true, snoozes: 1, askAfter: 9 });
});

test('links to the store review page of this extension', () => {
  assert.equal(reviewUrl('abcdefghijklmnopabcdefghijklmnop'), 'https://chromewebstore.google.com/detail/abcdefghijklmnopabcdefghijklmnop/reviews');
});
