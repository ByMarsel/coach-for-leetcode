import { test } from 'node:test';
import assert from 'node:assert/strict';
import moveZeroes from './move-zeroes.ts';

const frames = moveZeroes.frames();

test('move-zeroes: [0, 4, 0, 0, 7, 2] ends as [4, 7, 2, 0, 0, 0]', () => {
  assert.deepEqual(frames.at(-1)?.view.nums, [4, 7, 2, 0, 0, 0]);
});

test('move-zeroes: every swap shows which two numbers traded places', () => {
  const swaps = frames.map((fr, i) => ({ fr, i })).filter(({ fr }) => fr.line === 4);
  // 4, 7 and 2 each swap with a zero on their left.
  assert.equal(swaps.length, 3);
  for (const { fr, i } of swaps) {
    const before = frames[i - 1]?.view.nums ?? [];
    const pair = fr.view.swap;
    assert.ok(pair, `step ${i + 1}: no swap arc`);
    const [w, r] = pair;
    assert.ok(w < r, `step ${i + 1}: ${w} and ${r}`);
    // Exactly those two cells changed, and they traded values.
    assert.equal(fr.view.nums[w], before[r]);
    assert.equal(fr.view.nums[r], before[w]);
    fr.view.nums.forEach((v, k) => {
      if (k !== w && k !== r) assert.equal(v, before[k], `step ${i + 1}: cell ${k} changed`);
    });
    // Only the swapped pair is marked, and the arc is drawn.
    assert.deepEqual(
      fr.view.states.flatMap((s, k) => (s === 'alt' ? [k] : [])),
      [w, r],
    );
    assert.match(moveZeroes.render(fr.view, 'en'), /class="ed-alt"/);
  }
  // No other step marks a swap.
  for (const fr of frames) if (fr.line !== 4) assert.equal(fr.view.swap, null);
});
