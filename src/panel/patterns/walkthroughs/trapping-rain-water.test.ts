import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WALKTHROUGHS } from './index.ts';

const HEIGHTS = [3, 0, 1, 4, 0, 2, 1, 3];
// Brute force: over each bar, the lower of the highest bar on its left and on its right, minus the bar itself.
const OVER = HEIGHTS.map((h, i) => Math.min(Math.max(...HEIGHTS.slice(0, i + 1)), Math.max(...HEIGHTS.slice(i))) - h);

type View = { water: (number | null)[]; poured: number | null; left: number | null; right: number | null };

const run = () => {
  const w = WALKTHROUGHS.find((x) => x.slug === 'trapping-rain-water');
  assert.ok(w, 'trapping-rain-water is not in the registry');
  return w.frames();
};

test('trapping-rain-water: our example holds 11 units of water', () => {
  assert.equal(
    OVER.reduce((a, b) => a + b, 0),
    11,
  );
  const last = run().at(-1);
  assert.equal(last?.line, 14);
  assert.equal(last?.vars.find(([k]) => k === 'water')?.[1], '11');
});

test('trapping-rain-water: the water over each bar appears on its own step, with the right amount, and stays', () => {
  const fs = run();
  const firstSeen = HEIGHTS.map((_, i) => fs.findIndex((fr) => (fr.view as View).water[i] !== null));
  HEIGHTS.forEach((_, i) => {
    const at = firstSeen[i] ?? -1;
    assert.ok(at > 0, `bar ${i} never gets its water`);
    const fr = fs[at];
    assert.ok(fr);
    // Counted on the water line of the side it is on, and labelled on that step.
    assert.ok(fr.line === 9 || fr.line === 12, `bar ${i} counted on line ${fr.line}`);
    assert.equal((fr.view as View).poured, i);
    for (const later of fs.slice(at)) assert.equal((later.view as View).water[i], OVER[i], `bar ${i}`);
  });
  // One bar per step: no two bars are settled on the same step.
  assert.equal(new Set(firstSeen).size, HEIGHTS.length);
});

test('trapping-rain-water: the sum grows only on the water lines, by the amount poured', () => {
  const fs = run();
  const sum = (i: number): number => Number(fs[i]?.vars.find(([k]) => k === 'water')?.[1]);
  for (let i = 1; i < fs.length; i++) {
    const before = Number.isNaN(sum(i - 1)) ? 0 : sum(i - 1);
    const fr = fs[i];
    assert.ok(fr);
    const v = fr.view as View;
    if (fr.line === 9 || fr.line === 12) assert.equal(sum(i) - before, v.water[v.poured ?? -1], `step ${i + 1}`);
    else if (!Number.isNaN(sum(i - 1))) assert.equal(sum(i), before, `step ${i + 1}`);
  }
});

test('trapping-rain-water: both sides move, and the side with the lower max is the one that moves', () => {
  const fs = run();
  const val = (i: number, k: string): number => Number(fs[i]?.vars.find(([n]) => n === k)?.[1]);
  const lines = new Set(fs.map((fr) => fr.line));
  assert.ok(lines.has(10) && lines.has(13), 'only one side ever moves');
  fs.forEach((fr, i) => {
    if (fr.line === 10) assert.ok(val(i, 'leftMax') <= val(i, 'rightMax'), `step ${i + 1}`);
    if (fr.line === 13) assert.ok(val(i, 'leftMax') > val(i, 'rightMax'), `step ${i + 1}`);
  });
});
