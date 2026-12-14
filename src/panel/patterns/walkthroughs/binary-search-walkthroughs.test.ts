// What each binary search walkthrough has to show on its run, beyond the checks every walkthrough shares.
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
const lines = (fs: Frame<any>[]): number[] => fs.map((fr) => fr.line);
// The value of a variable on each step that runs the given line.
const on = (fs: Frame<any>[], line: number, name: string): (string | undefined)[] => fs.filter((fr) => fr.line === line).map((fr) => v(fr, name));

test('binary-search: one number is still checked at lo = hi = 4, then lo passes hi and the run returns -1', () => {
  const fs = run('binary-search');
  assert.deepEqual(on(fs, 4, 'mid'), ['3', '5', '4']);
  const single = fs.find((fr) => fr.line === 4 && v(fr, 'lo') === '4' && v(fr, 'hi') === '4');
  assert.ok(single, 'the range of one number is not checked');
  assert.ok(!lines(fs).includes(6), 'nothing is found');
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'lo'), '5');
  assert.equal(v(last, 'hi'), '4');
});

test('search-insert-position: hi starts past the end, a mid that may be the place is kept, return 4', () => {
  const fs = run('search-insert-position');
  assert.equal(v(fs[1], 'hi'), '6', 'hi = len(nums)');
  // Every hi = mid step leaves hi on the mid it just checked.
  const kept = fs.filter((fr) => fr.line === 8);
  assert.ok(kept.length >= 2);
  for (const fr of kept) assert.equal(v(fr, 'hi'), v(fr, 'mid'));
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'lo'), '4');
  assert.equal(last?.view.at, 4);
});

test('sqrtx: with lo = 4 and hi = 5 mid is rounded up to 5, and the run returns 4', () => {
  const fs = run('sqrtx');
  const up = fs.find((fr) => fr.line === 6 && v(fr, 'lo') === '4' && v(fr, 'hi') === '5');
  assert.equal(v(up, 'mid'), '5');
  assert.match(up?.cap.en ?? '', /never end/);
  assert.deepEqual(on(fs, 6, 'mid'), ['6', '3', '4', '5']);
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'lo'), '4');
});

test('find-minimum-in-rotated-sorted-array: the first mid lands on 3, hi = mid keeps it, return 3', () => {
  const fs = run('find-minimum-in-rotated-sorted-array');
  const firstMid = fs.find((fr) => fr.line === 4);
  assert.equal(v(firstMid, 'mid'), '3');
  const keep = fs.find((fr) => fr.line === 8);
  assert.equal(v(keep, 'hi'), '3', 'hi = mid, not mid - 1');
  assert.equal(fs.filter((fr) => fr.line === 8).length, 1);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'lo'), '3');
});

test('search-in-rotated-sorted-array: the left half 12..31 is dropped, 5 is found in the rising right half: 6', () => {
  const fs = run('search-in-rotated-sorted-array');
  assert.deepEqual(on(fs, 4, 'mid'), ['3', '5', '6']);
  assert.ok(lines(fs).includes(9), 'the left half is dropped');
  const inRight = fs.find((fr) => fr.line === 11 && /in the rising half/.test(fr.cap.en));
  assert.ok(inRight, 'the target is never found between the ends of the right half');
  assert.deepEqual(inRight?.view.rising, [5, 7]);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(v(last, 'mid'), '6');
});

test('koko-eating-bananas: at speed 6 the pile of 2 costs a whole hour, 7 hours > 6; speed 7 takes exactly 6: return 7', () => {
  const fs = run('koko-eating-bananas');
  const small = fs.find((fr) => fr.line === 7 && v(fr, 'mid') === '6' && v(fr, 'pile') === '2');
  assert.match(small?.cap.en ?? '', /rest of the hour is lost/);
  const totals = fs.filter((fr) => fr.line === 8).map((fr) => [v(fr, 'mid'), v(fr, 'hours')]);
  assert.deepEqual(totals, [
    ['7', '6'],
    ['4', '9'],
    ['6', '7'],
  ]);
  const last = fs.at(-1);
  assert.equal(last?.line, 12);
  assert.equal(v(last, 'lo'), '7');
});

test('capacity-to-ship-packages-within-d-days: lo starts at the heaviest package, capacity 6 ships in 3 days: return 6', () => {
  const fs = run('capacity-to-ship-packages-within-d-days');
  assert.equal(v(fs[0], 'lo'), '4');
  assert.equal(v(fs[1], 'hi'), '16');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 9).map((fr) => [v(fr, 'mid'), v(fr, 'need')]),
    [
      ['10', '2'],
      ['7', '3'],
      ['5', '4'],
      ['6', '3'],
    ],
  );
  // At capacity 6 the packages split into [3, 2], [2, 4], [1, 4].
  const split = fs.filter((fr) => fr.line === 9 && v(fr, 'mid') === '6')[0];
  assert.deepEqual(split?.view.day, [1, 1, 2, 2, 3, 3]);
  const last = fs.at(-1);
  assert.equal(last?.line, 13);
  assert.equal(v(last, 'lo'), '6');
});

test('h-index: h = 3 works, h = 4 fails with only three papers at 4 or more: return 3', () => {
  const fs = run('h-index');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 5).map((fr) => [v(fr, 'mid'), v(fr, 'count')]),
    [
      ['3', '4'],
      ['5', '3'],
      ['4', '3'],
    ],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(v(last, 'lo'), '3');
});

test('search-a-2d-matrix: mid 8 lands on 23 at the start of row 2, 26 is found at mid 9: true', () => {
  const fs = run('search-a-2d-matrix');
  assert.deepEqual(on(fs, 6, 'value'), ['15', '23', '30', '26']);
  const wrap = fs.find((fr) => fr.line === 6 && v(fr, 'mid') === '8');
  assert.match(wrap?.cap.en ?? '', /row 2, column 0, the start of the next row/);
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'mid'), '9');
});

test('find-peak-element: the first step goes left and drops the half with the peak 8, the run returns 2', () => {
  const fs = run('find-peak-element');
  const firstMove = fs.find((fr) => fr.line === 6 || fr.line === 8);
  assert.equal(firstMove?.line, 8, 'downhill first');
  assert.equal(v(firstMove, 'hi'), '3');
  assert.match(firstMove?.cap.en ?? '', /dropped half has a peak too, 8/);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'lo'), '2');
});

test('find-first-and-last-position-of-element-in-sorted-array: the first 3 found does not stop either search: [1, 5]', () => {
  const fs = run('find-first-and-last-position-of-element-in-sorted-array');
  // Every match goes on to the next line instead of returning.
  for (const line of [7, 14]) {
    const i = fs.findIndex((fr) => fr.line === line);
    assert.equal(fs[i + 1]?.line, line + 1);
  }
  assert.deepEqual([...new Set(fs.map((fr) => v(fr, 'first')))], ['-1', '3', '1']);
  assert.deepEqual([...new Set(fs.map((fr) => v(fr, 'last')))], ['-1', '3', '5']);
  const last = fs.at(-1);
  assert.equal(last?.line, 16);
  assert.equal(lines(fs).filter((l) => l === 16).length, 1);
});

test('median-of-two-sorted-arrays: the cut in a goes 2 (too few), 4 (too many), 3: the median is 9', () => {
  const fs = run('median-of-two-sorted-arrays');
  assert.deepEqual(on(fs, 5, 'i'), ['2', '4', '3']);
  assert.deepEqual(on(fs, 6, 'j'), ['4', '2', '3']);
  assert.ok(lines(fs).includes(10) && lines(fs).includes(8), 'the cut moves both ways');
  const last = fs.at(-1);
  assert.equal(last?.line, 14);
  assert.equal(v(last, 'leftMax'), '9');
});
