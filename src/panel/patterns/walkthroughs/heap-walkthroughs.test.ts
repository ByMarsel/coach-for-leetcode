// What each heap and top K walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('kth-largest-element-in-a-stream: init pops 1 and 2; add(3) pops 3 itself and returns 5 again; 5, 5, 6', () => {
  const fs = run('kth-largest-element-in-a-stream');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 4).map((fr) => v(fr, 'heap')),
    ['[2, 4, 9, 6]', '[4, 6, 9]'],
  );
  // 3 rises to the root on the push, and the pop right after takes it: the heap is as it was before add(3).
  const pushed = fs.find((fr) => fr.line === 6 && v(fr, 'val') === '3');
  assert.equal(pushed?.view.heap[0]?.label, 3);
  const popped = fs.find((fr) => fr.line === 8 && v(fr, 'val') === '3');
  assert.equal(v(popped, 'heap'), '[5, 6, 9]');
  assert.equal(popped?.view.stream[6], 'out');
  assert.match(popped?.cap.en ?? '', /the number just added leaves at once/);
  assert.deepEqual(
    fs.filter((fr) => fr.line === 9).map((fr) => fr.view.heap[0]?.label),
    [5, 5, 6],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.deepEqual(last?.view.answers.map(([a]: [number]) => a), [5, 5, 6]);
});

test('kth-largest-element-in-an-array: both 9s stay, 4 leaves at once, return 7, not 5', () => {
  const fs = run('kth-largest-element-in-an-array');
  const popped4 = fs.find((fr) => fr.line === 5 && v(fr, 'x') === '4');
  assert.equal(v(popped4, 'heap'), '[5, 9, 9]');
  assert.equal(popped4?.view.nums[4], 'out');
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(v(last, 'heap'), '[7, 9, 9]');
  assert.equal(last?.view.heap[0]?.label, 7);
  assert.deepEqual(last?.view.nums, ['out', 'fr', 'out', 'fr', 'out', 'done']);
  assert.match(last?.cap.en ?? '', /both 9s count, so the 3rd largest is 7, not 5/);
});

test('top-k-frequent-elements: 9, the largest number, sits at the root and is the one popped; return [4, 1]', () => {
  const fs = run('top-k-frequent-elements');
  const full = fs.find((fr) => fr.line === 7 && fr.view.heap.length === 3);
  assert.equal(full?.view.heap[0]?.label, 9);
  assert.equal(full?.view.heap[0]?.state, 'alt');
  const pops = fs.filter((fr) => fr.line === 8);
  assert.equal(pops.length, 1);
  assert.match(pops[0]?.cap.en ?? '', /^Pop 9: it is the largest number, but the rarest/);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'count'), '{9: 2, 1: 3, 4: 3}');
  assert.equal(v(last, 'heap'), '[4, 1]');
});

test('k-closest-points-to-origin: (0, -4) loses to the root 10, (-1, -2) replaces (-3, 1), (3, 3) loses to 8', () => {
  const fs = run('k-closest-points-to-origin');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 6).map((fr) => [v(fr, 'd'), fr.view.heap[0]?.label]),
    [
      ['16', 10],
      ['5', 10],
      ['18', 8],
    ],
  );
  const pops = fs.filter((fr) => fr.line === 7);
  assert.equal(pops.length, 1);
  assert.equal(v(pops[0], 'heap'), '[(2, 2), (1, 0)]');
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'heap'), '[(2, 2), (1, 0), (-1, -2)]');
});

test('find-k-pairs-with-smallest-sums: the third pop moves to row 1 while row 0 waits with 10; 7 of 9 pairs reach the heap', () => {
  const fs = run('find-k-pairs-with-smallest-sums');
  const pops = fs.filter((fr) => fr.line === 4);
  assert.deepEqual(
    pops.map((fr) => [v(fr, 's'), v(fr, 'i'), v(fr, 'j')]),
    [
      ['3', '0', '0'],
      ['4', '0', '1'],
      ['6', '1', '0'],
      ['7', '1', '1'],
    ],
  );
  assert.deepEqual(pops[2]?.view.heap, [8, 10]);
  assert.match(pops[2]?.cap.en ?? '', /Row 0's next sum, 10, is larger, so it waits/);
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'result'), '[[1, 2], [1, 3], [4, 2], [4, 3]]');
  assert.deepEqual(last?.view.grid, [
    ['done', 'done', 'fr'],
    ['done', 'done', 'fr'],
    ['fr', 'new', 'new'],
  ]);
});

test('merge-k-sorted-lists: the empty list is skipped, lists that run out push nothing, 1 → … → 7', () => {
  const fs = run('merge-k-sorted-lists');
  const skip = fs.findIndex((fr) => fr.line === 3 && v(fr, 'head') === 'none');
  assert.ok(skip > 0, 'the empty list never comes up');
  assert.equal(fs[skip + 1]?.line, 2, 'nothing is pushed for the empty list');
  assert.equal(fs.filter((fr) => fr.line === 4).length, 3);
  assert.ok(fs.every((fr) => fr.view.heap.length <= 3), 'more than one node per list in the heap');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 11 && fs[fs.indexOf(fr) + 1]?.line !== 12).map((fr) => v(fr, 'node')),
    ['5', '6', '7'],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 13);
  assert.deepEqual(last?.view.chain, [1, 2, 3, 4, 5, 6, 7]);
});

test('find-median-from-data-stream: 5 moves to high when 1 arrives and back to low when 9 does; 6.5, 3.5, 5', () => {
  const fs = run('find-median-from-data-stream');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 10 || fr.line === 12).map((fr) => [fr.line, fr.view.moved, v(fr, 'low'), v(fr, 'high')]),
    [
      [10, 5, '[2, 1]', '[5, 8]'],
      [12, 5, '[5, 2, 1]', '[8, 9]'],
    ],
  );
  assert.deepEqual(
    fs.filter((fr) => fr.line === 15 || fr.line === 16).map((fr) => fr.view.medians.at(-1)),
    ['6.5', '3.5', '5'],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 15);
  assert.deepEqual(last?.view.medians, ['6.5', '3.5', '5']);
});

test('ipo: takes 2, 4, then 5, which was locked at the start; the 3 waits and is never taken; w = 12', () => {
  const fs = run('ipo');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 8).map((fr) => v(fr, 'heap')),
    ['[2, 1]', '[4, 1, 3]', '[5, 3, 1, 1]'],
  );
  assert.deepEqual(
    fs.filter((fr) => fr.line === 10).map((fr) => v(fr, 'w')),
    ['3', '7', '12'],
  );
  assert.ok(!fs.some((fr) => fr.line === 9), 'the heap is never empty in this example');
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'w'), '12');
  assert.equal(v(last, 'heap'), '[3, 1, 1]');
});
