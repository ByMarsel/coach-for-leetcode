// What each of the smaller hash map walkthroughs has to show on its run, beyond the checks every walkthrough shares.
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

test('two-sum: the 5 at index 0 does not find itself, the 5 at index 4 finds it: [0, 4]', () => {
  const fs = run('two-sum');
  const first = fs.find((fr) => fr.line === 4 && v(fr, 'i') === '0');
  assert.equal(v(first, 'need'), '5');
  assert.equal(v(first, 'seen'), '{}', 'the map is still empty when 5 looks for 5');
  // The lookup at i = 0 fails, so the next step stores 5 instead of returning.
  assert.equal(fs[fs.indexOf(first!) + 1]?.line, 6);
  const last = fs.at(-1);
  assert.equal(last?.line, 5);
  assert.equal(v(last, 'i'), '4');
  assert.deepEqual(
    last?.view.states.flatMap((s: string, k: number) => (s === 'done' ? [k] : [])),
    [0, 4],
  );
});

test('contains-duplicate: stops on the second 9 at index 4 with true, the 2 after it is never read', () => {
  const fs = run('contains-duplicate');
  const last = fs.at(-1);
  assert.equal(last?.line, 4);
  assert.equal(v(last, 'x'), '9');
  assert.equal(last?.view.i, 4);
  assert.ok(!fs.some((fr) => v(fr, 'x') === '2'));
});

test('valid-anagram: the lengths are checked first, every count ends at 0, true', () => {
  const fs = run('valid-anagram');
  assert.equal(fs[0]?.line, 1);
  assert.equal(fs[1]?.line, 3, 'equal lengths go on past the early return');
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(last?.view.result, true);
  const counts: [string, number][] = last?.view.count.map(([k, n]: [string, number]) => [k, n]) ?? [];
  assert.ok(counts.length > 0 && counts.every(([, n]) => n === 0), JSON.stringify(counts));
  assert.ok(!lines(fs).includes(9), 'no count goes below 0');
});

test('majority-element: returns 3 on index 5, the count goes over 7 / 2 there, the last number is never read', () => {
  const fs = run('majority-element');
  const last = fs.at(-1);
  assert.equal(last?.line, 5);
  assert.equal(v(last, 'x'), '3');
  assert.equal(last?.view.i, 5);
  assert.match(v(last, 'count') ?? '', /3: 4/);
  assert.equal(fs.filter((fr) => fr.line === 2).length, 6, 'six numbers read out of seven');
});

test('ransom-note: the magazine is counted first, the note never goes below 0, l ends at 0, true', () => {
  const fs = run('ransom-note');
  const firstNote = lines(fs).indexOf(4);
  assert.ok(firstNote > 0);
  assert.ok(!lines(fs).slice(0, firstNote).some((l) => l === 5), 'the note spends nothing before the magazine is counted');
  assert.ok(!lines(fs).includes(7), 'no count goes below 0');
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(last?.view.result, true);
  assert.match(v(last, 'count') ?? '', /l: 0/);
});

test('isomorphic-strings: n at index 3 passes toT and clashes in toS, false', () => {
  const fs = run('isomorphic-strings');
  const last = fs.at(-1);
  assert.equal(last?.line, 8, 'the return under the toS check');
  assert.equal(v(last, 'i'), '3');
  assert.equal(v(last, 'a'), 'n');
  assert.equal(v(last, 'b'), 'l');
  assert.match(v(last, 'toS') ?? '', /l: s/);
  // The toT check on n holds no clash: the run goes on to the toS check.
  const checkT = fs.findLastIndex((fr) => fr.line === 5);
  assert.equal(fs[checkT + 1]?.line, 7);
  assert.ok(!lines(fs).includes(6), 'toT never clashes');
});

test('word-pattern: the counts are checked first, the third and fourth words find their pairs already there, true', () => {
  const fs = run('word-pattern');
  assert.equal(fs[1]?.line, 2);
  assert.equal(fs[2]?.line, 4, 'four words and four letters go on past the early return');
  for (const i of ['2', '3']) {
    const steps = fs.filter((fr) => v(fr, 'i') === i && (fr.line === 8 || fr.line === 10));
    assert.equal(steps.length, 2);
    for (const fr of steps) assert.match(fr.cap.en, /already .* it agrees/);
  }
  const last = fs.at(-1);
  assert.equal(last?.line, 13);
  assert.equal(v(last, 'toWord'), '{a: tick, b: tock}');
  assert.equal(v(last, 'toLetter'), '{tick: a, tock: b}');
});

test('contains-duplicate-ii: 7 and 9 are too far and move on, 4 is 2 apart: true', () => {
  const fs = run('contains-duplicate-ii');
  // The repeats measured on the check line: the 7 at 3, the 9 at 5, the 4 at 6.
  const measured = fs.filter((fr) => fr.line === 4 && fr.view.gap).map((fr) => [v(fr, 'x'), fr.view.i, fr.view.gap.from, fr.view.gap.near]);
  assert.deepEqual(measured, [
    ['7', 3, 0, false],
    ['9', 5, 2, false],
    ['4', 6, 4, true],
  ]);
  // A far repeat moves its index on.
  const moved = fs.find((fr) => fr.line === 6 && v(fr, 'x') === '7' && v(fr, 'i') === '3');
  assert.match(v(moved, 'last') ?? '', /7: 3/);
  const last = fs.at(-1);
  assert.equal(last?.line, 5);
});

test('longest-consecutive-sequence: 4, 21, 2 and 3 are skipped, best grows 2 → 4 and 15 does not change it', () => {
  const fs = run('longest-consecutive-sequence');
  const skipped = fs.filter((fr) => fr.line === 5).map((fr) => v(fr, 'x'));
  assert.deepEqual(skipped, ['4', '21', '2', '3']);
  const bests = [...new Set(fs.map((fr) => v(fr, 'best')).filter((b) => b !== '–'))];
  assert.deepEqual(bests, ['0', '2', '4']);
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(v(last, 'best'), '4');
  const from15 = fs.filter((fr) => v(fr, 'x') === '15' && fr.line === 9);
  assert.equal(from15.length, 1);
  assert.equal(v(from15[0], 'length'), '1');
});
