import { test } from 'node:test';
import assert from 'node:assert/strict';
import rotateArray from './rotate-array.ts';

const frames = rotateArray.frames();
// The reverse running at each step, as the call tree names it: '0, 5', '0, 1', '2, 5', or undefined in rotate itself.
const callOf = (i: number): string | undefined => {
  const stack = frames[i]?.calls?.stack ?? [];
  return stack.length > 1 ? stack.at(-1)?.args : undefined;
};

test('rotate-array: [1, 2, 3, 4, 5, 6] with k = 2 ends as [5, 6, 1, 2, 3, 4]', () => {
  assert.deepEqual(frames.at(-1)?.view.nums, [5, 6, 1, 2, 3, 4]);
});

test('rotate-array: three reverses in order, the whole array, the first k, the rest', () => {
  const calls = [...new Set(frames.map((_, i) => callOf(i)).filter((a) => a !== undefined))];
  assert.deepEqual(calls, ['0, 5', '0, 1', '2, 5']);
});

test('rotate-array: the bracket and the line above the drawing name the running reverse', () => {
  frames.forEach((fr, i) => {
    const part = fr.view.part;
    const args = callOf(i);
    if (args !== undefined) {
      assert.ok(part, `step ${i + 1}: no range inside reverse(${args})`);
      assert.equal(`${part.from}, ${part.to}`, args, `step ${i + 1}`);
    }
    if (!part) return;
    // Cells outside the range fade out; every cell inside it keeps its colour.
    fr.view.states.forEach((s, k) => {
      const inside = k >= part.from && k <= part.to;
      assert.equal(s === 'out', !inside, `step ${i + 1}: cell ${k} is ${s}`);
    });
    const en = rotateArray.render(fr.view, 'en');
    const ru = rotateArray.render(fr.view, 'ru');
    assert.match(en, new RegExp(`Reverse ${part.no} of 3`), `step ${i + 1}`);
    assert.match(ru, new RegExp(`Разворот ${part.no} из 3`), `step ${i + 1}`);
    assert.match(en, /<path class="ed-cur" fill="none" d="M/, `step ${i + 1}: no bracket`);
  });
});

test('rotate-array: every swap shows which two numbers traded places', () => {
  const swaps = frames.map((fr, i) => ({ fr, i })).filter(({ fr }) => fr.line === 10);
  // 3 swaps in the six-number reverse, 1 in the first k = 2, 2 in the other four.
  assert.equal(swaps.length, 6);
  for (const { fr, i } of swaps) {
    const before = frames[i - 1]?.view.nums ?? [];
    const pair = fr.view.swap;
    assert.ok(pair, `step ${i + 1}: no swap arc`);
    const [l, r] = pair;
    // The pair is the two pointers of the step before, inside the running range.
    const prev = Object.fromEntries(frames[i - 1]?.vars ?? []);
    assert.deepEqual([String(l), String(r)], [prev.left, prev.right], `step ${i + 1}`);
    assert.ok(fr.view.part && fr.view.part.from <= l && r <= fr.view.part.to, `step ${i + 1}: swap outside the range`);
    assert.equal(fr.view.nums[l], before[r]);
    assert.equal(fr.view.nums[r], before[l]);
    fr.view.nums.forEach((v, k) => {
      if (k !== l && k !== r) assert.equal(v, before[k], `step ${i + 1}: cell ${k} changed`);
    });
    assert.deepEqual(
      fr.view.states.flatMap((s, k) => (s === 'alt' ? [k] : [])),
      [l, r],
    );
    assert.match(rotateArray.render(fr.view, 'en'), /class="ed-alt"/);
  }
  for (const fr of frames) if (fr.line !== 10) assert.equal(fr.view.swap, null);
});
