// What each prefix sums walkthrough has to show on its run, beyond the checks every walkthrough shares.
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

test('range-sum-query-immutable: init fills prefix once, then three queries are two lookups each: 7, 10, -2', () => {
  const fs = run('range-sum-query-immutable');
  assert.equal(fs.filter((fr) => fr.line === 4).length, 6, 'one sum per number, in init only');
  const firstQuery = fs.findIndex((fr) => fr.line === 5);
  assert.ok(fs.slice(firstQuery).every((fr) => fr.line === 5 || fr.line === 6), 'a query never goes back to the loop');
  assert.equal(v(fs[firstQuery], 'prefix'), '[0, 4, 2, 5, 10, 9, 11]');
  const answers = fs.filter((fr) => fr.line === 6).map((fr) => [v(fr, 'left'), v(fr, 'right'), fr.view.query.answer]);
  assert.deepEqual(answers, [
    ['2', '4', 7],
    ['0', '3', 10],
    ['1', '1', -2],
  ]);
  // The query from index 0 subtracts prefix[0], the empty sum.
  const fromStart = fs.find((fr) => fr.line === 6 && v(fr, 'left') === '0');
  assert.deepEqual(fromStart?.view.prefix[0], [0, 'alt']);
  assert.match(fromStart?.cap.en ?? '', /prefix\[0\], the empty sum/);
  assert.equal(fs.at(-1)?.line, 6);
});

test('find-pivot-index: right comes from total, the 9 is on neither side, 6 = 6: return 3', () => {
  const fs = run('find-pivot-index');
  assert.equal(fs.filter((fr) => fr.line === 1).length, 1, 'the total is added up once');
  const rights = fs.filter((fr) => fr.line === 4).map((fr) => [v(fr, 'i'), v(fr, 'left'), v(fr, 'right')]);
  assert.deepEqual(rights, [
    ['0', '0', '18'],
    ['1', '3', '19'],
    ['2', '2', '15'],
    ['3', '6', '6'],
  ]);
  const key = fs.find((fr) => fr.line === 4 && v(fr, 'i') === '3');
  assert.match(key?.cap.en ?? '', /21 − 6 − 9 = 6: the 9 itself is on neither side/);
  // On that step the 9 is the current cell: left of it in left, right of it in right.
  assert.deepEqual(key?.view.nums, ['fr', 'fr', 'fr', 'cur', 'alt', 'alt', 'alt']);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(v(last, 'i'), '3');
  assert.equal(last?.view.nums[3], 'done');
});

test('subarray-sum-equals-k: the empty prefix finds both subarrays from index 0, count ends at 4', () => {
  const fs = run('subarray-sum-equals-k');
  const found = fs.filter((fr) => fr.line === 8).map((fr) => [v(fr, 'need'), v(fr, 'count'), fr.view.brackets]);
  assert.deepEqual(found, [
    ['0', '1', [[0, 2]]],
    ['2', '2', [[3, 4]]],
    ['0', '3', [[0, 5]]],
    ['2', '4', [[3, 6]]],
  ]);
  // need 0 is matched by the {0: 1} the map starts with, not by a prefix stored on the way.
  for (const fr of fs.filter((x) => x.line === 7 && v(x, 'need') === '0')) {
    assert.deepEqual(fr.view.prefix[0], [0, 'alt']);
    assert.match(fr.cap.en, /empty start/);
  }
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(v(last, 'count'), '4');
});

test('product-of-array-except-self: the 0 gets 6 × 4 = 24, then right turns 0 and zeroes the rest: [0, 0, 24, 0]', () => {
  const fs = run('product-of-array-except-self');
  // Written before the 0 joins left: answer[2] holds 2 × 3.
  const wroteLeft = fs.find((fr) => fr.line === 5 && v(fr, 'i') === '2');
  assert.equal(v(wroteLeft, 'left'), '6');
  assert.equal(v(wroteLeft, 'answer'), '[1, 2, 6, 1]');
  const key = fs.find((fr) => fr.line === 9 && v(fr, 'i') === '2');
  assert.equal(v(key, 'right'), '4');
  assert.equal(v(key, 'answer'), '[1, 2, 24, 0]');
  const zeroed = fs.find((fr) => fr.line === 10 && v(fr, 'i') === '2');
  assert.equal(v(zeroed, 'right'), '0');
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'answer'), '[0, 0, 24, 0]');
});

test('contiguous-array: balance 1 comes back at index 4 but first[1] stays 2, which gives 6 at index 8', () => {
  const fs = run('contiguous-array');
  const bests = fs.filter((fr) => fr.line === 8).map((fr) => [v(fr, 'i'), v(fr, 'best'), fr.view.bracket]);
  assert.deepEqual(bests, [
    ['1', '2', [0, 2]],
    ['3', '4', [0, 4]],
    ['4', '4', [3, 5]],
    ['7', '4', [6, 8]],
    ['8', '6', [3, 9]],
  ]);
  // A balance seen again never overwrites its first index.
  const stores = fs.filter((fr) => fr.line === 10).map((fr) => v(fr, 'balance'));
  assert.deepEqual(stores, ['-1', '1', '2', '3']);
  for (const fr of fs.filter((x) => v(x, 'i') === '4' || v(x, 'i') === '8')) assert.match(v(fr, 'first') ?? '', /(^|\s|\{)1: 2(,|\})/);
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'best'), '6');
});
