// What each math walkthrough (digits, divisors) has to show on its run, beyond the checks every walkthrough shares.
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

test('palindrome-number: only half of 12321 is turned around, and rev / 10 drops the middle 3', () => {
  const fs = run('palindrome-number');
  // rev grows by one digit per round and stops once it catches up with x.
  const rounds = fs.filter((fr) => fr.line === 5).map((fr) => [v(fr, 'x'), v(fr, 'rev')]);
  assert.deepEqual(rounds, [
    ['1232', '1'],
    ['123', '12'],
    ['12', '123'],
  ]);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(last?.view.result, true);
  assert.match(last?.cap.en ?? '', /12 ≠ 123, but the length is odd.*rev \/ 10 = 12 = x/);
});

test('plus-one: the two 9s become 0 and carry, 2 takes the 1 and returns; the first digit and line 6 are never reached', () => {
  const fs = run('plus-one');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 5).map((fr) => v(fr, 'digits')),
    ['[1, 2, 9, 0]', '[1, 2, 0, 0]'],
  );
  assert.ok(!fs.some((fr) => v(fr, 'i') === '0'), 'the first digit is never looked at');
  assert.ok(!fs.some((fr) => fr.line === 6), 'no new digit in front');
  const last = fs.at(-1);
  assert.equal(last?.line, 4);
  assert.equal(v(last, 'digits'), '[1, 3, 0, 0]');
});

test('factorial-trailing-zeroes: 30 / 5 = 6 fives, then 6 / 5 = 1 more for 25, 7 zeros in all', () => {
  const fs = run('factorial-trailing-zeroes');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 4).map((fr) => [v(fr, 'n'), v(fr, 'count')]),
    [
      ['6', '6'],
      ['1', '7'],
    ],
  );
  assert.match(fs.find((fr) => fr.line === 3 && v(fr, 'n') === '1')?.cap.en ?? '', /6 \/ 5 = 1, as 30 \/ 25/);
  const last = fs.at(-1);
  assert.equal(last?.line, 5);
  assert.equal(v(last, 'count'), '7');
});
