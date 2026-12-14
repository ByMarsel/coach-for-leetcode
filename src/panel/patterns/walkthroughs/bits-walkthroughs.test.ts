// What each bit manipulation walkthrough has to show on its run, beyond the checks every walkthrough shares.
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

test('add-binary: sum & 1 is the digit, sum >> 1 the carry; b runs out, and the last carry adds a digit: "10100"', () => {
  const fs = run('add-binary');
  // One digit per column, with the sum that made it.
  const digits = fs.filter((fr) => fr.line === 7).map((fr) => [v(fr, 'sum'), v(fr, 'out')]);
  assert.deepEqual(digits, [
    ['2', '"0"'],
    ['2', '"00"'],
    ['3', '"100"'],
    ['2', '"0100"'],
    ['1', '"10100"'],
  ]);
  // Where b is used up, its line adds nothing.
  const bGone = fs.filter((fr) => fr.line === 6 && Number(v(fr, 'j')) < 0);
  assert.equal(bGone.length, 2);
  for (const fr of bGone) assert.equal(v(fr, 'sum'), v(fs[fs.indexOf(fr) - 1], 'sum'));
  // The fifth column has no digits at all: the loop runs for the carry alone.
  const carryOnly = fs.find((fr) => fr.line === 3 && v(fr, 'i') === '-1');
  assert.equal(v(carryOnly, 'carry'), '1');
  assert.match(carryOnly?.cap.en ?? '', /carry = 1: it becomes one more digit/);
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(v(last, 'out'), '"10100"');
});

test('reverse-bits: n is 0 after 5 rounds, yet all 8 run, lifting 13 to 104', () => {
  const fs = run('reverse-bits');
  assert.equal(fs.filter((fr) => fr.line === 2).length, 8, 'width rounds, not until n is 0');
  const afterRound = fs.filter((fr) => fr.line === 5).map((fr) => [v(fr, 'n')?.split(' ')[0], v(fr, 'result')?.split(' ')[0]]);
  assert.deepEqual(afterRound, [
    ['11', '0'],
    ['5', '1'],
    ['2', '3'],
    ['1', '6'],
    ['0', '13'],
    ['0', '26'],
    ['0', '52'],
    ['0', '104'],
  ]);
  const key = fs.find((fr) => fr.line === 2 && v(fr, 'n')?.startsWith('0 '));
  assert.match(key?.cap.en ?? '', /n is already 0, but the loop does not stop.*return 13 instead of 104/);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(v(last, 'result'), '104 = 01101000');
});

test('number-of-1-bits: n & (n - 1) clears one 1 per round, 4 rounds for 7 bits', () => {
  const fs = run('number-of-1-bits');
  const rounds = fs.filter((fr) => fr.line === 4).map((fr) => [v(fr, 'm'), v(fr, 'n')]);
  assert.deepEqual(rounds, [
    ['89 = 1011001', '88 = 1011000'],
    ['87 = 1010111', '80 = 1010000'],
    ['79 = 1001111', '64 = 1000000'],
    ['63 = 0111111', '0 = 0000000'],
  ]);
  // The zeros under the lowest 1 are flipped by n - 1 and never visited one by one.
  assert.match(fs.find((fr) => fr.line === 3 && v(fr, 'm')?.startsWith('87'))?.cap.en ?? '', /3 zeros under it turn into 1s/);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(v(last, 'count'), '4');
});

test('single-number: result passes 9, 14 and 13, which are not in the array, before the pairs cancel to 7', () => {
  const fs = run('single-number');
  const results = fs.filter((fr) => fr.line === 3).map((fr) => v(fr, 'result')?.split(' ')[0]);
  assert.deepEqual(results, ['10', '9', '14', '13', '7']);
  const strangers = fs.filter((fr) => fr.line === 3 && /There is no \d+ in the array/.test(fr.cap.en));
  assert.deepEqual(strangers.map((fr) => v(fr, 'result')?.split(' ')[0]), ['9', '14', '13']);
  const last = fs.at(-1);
  assert.equal(last?.line, 4);
  assert.deepEqual(last?.view.states, ['out', 'out', 'done', 'out', 'out']);
});

test('single-number-ii: column 0 counts 6, a multiple of 3, columns 1 and 2 count 4: answer 6, where xor would give 0', () => {
  const fs = run('single-number-ii');
  const counts = fs.filter((fr) => fr.line === 6).map((fr) => [v(fr, 'b'), v(fr, 'ones')]);
  assert.deepEqual(counts, [
    ['0', '6'],
    ['1', '4'],
    ['2', '4'],
  ]);
  // Bit 0 never reaches line 7: 6 % 3 = 0.
  assert.deepEqual(
    fs.filter((fr) => fr.line === 7).map((fr) => v(fr, 'b')),
    ['1', '2'],
  );
  assert.match(fs.find((fr) => fr.line === 6 && v(fr, 'b') === '0')?.cap.en ?? '', /6 % 3 = 0/);
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'answer'), '6 = 110');
  assert.match(last?.cap.en ?? '', /xor of all numbers would give 0/);
});

test('bitwise-and-of-numbers-range: 3 shifts to the shared start 11, then 11 << 3 = 24, without reading 27, 28, 29', () => {
  const fs = run('bitwise-and-of-numbers-range');
  const shifts = fs.filter((fr) => fr.line === 5).map((fr) => [v(fr, 'left'), v(fr, 'right'), v(fr, 'shift')]);
  assert.deepEqual(shifts, [
    ['13 = 1101', '15 = 1111', '1'],
    ['6 = 110', '7 = 111', '2'],
    ['3 = 11', '3 = 11', '3'],
  ]);
  // Every dropped column has a 0 somewhere in the range: 26, 28 and 26 again.
  const zeros = fs.filter((fr) => fr.line === 3).map((fr) => /(\d+) has a 0 there/.exec(fr.cap.en)?.[1]);
  assert.deepEqual(zeros, ['26', '28', '26']);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(last?.view.result, 24);
  assert.match(last?.cap.en ?? '', /27, 28, 29 were never read/);
});
