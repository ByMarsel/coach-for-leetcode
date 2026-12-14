import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS } from './index.ts';
import { NO_PATTERN, PRACTICE, TOP_150, problemsOf } from './problems.ts';

const RANK = { Easy: 0, Medium: 1, Hard: 2 };

test('every problem names a card that exists and one of its runs', () => {
  for (const pr of PRACTICE) {
    const card = PATTERNS.find((p) => p.id === pr.pattern);
    assert.ok(card, `${pr.id}: unknown pattern ${pr.pattern}`);
    if (pr.variant) assert.ok(card.variants?.some((v) => v.id === pr.variant), `${pr.id}: ${pr.pattern} has no variant ${pr.variant}`);
  }
});

test('every card has problems, easiest first, each once, on its own run too', () => {
  for (const p of PATTERNS) {
    const list = problemsOf(p.id);
    assert.ok(list.length >= 3, `${p.id}: ${list.length} problems`);
    assert.equal(new Set(list.map((pr) => pr.id)).size, list.length, `${p.id}: a problem repeats`);
    const r = list.map((pr) => RANK[pr.difficulty]);
    assert.deepEqual(r, [...r].sort((a, b) => a - b), `${p.id}: not easiest first`);
    for (const v of p.variants ?? []) assert.ok(list.some((pr) => pr.variant === v.id), `${p.id}: no problem for variant ${v.id}`);
  }
});

test('the same problem has the same title, link and difficulty everywhere', () => {
  const byId = new Map<number, string>();
  for (const pr of [...PRACTICE, ...NO_PATTERN]) {
    const key = `${pr.title}|${pr.slug}|${pr.difficulty}`;
    assert.equal(byId.get(pr.id) ?? key, key, `${pr.id}`);
    byId.set(pr.id, key);
    assert.match(pr.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, pr.slug);
  }
});

test('all of LeetCode Top Interview 150 is marked: a card, or no pattern', () => {
  assert.equal(TOP_150.length, 150);
  assert.equal(new Set(TOP_150).size, 150);
  const onCard = new Set(PRACTICE.map((pr) => pr.id));
  const none = new Set(NO_PATTERN.map((pr) => pr.id));
  for (const id of TOP_150) assert.ok(onCard.has(id) !== none.has(id), `${id}: on a card ${onCard.has(id)}, without a pattern ${none.has(id)}`);
  for (const id of none) assert.ok(TOP_150.includes(id), `${id} is not in the Top 150`);
});
