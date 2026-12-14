import { test } from 'node:test';
import assert from 'node:assert/strict';
import removeElement, { NUMS, VAL } from './remove-element.ts';

const frames = removeElement.frames();
const last = frames.at(-1);
const get = (name: string): string | undefined => last?.vars.find(([k]) => k === name)?.[1];

test('remove-element: [4, 1, 4, 4, 2, 3] without 4 returns 3 and starts with [1, 2, 3]', () => {
  assert.deepEqual(NUMS, [4, 1, 4, 4, 2, 3]);
  assert.equal(VAL, 4);
  assert.equal(get('write'), '3');
  assert.deepEqual(last?.view.nums.slice(0, 3), [1, 2, 3]);
});

test('remove-element: each 4 is skipped on its own step and stays skipped on the picture', () => {
  const skips = frames.map((fr, i) => ({ fr, i })).filter(({ fr }) => fr.line === 3 && fr.view.nums[Number(fr.vars.find(([k]) => k === 'read')?.[1])] === VAL);
  // The fours at indexes 0, 2 and 3.
  assert.deepEqual(
    skips.map(({ fr }) => fr.vars.find(([k]) => k === 'read')?.[1]),
    ['0', '2', '3'],
  );
  for (const { fr, i } of skips) {
    assert.match(fr.cap.en, /skip/, `step ${i + 1}`);
    assert.match(fr.cap.ru, /пропускаем/, `step ${i + 1}`);
    // The step goes straight back to the loop: nothing is copied.
    assert.equal(frames[i + 1]?.line, 2, `step ${i + 1}`);
    assert.deepEqual(frames[i + 1]?.view.nums, fr.view.nums, `step ${i + 1}`);
  }
  // Once read has passed a 4 that nothing overwrote, the 4 is drawn as skipped.
  frames.forEach((fr, i) => {
    const read = Number(fr.vars.find(([k]) => k === 'read')?.[1]);
    const write = Number(fr.vars.find(([k]) => k === 'write')?.[1]);
    fr.view.nums.forEach((v, k) => {
      const passed = fr === last || (Number.isInteger(read) && k < read);
      if (v === VAL && passed && k >= write) assert.equal(fr.view.states[k], 'out', `step ${i + 1}: cell ${k}`);
      if (fr.view.states[k] === 'out') assert.equal(v, VAL, `step ${i + 1}: cell ${k} is faded but holds ${v}`);
    });
  });
  // At the end the one 4 that was never overwritten is still drawn as skipped.
  assert.deepEqual(last?.view.states, ['done', 'done', 'done', 'out', 'fr', 'fr']);
});

test('remove-element: every copy lands at write, right after the kept part', () => {
  const copies = frames.map((fr, i) => ({ fr, i })).filter(({ fr }) => fr.line === 4);
  assert.equal(copies.length, 3);
  for (const { fr, i } of copies) {
    const write = Number(fr.vars.find(([k]) => k === 'write')?.[1]);
    const read = Number(fr.vars.find(([k]) => k === 'read')?.[1]);
    assert.ok(write <= read, `step ${i + 1}: write ${write} is ahead of read ${read}`);
    assert.equal(fr.view.nums[write], fr.view.nums[read], `step ${i + 1}`);
    assert.deepEqual(
      fr.view.states.flatMap((s, k) => (s === 'alt' ? [k] : [])),
      [write],
      `step ${i + 1}`,
    );
  }
});
