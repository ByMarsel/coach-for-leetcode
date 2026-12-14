// What each greedy walkthrough has to show on its run, beyond the checks every walkthrough shares.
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

test("greedy walkthroughs are in the registry in the card's order of problems", () => {
  const slugs = WALKTHROUGHS.map((w) => w.slug);
  const at = slugs.indexOf('jump-game');
  assert.deepEqual(slugs.slice(at, at + 7), [
    'jump-game',
    'jump-game-ii',
    'best-time-to-buy-and-sell-stock-ii',
    'gas-station',
    'partition-labels',
    'integer-to-roman',
    'candy',
  ]);
});

test('jump-game: the zeros at 3 and 4 are walked over with reach 5, and the run stops before looking at 6 and 7', () => {
  const fs = run('jump-game');
  const zeros = fs.filter((fr) => fr.line === 6 && /dead end/.test(fr.cap.en));
  assert.deepEqual(
    zeros.map((fr) => [v(fr, 'i'), v(fr, 'reach')]),
    [
      ['3', '5'],
      ['4', '5'],
    ],
  );
  assert.ok(!fs.some((fr) => Number(v(fr, 'i')) > 5), 'indices after 5 are looked at');
  assert.equal(fs.at(-1)?.line, 8);
  assert.match(fs.at(-1)?.cap.en ?? '', /without looking at indices 6\.\.7/);
});

test('jump-game-ii: at i = 2 the second jump takes off from index 1, and the answer is 3', () => {
  const fs = run('jump-game-ii');
  const second = fs.find((fr) => fr.line === 8 && v(fr, 'jumps') === '2');
  assert.equal(v(second, 'i'), '2');
  assert.equal(v(second, 'end'), '5');
  assert.deepEqual(second?.view.jump, { from: 1, to: 5, kind: 'alt' });
  assert.match(second?.cap.en ?? '', /from index 1, not from i = 2/);
  // The loop never reaches the last index, so no extra jump is counted from it.
  assert.ok(!fs.some((fr) => v(fr, 'i') === '7'));
  assert.equal(v(fs.at(-1), 'jumps'), '3');
});

test('best-time-to-buy-and-sell-stock-ii: the climb 2 → 4 → 7 is two rises that add up to 7 − 2, drops are skipped', () => {
  const fs = run('best-time-to-buy-and-sell-stock-ii');
  const added = fs.filter((fr) => fr.line === 5).map((fr) => v(fr, 'rise'));
  assert.deepEqual(added, ['2', '3', '5']);
  const climb = fs.find((fr) => fr.line === 5 && v(fr, 'i') === '3');
  assert.match(climb?.cap.en ?? '', /7 − 2 = 5/);
  assert.match(climb?.cap.en ?? '', /buying back on day 2 changes nothing/);
  assert.deepEqual(climb?.view.gained, [2, 3]);
  assert.equal(v(fs.at(-1), 'profit'), '10');
});

test('gas-station: the tank goes below zero at 2, ruling out 0, 1 and 2 at once; 3 is the only start tried after', () => {
  const fs = run('gas-station');
  const resets = fs.filter((fr) => fr.line === 9);
  assert.equal(resets.length, 1);
  const reset = resets[0];
  assert.equal(v(reset, 'i'), '2');
  assert.equal(v(reset, 'start'), '3');
  assert.deepEqual(reset?.view.gains.slice(0, 3), ['out', 'out', 'out']);
  assert.match(reset?.cap.en ?? '', /Stations 0, 1, 2 are ruled out at once/);
  assert.equal(v(fs.at(-1), 'start'), '3');
  assert.equal(v(fs.at(-1), 'total'), '1');
});

test('partition-labels: "b" at 2 pushes end from 3 to 5, and the parts are cut at 5, 10 and 11', () => {
  const fs = run('partition-labels');
  const pushed = fs.find((fr) => fr.line === 6 && v(fr, 'i') === '2');
  assert.equal(v(pushed, 'end'), '5');
  assert.deepEqual(pushed?.view.arc, [2, 5]);
  assert.match(pushed?.cap.en ?? '', /cannot end at 3/);
  assert.deepEqual(fs.at(-1)?.view.cuts, [5, 10, 11]);
  assert.equal(v(fs.at(-1), 'sizes'), '[6, 5, 1]');
});

test('integer-to-roman: 394 skips CD and takes C three times, 94 is XC in one piece', () => {
  const fs = run('integer-to-roman');
  const written = fs.filter((fr) => fr.line === 4).map((fr) => v(fr, 'symbol'));
  assert.deepEqual(written, ['M', 'M', 'D', 'C', 'C', 'C', 'XC', 'IV']);
  assert.match(fs.find((fr) => fr.line === 3 && v(fr, 'symbol') === 'CD')?.cap.en ?? '', /CD does not fit/);
  assert.equal(v(fs.at(-1), 'out'), '"MMDCCCXCIV"');
});

test('candy: the right pass raises the peak 5 from 2 to 3, and leaves 4 at 2', () => {
  const fs = run('candy');
  const peak = fs.find((fr) => fr.line === 8 && v(fr, 'i') === '3');
  assert.equal(v(peak, 'candies'), '[1, 2, 1, 3, 2, 1, 1, 2]');
  assert.equal(peak?.view.changed, 3);
  assert.match(peak?.cap.en ?? '', /The left pass gave 2/);
  const kept = fs.find((fr) => fr.line === 8 && v(fr, 'i') === '1');
  assert.equal(v(kept, 'candies'), '[1, 2, 1, 3, 2, 1, 1, 2]');
  assert.equal(kept?.view.changed, null);
  assert.equal(fs.at(-1)?.view.sum, 13);
});
