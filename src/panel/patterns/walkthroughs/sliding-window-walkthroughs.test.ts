// What each sliding window walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { PRACTICE } from '../problems.ts';
import { WALKTHROUGHS } from './index.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];
// The furthest index right reaches in the run; '–' before the loop starts.
const furthest = (fs: Frame<any>[]): number => Math.max(...fs.map((fr) => Number(v(fr, 'right')?.replace('–', '-1') ?? -1)));
// The values a variable takes, in the order they first appear.
const distinct = (xs: (string | undefined)[]): (string | undefined)[] => [...new Set(xs)];

test('sliding window: every problem on the card has a walkthrough, in the order of problems.ts', () => {
  const slugs = PRACTICE.filter((pr) => pr.pattern === 'sliding-window').map((pr) => pr.slug);
  assert.equal(slugs.length, 8);
  assert.deepEqual(
    WALKTHROUGHS.filter((w) => w.pattern === 'sliding-window').map((w) => w.slug),
    slugs,
  );
});

test('maximum-average-subarray-i: best goes -∞ → 14 → 16 at right = 5, then 5 does not beat it; 16 / 4 = 4 only at the return', () => {
  const fs = run('maximum-average-subarray-i');
  assert.deepEqual(distinct(fs.map((fr) => v(fr, 'best'))), ['–', '-∞', '14', '16']);
  const raised = fs.find((fr) => fr.line === 8 && v(fr, 'best') === '16');
  assert.equal(v(raised, 'right'), '5');
  assert.equal(v(raised, 'sum'), '16');
  // The window [4, 8, -2, 6] reaches 16 by taking away a negative number: 13 - (-3).
  const taken = fs.find((fr) => fr.line === 6 && v(fr, 'right') === '5');
  assert.match(taken?.cap.en ?? '', /13 - \(-3\) = 16/);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(last?.view.answer, 4);
  assert.deepEqual(
    last?.view.states.flatMap((s: string, k: number) => (s === 'done' ? [k] : [])),
    [2, 3, 4, 5],
  );
  // Nothing is divided before the end: the only "/ k" is on the return.
  assert.ok(fs.slice(0, -1).every((fr) => !/ \/ 4 /.test(fr.cap.en)));
});

test('find-the-index-of-the-first-occurrence-in-a-string: "cbb" sums to 7 like "bad", the letter check rejects it, "bad" at 3 is returned', () => {
  const fs = run('find-the-index-of-the-first-occurrence-in-a-string');
  const sums = fs.filter((fr) => fr.line === 8 && v(fr, 'right') !== '0' && v(fr, 'right') !== '1').map((fr) => v(fr, 'sum'));
  assert.deepEqual(sums, ['10', '7', '5', '7']);
  // Letters are compared only where the sum is 7: twice.
  const compared = fs.filter((fr) => fr.line === 10);
  assert.equal(compared.length, 2);
  assert.equal(v(compared[0], 'start'), '1');
  assert.match(compared[0]?.cap.en ?? '', /false alarm/);
  assert.equal(fs[fs.indexOf(compared[0]!) + 1]?.line, 4, 'the false alarm does not return');
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(last?.view.answer, 3);
  // "f" and "g" after the needle are never read.
  assert.equal(furthest(fs), 5);
});

test('longest-substring-without-repeating-characters: left jumps from 0 to 2 on the second "b"; the old "a" at 0 is outside the window and left stays', () => {
  const fs = run('longest-substring-without-repeating-characters');
  const jumps = fs.filter((fr) => fr.line === 7);
  assert.equal(jumps.length, 1);
  assert.equal(v(jumps[0], 'left'), '2');
  assert.equal(v(jumps[0], 'c'), 'b');
  const stale = fs.find((fr) => fr.line === 6 && fr.view.stale);
  assert.ok(stale, 'no step with a letter seen before left');
  assert.equal(v(stale, 'c'), 'a');
  assert.equal(v(stale, 'left'), '2');
  assert.match(v(stale, 'last') ?? '', /a: 0/);
  // Not a repeat: the next step stores "a", left does not move.
  const next = fs[fs.indexOf(stale!) + 1];
  assert.equal(next?.line, 8);
  assert.equal(v(next, 'left'), '2');
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(v(last, 'best'), '5');
  assert.deepEqual(
    last?.view.states.flatMap((s: string, k: number) => (s === 'done' ? [k] : [])),
    [2, 3, 4, 5, 6],
  );
});

test('minimum-size-subarray-sum: the 6 at index 4 lets the window shrink three times, [6, 5] hits 11 exactly, return 2', () => {
  const fs = run('minimum-size-subarray-sum');
  const shrinks = (r: string): number => fs.filter((fr) => fr.line === 9 && v(fr, 'right') === r).length;
  assert.equal(shrinks('4'), 3);
  assert.equal(shrinks('5'), 2);
  assert.deepEqual(distinct(fs.map((fr) => v(fr, 'best'))), ['–', '∞', '5', '4', '3', '2']);
  const two = fs.find((fr) => fr.line === 7 && v(fr, 'best') === '2');
  assert.equal(v(two, 'sum'), '11', 'the shortest window sums to the target exactly');
  assert.equal(v(two, 'left'), '4');
  const last = fs.at(-1);
  assert.equal(last?.line, 12);
  assert.equal(last?.view.answer, 2);
  assert.ok(!fs.some((fr) => fr.line === 11), 'a window was found, so the run never returns 0');
});

test('longest-repeating-character-replacement: "C" comes in, dropping a "B" lowers the largest count, so an "A" has to go too; return 4', () => {
  const fs = run('longest-repeating-character-replacement');
  const drops = fs.filter((fr) => fr.line === 7 && v(fr, 'right') === '5');
  assert.equal(drops.length, 2);
  assert.match(drops[0]?.cap.en ?? '', /Drop "B".*falls too, from 3 to 2/);
  assert.match(drops[1]?.cap.en ?? '', /Drop "A"/);
  assert.deepEqual(distinct(fs.map((fr) => v(fr, 'best'))), ['–', '0', '1', '2', '3', '4']);
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(v(last, 'best'), '4');
  assert.match(last?.cap.en ?? '', /"BABB" and it becomes "BBBB"/);
});

test('permutation-in-string: "toll" and "llot" have the letters of "loot" in the wrong counts, "loto" at 3 brings need to 0', () => {
  const fs = run('permutation-in-string');
  const near = fs.filter((fr) => fr.line === 7 && /same letters as s1, but not as many/.test(fr.cap.en));
  assert.deepEqual(
    near.map((fr) => v(fr, 'right')),
    ['3', '5'],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(last?.view.answer, true);
  assert.equal(v(last, 'need'), '{l: 0, o: 0, t: 0}');
  assert.deepEqual(
    last?.view.states.flatMap((s: string, k: number) => (s === 'done' ? [k] : [])),
    [3, 4, 5, 6],
  );
  // The last two letters of s2 are never read.
  assert.equal(furthest(fs), 6);
});

test('minimum-window-substring: dropping the first "a" keeps missing at 0 because a spare "a" is inside; best goes "baxc" → "cab"', () => {
  const fs = run('minimum-window-substring');
  const spare = fs.find((fr) => fr.line === 13 && /another "a" is still inside/.test(fr.cap.en));
  assert.ok(spare, 'no step where a spare keeps the window covering t');
  assert.equal(v(spare, 'missing'), '0');
  assert.equal(fs[fs.indexOf(spare!) + 1]?.line, 15, 'missing does not grow on a spare');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 11).map((fr) => v(fr, 'best')),
    ['"baxc"', '"cab"'],
  );
  // "axcab" covers t too, but it is longer than "baxc".
  assert.ok(fs.some((fr) => fr.line === 10 && /Length 5 is not less than 4/.test(fr.cap.en)));
  const last = fs.at(-1);
  assert.equal(last?.line, 16);
  assert.equal(v(last, 'best'), '"cab"');
});

test('substring-with-concatenation-of-all-words: the pass from 0 finds 6, only the pass from 1 finds 1: [6, 1]', () => {
  const fs = run('substring-with-concatenation-of-all-words');
  const adds = fs.filter((fr) => fr.line === 15);
  assert.deepEqual(
    adds.map((fr) => [v(fr, 'offset'), v(fr, 'found')]),
    [
      ['0', '[6]'],
      ['1', '[6, 1]'],
    ],
  );
  // The pass from 0 cuts words only at even indices, so it never sees "to" at 1.
  const cut = (o: string): string[] => fs.filter((fr) => fr.line === 8 && v(fr, 'offset') === o).map((fr) => v(fr, 'right') ?? '');
  assert.deepEqual(cut('0'), ['0', '2', '4', '6', '8']);
  assert.deepEqual(cut('1'), ['1', '3', '5', '7']);
  const last = fs.at(-1);
  assert.equal(last?.line, 16);
  assert.deepEqual(last?.view.found, [6, 1]);
});
