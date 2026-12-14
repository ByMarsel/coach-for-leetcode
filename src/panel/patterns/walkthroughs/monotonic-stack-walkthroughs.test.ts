// What each monotonic stack walkthrough has to show on its run, beyond the checks every walkthrough shares.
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

test('next-greater-element-i: 7 answers 3 and then the 4 under it, 7 itself is not in the map: [7, -1, 5]', () => {
  const fs = run('next-greater-element-i');
  const sets = fs.filter((fr) => fr.line === 5).map((fr) => [v(fr, 'x'), v(fr, 'greater')]);
  assert.deepEqual(sets, [
    ['3', '{1: 3}'],
    ['7', '{1: 3, 3: 7}'],
    ['7', '{1: 3, 3: 7, 4: 7}'],
    ['5', '{1: 3, 3: 7, 4: 7, 2: 5}'],
  ]);
  const four = fs.find((fr) => fr.line === 5 && /greater\[4\] = 7/.test(fr.cap.en));
  assert.match(four?.cap.en ?? '', /waited through 1 and 3/);
  // nums2 is done with 7 and 5 still waiting; the lookup of 7 misses and appends -1.
  assert.equal(v(fs.find((fr) => fr.line === 7), 'stack'), '[7, 5]');
  const miss = fs.find((fr) => fr.line === 10 && v(fr, 'y') === '7');
  assert.equal(v(miss, 'answer'), '[7, -1]');
  assert.match(miss?.cap.en ?? '', /7 is not in greater/);
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'answer'), '[7, -1, 5]');
  // Only the miss runs the else line.
  assert.deepEqual(fs.filter((fr) => fr.line === 10).map((fr) => v(fr, 'y')), ['7']);
});

test('daily-temperatures: the equal 61 does not pop, then 66 answers four days at once: [4, 3, 2, 1, 0, 1, 0]', () => {
  const fs = run('daily-temperatures');
  const equal = fs.find((fr) => fr.line === 4 && v(fr, 'day') === '2');
  assert.match(equal?.cap.en ?? '', /61 = 61: the same is not warmer/);
  assert.equal(v(fs.find((fr) => fr.line === 7 && v(fr, 'day') === '2'), 'stack'), '[0, 1, 2]');
  const waits = fs.filter((fr) => fr.line === 6 && v(fr, 'day') === '4').map((fr) => [v(fr, 'prev'), v(fr, 'wait')]);
  assert.deepEqual(waits, [
    ['3', '[0, 0, 0, 1, 0, 0, 0]'],
    ['2', '[0, 0, 2, 1, 0, 0, 0]'],
    ['1', '[0, 3, 2, 1, 0, 0, 0]'],
    ['0', '[4, 3, 2, 1, 0, 0, 0]'],
  ]);
  assert.ok(fs.some((fr) => fr.line === 4 && /day 4 answered all 4 waiting days at once/.test(fr.cap.en)));
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'stack'), '[4, 6]');
  assert.equal(v(last, 'wait'), '[4, 3, 2, 1, 0, 1, 0]');
});

test('next-greater-element-ii: the second lap pushes nothing, and index 0 answers 3 and 5 from behind: [-1, 5, 6, 3, 6]', () => {
  const fs = run('next-greater-element-ii');
  assert.equal(fs.filter((fr) => fr.line === 9).length, 5, 'each index is pushed once, on the first lap');
  const pops = fs.filter((fr) => fr.line === 7).map((fr) => [v(fr, 'i'), v(fr, 'j'), v(fr, 'answer')]);
  assert.deepEqual(pops, [
    ['2', '2', '[-1, 5, -1, -1, -1]'],
    ['4', '4', '[-1, 5, -1, 3, -1]'],
    ['5', '0', '[-1, 5, -1, 3, 6]'],
    ['5', '0', '[-1, 5, 6, 3, 6]'],
  ]);
  // On the second lap j comes back to 0: the 6 there meets itself on the stack and does not pop it.
  const self = fs.find((fr) => fr.line === 6 && v(fr, 'i') === '5' && /itself/.test(fr.cap.en));
  assert.equal(v(self, 'stack'), '[0]');
  assert.equal(fs.at(-1)?.view.lap, null);
  assert.ok(fs.filter((fr) => fr.line === 8 && Number(v(fr, 'i')) >= 5).every((fr) => fr.view.lap === 2));
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(v(last, 'answer'), '[-1, 5, 6, 3, 6]');
});

test('online-stock-span: the equal 4 takes in (4, 2), and 9 takes in (4, 3), three days at once: 1, 1, 2, 3, 1, 6', () => {
  const fs = run('online-stock-span');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 8).map((fr) => v(fr, 'span')),
    ['1', '1', '2', '3', '1', '6'],
  );
  assert.deepEqual(
    fs.filter((fr) => fr.line === 7).map((fr) => v(fr, 'stack')),
    ['[(7, 1)]', '[(7, 1), (3, 1)]', '[(7, 1), (4, 2)]', '[(7, 1), (4, 3)]', '[(7, 1), (4, 3), (2, 1)]', '[(9, 6)]'],
  );
  const equal = fs.find((fr) => fr.line === 5 && /^4 = 4/.test(fr.cap.en));
  assert.equal(v(equal, 'stack'), '[(7, 1), (4, 2)]');
  const three = fs.find((fr) => fr.line === 6 && v(fr, 'price') === '9' && v(fr, 'span') === '5');
  assert.match(three?.cap.en ?? '', /span = 2 \+ 3 = 5: 3 days at once/);
  // Days 1–3 light up together as the pair (4, 3) is checked.
  const checked = fs.find((fr) => fr.line === 5 && v(fr, 'price') === '9' && /^4 < 9/.test(fr.cap.en));
  assert.deepEqual(
    checked?.view.days.map(([, st]: [unknown, string]) => st),
    ['fr', 'alt', 'alt', 'alt', 'done', 'cur'],
  );
  assert.equal(fs.at(-1)?.line, 8);
});

test('largest-rectangle-in-histogram: the 3 reaches back over the popped 5 and 6, 3 × 4 = 12, and h = 0 pops the rest', () => {
  const fs = run('largest-rectangle-in-histogram');
  const areas = fs.filter((fr) => fr.line === 8).map((fr) => [v(fr, 'bar'), v(fr, 'left'), v(fr, 'i'), v(fr, 'area')]);
  assert.deepEqual(areas, [
    ['2', '2', '3', '6'],
    ['1', '1', '3', '10'],
    ['4', '4', '5', '4'],
    ['3', '1', '5', '12'],
    ['0', '0', '5', '10'],
    ['5', '0', '6', '6'],
  ]);
  const key = fs.find((fr) => fr.line === 7 && v(fr, 'bar') === '3');
  assert.match(key?.cap.en ?? '', /back over bars 1–2, taller and popped before/);
  assert.deepEqual(fs.find((fr) => fr.line === 8 && v(fr, 'bar') === '3')?.view.measured, { left: 1, right: 4, height: 3, area: 12 });
  // The step past the end has h = 0 and pops the last bar.
  const past = fs.find((fr) => fr.line === 4 && v(fr, 'i') === '6');
  assert.equal(v(past, 'h'), '0');
  assert.equal(v(past, 'stack'), '[5]');
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'best'), '12');
  assert.deepEqual(last?.view.best, { left: 1, right: 4, height: 3 });
});
