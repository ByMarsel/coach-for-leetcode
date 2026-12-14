// What each dynamic programming walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyWalkthrough, Frame } from '../core.ts';
import climbingStairs from './climbing-stairs.ts';
import houseRobber from './house-robber.ts';
import coinChange from './coin-change.ts';
import longestIncreasingSubsequence from './longest-increasing-subsequence.ts';
import wordBreak from './word-break.ts';
import bestTimeToBuyAndSellStock from './best-time-to-buy-and-sell-stock.ts';
import maximumSubarray from './maximum-subarray.ts';
import maximumSumCircularSubarray from './maximum-sum-circular-subarray.ts';
import uniquePaths from './unique-paths.ts';
import uniquePathsII from './unique-paths-ii.ts';
import minimumPathSum from './minimum-path-sum.ts';
import triangle from './triangle.ts';
import maximalSquare from './maximal-square.ts';
import lcs, { bruteForce as lcsBrute } from './longest-common-subsequence.ts';
import interleave, { bruteForce as weaveBrute, greedy } from './interleaving-string.ts';
import editDistance, { bruteForce as editBrute } from './edit-distance.ts';
import stockIII from './best-time-to-buy-and-sell-stock-iii.ts';
import stockIV from './best-time-to-buy-and-sell-stock-iv.ts';

const run = (w: AnyWalkthrough): Frame<any>[] => w.frames();
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];
// A step of a 2D-table run at cell (r, c), and of a two-strings run at the prefixes (i, j).
const cellAt = (w: AnyWalkthrough, line: number, r: number, c: number): Frame<any> | undefined =>
  w.frames().find((fr) => fr.line === line && v(fr, 'r') === String(r) && v(fr, 'c') === String(c));
const pairAt = (fs: Frame<any>[], line: number, i: number, j: number): Frame<any> | undefined =>
  fs.find((fr) => fr.line === line && v(fr, 'i') === String(i) && v(fr, 'j') === String(j));

test('climbing-stairs: ways[0] = 1 for the ground is what the 2-step to step 2 counts; 13 ways to step 6', () => {
  const fs = run(climbingStairs);
  assert.equal(fs[1]?.line, 2);
  assert.match(v(fs[1], 'ways') ?? '', /^\[1, –/);
  const jump = fs.find((fr) => fr.line === 6 && v(fr, 'i') === '2');
  assert.equal(v(jump, 'two'), '1');
  assert.deepEqual(jump?.view.arrows, [[0, 'alt']]);
  assert.match(jump?.cap.en ?? '', /ground/);
  const two = fs.find((fr) => fr.line === 7 && v(fr, 'i') === '2');
  assert.match(two?.cap.en ?? '', /ways\[2\] = 1 \+ 1 = 2/);
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'ways'), '[1, 1, 2, 3, 5, 8, 13]');
});

test('house-robber: house 4 is skipped, 13 beats 7 + 4 = 11; houses 0, 3 and 5 give 16', () => {
  const fs = run(houseRobber);
  const decided = fs.filter((fr) => fr.line === 7);
  // Skipping wins twice: at house 1 (the 6 next door) and at house 4 (the 7 next door).
  const skips = decided.filter((fr) => /skip wins/.test(fr.cap.en)).map((fr) => v(fr, 'i'));
  assert.deepEqual(skips, ['2', '5']);
  const key = decided.find((fr) => v(fr, 'i') === '5');
  assert.deepEqual([v(key, 'skip'), v(key, 'take')], ['13', '11']);
  assert.equal(key?.view.house[4], 'out');
  assert.deepEqual(key?.view.arrows, [[4, 'alt'], [3, 'out']]);
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'best'), '[0, 6, 6, 7, 13, 13, 16]');
  assert.deepEqual(last?.view.house.flatMap((st: string, k: number) => (st === 'done' ? [k] : [])), [0, 3, 5]);
});

test('coin-change: at 10 the largest coin 6 leaves 4, which stays ∞; 5 + 5 pays it with 2 coins, and 7 is never payable', () => {
  const fs = run(coinChange);
  const trap = fs.find((fr) => fr.line === 6 && v(fr, 'a') === '10' && v(fr, 'c') === '6');
  assert.ok(trap, 'coin 6 is tried at 10');
  assert.match(v(trap, 'dp') ?? '', /^\[0, ∞, ∞, 1, ∞, /, 'dp[4] is ∞');
  assert.deepEqual(trap?.view.arrows, [[4, 'out']]);
  assert.match(trap?.cap.en ?? '', /dead end/);
  // The coin 5 already gave 2 one step before, and the 6 does not change it.
  const five = fs[fs.indexOf(trap!) - 1];
  assert.deepEqual([v(five, 'c'), (v(five, 'dp') ?? '').split(', ').at(-1)], ['5', '2]']);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'dp'), '[0, ∞, ∞, 1, ∞, 1, 1, ∞, 2, 2, 2]');
  assert.deepEqual(last?.view.path, [10, 5, 0]);
  assert.match(last?.cap.en ?? '', /6 \+ 3 and is stuck with 1 left/);
});

test('longest-increasing-subsequence: 6 grows from the 5 two places back, not the 2 beside it; the answer is not the last cell', () => {
  const fs = run(longestIncreasingSubsequence);
  const grow = fs.find((fr) => fr.line === 5 && v(fr, 'i') === '4' && v(fr, 'j') === '2');
  assert.equal(v(grow, 'lis'), '[1, 2, 2, 1, 3, 1, 1]');
  const near = fs[fs.indexOf(grow!) + 1];
  assert.deepEqual([v(near, 'i'), v(near, 'j'), near?.line], ['4', '3', 5]);
  assert.equal(v(near, 'lis'), v(grow, 'lis'), 'the 2 right before 6 changes nothing');
  assert.match(near?.cap.en ?? '', /right before 6/);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(v(last, 'lis'), '[1, 2, 2, 1, 3, 4, 2]');
  assert.deepEqual(last?.view.chain, [0, 2, 4, 5]);
});

test('word-break: the split after sea is a dead end, ok[8] is reached only from ok[4] through hell', () => {
  const fs = run(wordBreak);
  const afterSea = fs.filter((fr) => v(fr, 'i') === '3');
  assert.ok(afterSea.some((fr) => fr.line === 3) && afterSea.filter((fr) => fr.line === 7).length === 3, 'every word is tried after sea');
  assert.ok(!afterSea.some((fr) => fr.line === 8), 'nothing fits after sea');
  assert.match(afterSea.at(-1)?.cap.en ?? '', /leads nowhere/);
  const marks = fs.filter((fr) => fr.line === 8).map((fr) => [v(fr, 'i'), v(fr, 'w')]);
  assert.deepEqual(marks, [
    ['0', 'sea'],
    ['0', 'seas'],
    ['4', 'hell'],
  ]);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'ok'), '[true, false, false, true, true, false, false, false, true]');
  assert.deepEqual(last?.view.path, [0, 4, 8]);
});

test('best-time-to-buy-and-sell-stock: low drops to 2 while best keeps 6, then selling at 9 beats it; 10 - 1 is not the answer', () => {
  const fs = run(bestTimeToBuyAndSellStock);
  const drop = fs.findIndex((fr) => fr.line === 6 && v(fr, 'low') === '2');
  assert.ok(drop > 0, 'low never becomes 2');
  assert.equal(v(fs[drop], 'best'), '6', 'the profit of 6 is already found when the price drops to 2');
  const beat = fs.findIndex((fr) => fr.line === 5 && v(fr, 'best') === '7');
  assert.ok(beat > drop, 'the record of 7 comes after the new low');
  assert.equal(v(fs[beat], 'i'), '4');
  // The later low of 1 changes nothing: best stays 7 to the end.
  const lowest = fs.findIndex((fr) => fr.line === 6 && v(fr, 'low') === '1');
  assert.ok(lowest > beat);
  for (const fr of fs.slice(lowest)) assert.equal(v(fr, 'best'), '7');
  const last = fs.at(-1);
  assert.equal(last?.line, 7);
  assert.deepEqual(
    last?.view.prices.flatMap((st: string, k: number) => (st === 'done' ? [k] : [])),
    [3, 4],
  );
  assert.match(last?.cap.en ?? '', /Not 10 - 1/);
});

test('maximum-subarray: at index 2 the run [3, -4] behind sums to -1 and is dropped; the answer is [2, -1, 5] = 6', () => {
  const fs = run(maximumSubarray);
  const check = fs.findIndex((fr) => fr.line === 4 && v(fr, 'i') === '2');
  assert.equal(v(fs[check], 'here'), '-1');
  assert.match(fs[check]?.cap.en ?? '', /\[3, -4\] behind sums to -1/);
  const fresh = fs[check + 1];
  assert.equal(fresh?.line, 5, 'a fresh start right after the check');
  assert.equal(v(fresh, 'here'), '2');
  assert.deepEqual(fresh?.view.nums.slice(0, 3), ['out', 'out', 'cur']);
  // A run behind with a sum of 0 or more is always kept: fresh starts only at 2 and 6.
  assert.deepEqual(
    fs.filter((fr) => fr.line === 5).map((fr) => v(fr, 'i')),
    ['2', '6'],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'best'), '6');
  assert.deepEqual(
    last?.view.nums.flatMap((st: string, k: number) => (st === 'done' ? [k] : [])),
    [2, 3, 4],
  );
});

test('maximum-sum-circular-subarray: the plain run gives 6, the ring minus [-2, -6] gives 11 past the end', () => {
  const fs = run(maximumSumCircularSubarray);
  const last = fs.at(-1);
  assert.equal(last?.line, 14);
  assert.deepEqual(['total', 'hi', 'lo'].map((k) => v(last, k)), ['3', '6', '-8']);
  assert.match(last?.cap.en ?? '', /max\(6, 11\) = 11/);
  // The kept run wraps: indices 3, 4, 5 and then 0; the cut-out run sits in the middle.
  assert.deepEqual(last?.view.nums, ['done', 'out', 'out', 'done', 'done', 'done']);
  // The all-negative guard is checked and passes, so `return hi` never runs.
  const guard = fs.at(-2);
  assert.equal(guard?.line, 12);
  assert.match(guard?.cap.en ?? '', /empty run/);
  assert.ok(!fs.some((fr) => fr.line === 13));
  // The smallest run is found at index 2 and never beaten after.
  const found = fs.findIndex((fr) => fr.line === 11 && v(fr, 'lo') === '-8');
  assert.equal(v(fs[found], 'i'), '2');
});

test('unique-paths: the edges fill with 1 first, the last cell adds 4 from above and 6 from the left, 10', () => {
  const fs = uniquePaths.frames();
  const firstInner = fs.findIndex((fr) => fr.line === 9);
  assert.deepEqual(fs[firstInner - 1]?.view.dp[0], [1, 1, 1, 1], 'the top row is all 1 before any inner cell');
  const last = cellAt(uniquePaths, 9, 2, 3);
  assert.deepEqual([v(last, 'up'), v(last, 'left')], ['4', '6']);
  assert.equal(last?.view.dp[2][3], 10);
  assert.ok(last?.view.above && last.view.beside, 'both arrows drawn');
  const end = fs.at(-1);
  assert.equal(end?.line, 10);
  assert.ok(end?.view.answer);
  assert.match(end?.cap.en ?? '', /10 paths/);
});

test('unique-paths-ii: (0, 3) has no rock but 0 paths; (2, 2) gets all its paths from above; 4', () => {
  const cut = cellAt(uniquePathsII, 11, 0, 3);
  assert.equal(cut?.view.dp[0][3], 0);
  assert.match(cut?.cap.en ?? '', /no path gets here/);
  const readRock = cellAt(uniquePathsII, 10, 0, 3);
  assert.match(readRock?.cap.en ?? '', /\(0, 2\) is a rock/);
  assert.equal(readRock?.view.beside, 'out', 'the arrow from the rock is dark');
  const behind = cellAt(uniquePathsII, 11, 2, 2);
  assert.deepEqual([v(behind, 'up'), v(behind, 'left')], ['2', '0']);
  assert.match(behind?.cap.en ?? '', /all of them from above/);
  assert.equal(uniquePathsII.frames().filter((fr) => fr.line === 5).length, 2, 'two rocks set to 0');
  const end = uniquePathsII.frames().at(-1);
  assert.equal(end?.line, 12);
  assert.equal(v(end, 'dp'), '[[1, 1, 0, 0], [1, 2, 2, 2], [1, 0, 2, 4]]');
});

test('minimum-path-sum: the cheap step right is not on the answer, the last cell takes 10 from the left, 12 against greedy 14', () => {
  const fs = minimumPathSum.frames();
  const lastCell = cellAt(minimumPathSum, 9, 2, 3);
  assert.deepEqual([v(lastCell, 'up'), v(lastCell, 'left')], ['12', '10']);
  assert.deepEqual([lastCell?.view.above, lastCell?.view.beside], ['out', 'alt']);
  assert.match(lastCell?.cap.en ?? '', /from the left is cheaper/);
  const end = fs.at(-1);
  assert.equal(end?.line, 10);
  assert.equal(end?.view.dp[2]?.[3], 12);
  assert.deepEqual(end?.view.path, [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [2, 2],
    [2, 3],
  ]);
  assert.match(end?.cap.en ?? '', /= 14$/);
  // The edges see ∞ on their missing side.
  assert.equal(v(cellAt(minimumPathSum, 7, 0, 1), 'up'), '∞');
});

test('triangle: from the bottom up, the cheap 1 of row 1 ends with 12 against 8; answer 10, greedy 17', () => {
  assert.equal(triangle.label?.en, 'From the bottom up');
  const fs = triangle.frames();
  assert.deepEqual(
    fs.filter((fr) => fr.line === 2).map((fr) => v(fr, 'r')),
    ['2', '1', '0'],
    'rows from the second last up to the top',
  );
  const trap = cellAt(triangle, 6, 1, 1);
  assert.equal(trap?.view.best[1][1], 12);
  assert.equal(trap?.view.best[1][0], 8);
  assert.match(trap?.cap.en ?? '', /cheap 1 has only dear cells below it/);
  const end = fs.at(-1);
  assert.equal(end?.line, 7);
  assert.equal(end?.view.best[0]?.[0], 10);
  assert.deepEqual(end?.view.path, [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ]);
  assert.match(end?.cap.en ?? '', /= 17$/);
});

test('maximal-square: at (2, 3) up = 1 holds the square to 2 although left is 3; the answer is 3 × 3 = 9', () => {
  const held = cellAt(maximalSquare, 8, 2, 3);
  assert.deepEqual([v(held, 'up'), v(held, 'left'), v(held, 'diag')], ['1', '3', '2']);
  assert.equal(held?.view.dp[2][3], 2);
  assert.deepEqual(held?.view.reads, [
    ['up', 'alt'],
    ['left', 'out'],
    ['diag', 'out'],
  ]);
  // Its three reads get a step each before it.
  const fs = maximalSquare.frames();
  const k = fs.findIndex((fr) => fr.line === 8 && v(fr, 'r') === '2' && v(fr, 'c') === '3');
  assert.deepEqual(
    fs.slice(k - 3, k).map((fr) => fr.line),
    [5, 6, 7],
  );
  assert.deepEqual(
    fs.filter((fr) => fr.line === 9).map((fr) => v(fr, 'side')),
    ['1', '2', '3'],
  );
  const end = fs.at(-1);
  assert.equal(end?.line, 10);
  assert.deepEqual(end?.view.square, [0, 0, 3]);
  assert.match(end?.cap.en ?? '', /= 9,/);
});

test('longest-common-subsequence: matches take the diagonal + 1, the last cell drops the p–p pair, "lum" = 3', () => {
  const fs = lcs.frames();
  assert.equal(lcsBrute('plum', 'lump'), 3);
  // l = l at (2, 1): the diagonal 0 plus one.
  const match = pairAt(fs, 6, 2, 1);
  assert.match(match?.cap.en ?? '', /dp\[2\]\[1\] = dp\[1\]\[0\] \+ 1 = 0 \+ 1 = 1/);
  assert.deepEqual(match?.view.reads, [['diag', 'alt']]);
  // p = p at (1, 4) is a real match worth 1 …
  assert.match(pairAt(fs, 6, 1, 4)?.cap.en ?? '', /= 1$/);
  // … but at the last cell m ≠ p, and the left (3, without p) beats above (2, with it).
  const lastCell = pairAt(fs, 8, 4, 4);
  assert.match(lastCell?.cap.en ?? '', /max\(2, 3\) = 3: better to drop p/);
  assert.deepEqual(lastCell?.view.reads, [['up', 'out'], ['left', 'alt']]);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'dp'), '[[0, 0, 0, 0, 0], [0, 0, 0, 0, 1], [0, 1, 1, 1, 1], [0, 1, 2, 2, 2], [0, 1, 2, 3, 3]]');
  assert.deepEqual(last?.view.keptA, [1, 2, 3]);
  assert.deepEqual(last?.view.keptB, [0, 1, 2]);
  assert.match(last?.cap.en ?? '', /"lum"/);
});

test('interleaving-string: the greedy start (1, 0) dead-ends at (1, 1); (1, 2) and (2, 2) are reached only from above', () => {
  const fs = interleave.frames();
  assert.equal(weaveBrute('ab', 'ac', 'acab'), true);
  assert.equal(greedy('ab', 'ac', 'acab'), false, 'taking from a first fails');
  const last = fs.at(-1);
  assert.equal(last?.line, 12);
  assert.deepEqual(last?.view.dp, [
    [true, true, true],
    [true, false, true],
    [false, false, true],
  ]);
  // (1, 0) is true: the greedy first step is allowed …
  assert.ok(pairAt(fs, 8, 1, 0));
  // … but (1, 1) is false from both sides, and no other cell continues it.
  assert.ok(!pairAt(fs, 8, 1, 1) && !pairAt(fs, 11, 1, 1));
  assert.match(pairAt(fs, 9, 1, 1)?.cap.en ?? '', /dp\[1\]\[1\] stays false.*stops here/);
  for (const [i, j] of [
    [1, 2],
    [2, 2],
  ] as const) {
    assert.ok(pairAt(fs, 8, i, j), `(${i}, ${j}) from above`);
    assert.match(pairAt(fs, 9, i, j)?.cap.en ?? '', /reached only from above/);
    assert.ok(!pairAt(fs, 11, i, j), `(${i}, ${j}) not from the left`);
  }
  assert.match(last?.cap.en ?? '', /a from b, c from b, a from a, b from a/);
});

test('edit-distance: p, a, n cost nothing on the diagonal, the last cell deletes s instead of replacing, 2 edits', () => {
  const fs = editDistance.frames();
  assert.equal(editBrute('pans', 'span'), 2);
  // Matches copy the diagonal for free.
  for (const [i, j] of [
    [1, 2],
    [2, 3],
    [3, 4],
  ] as const)
    assert.match(pairAt(fs, 7, i, j)?.cap.en ?? '', new RegExp(`^dp\\[${i}\\]\\[${j}\\] = dp\\[${i - 1}\\]\\[${j - 1}\\] = 1$`));
  // The last cell: delete (1) beats replace (2) and insert (3).
  const lastCell = pairAt(fs, 9, 4, 4);
  assert.match(lastCell?.cap.en ?? '', /min\(replace 2, delete 1, insert 3\) = 2: delete s, a replace would cost 3/);
  assert.deepEqual(lastCell?.view.reads, [['rep', 'out'], ['del', 'alt'], ['ins', 'out']]);
  const last = fs.at(-1);
  assert.equal(last?.line, 12);
  assert.equal(v(last, 'dp'), '[[0, 1, 2, 3, 4], [1, 1, 1, 2, 3], [2, 2, 2, 1, 2], [3, 3, 3, 2, 1], [4, 3, 4, 3, 2]]');
  assert.match(last?.cap.en ?? '', /insert s, delete s/);
  assert.deepEqual(last?.view.path, [
    [4, 4],
    [3, 4],
    [2, 3],
    [1, 2],
    [0, 1],
    [0, 0],
  ]);
});

test('best-time-to-buy-and-sell-stock-iii: buy2 is paid out of the profit of 2 → 6, and the pair beats the single trade 2 → 9', () => {
  const fs = stockIII.frames();
  // Day 2: the second share is bought at 3 with the profit 4 already in hand.
  const reinvest = fs.find((fr) => fr.line === 9 && v(fr, 'd') === '2');
  assert.equal(v(reinvest, 'buy2'), '1');
  assert.match(reinvest?.cap.en ?? '', /out of the profit 4 of 2 → 6/);
  assert.deepEqual(reinvest?.view.read, [1, 3], 'reads sell1 of the same day');
  // Day 3: one trade 2 → 9 is worth 7, two trades are worth 10.
  const pair = fs.find((fr) => fr.line === 10 && v(fr, 'd') === '3');
  assert.deepEqual([v(pair, 'sell1'), v(pair, 'sell2')], ['7', '10']);
  assert.match(pair?.cap.en ?? '', /2 → 6, 3 → 9, more than the best single trade so far, 2 → 9 = 7/);
  // Day 5: the best single trade plus the last rise is still less.
  const late = fs.find((fr) => fr.line === 10 && v(fr, 'd') === '5');
  assert.match(late?.cap.en ?? '', /2 → 9, 4 → 5 would give only 8/);
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'sell2'), '10');
  assert.deepEqual(last?.view.marks, [
    [0, 'buy'],
    [1, 'sell'],
    [2, 'buy'],
    [3, 'sell'],
  ]);
});

test('best-time-to-buy-and-sell-stock-iv: an inner loop over j, and k = 2 makes 1 → 9, 2 → 5 overtake 1 → 6, 4 → 9', () => {
  const fs = stockIV.frames();
  // Every day runs j = 1, then j = 2.
  assert.equal(fs.filter((fr) => fr.line === 3).length, 6);
  assert.deepEqual(
    fs.filter((fr) => fr.line === 4).map((fr) => v(fr, 'j')),
    Array.from({ length: 6 }, () => ['1', '2']).flat(),
  );
  // The 2nd buy starts from sell[1]: on day 4 it switches to the share bought at 2 after 1 → 9.
  const swap = fs.find((fr) => fr.line === 5 && v(fr, 'j') === '2' && /bought at 4 after 1 → 6/.test(fr.cap.en));
  assert.ok(swap, 'no step where the 2nd share switches');
  assert.equal(v(swap, 'buy'), '[–, -1, 6]');
  assert.deepEqual(swap?.view.read, [2, 5], 'reads sell[1] of day 4');
  // Before day 5 the best two trades are the two biggest rises; on day 5 the merged trade wins.
  const before = fs.findIndex((fr) => fr.line === 6 && v(fr, 'sell') === '[0, 8, 10]');
  const after = fs.findIndex((fr) => fr.line === 6 && v(fr, 'sell') === '[0, 8, 11]');
  const at = swap ? fs.indexOf(swap) : -1;
  assert.ok(before > 0 && before < at && at < after, `sell[2] = 10 at step ${before + 1}, the switch at ${at + 1}, 11 at ${after + 1}`);
  assert.match(fs[after]?.cap.en ?? '', /1 → 9, 2 → 5, more than 1 → 6, 4 → 9 \(10\)/);
  const last = fs.at(-1);
  assert.equal(last?.line, 7);
  assert.equal(v(last, 'sell'), '[0, 8, 11]');
  assert.match(last?.cap.en ?? '', /rise 3 times .*13 in all.*k = 2/);
  assert.deepEqual(last?.view.marks, [
    [0, 'buy'],
    [3, 'sell'],
    [4, 'buy'],
    [5, 'sell'],
  ]);
});
