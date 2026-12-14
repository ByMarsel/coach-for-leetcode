import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defineRunTests } from '../run-checks.ts';
import w from './valid-sudoku.ts';

type View = {
  states: string[];
  r: number | null;
  c: number | null;
  zones: string[];
};

defineRunTests('valid-sudoku walkthrough', w, { allLinesRun: false });

const v = (fr: { vars: [string, string][] }, k: string): string | undefined => fr.vars.find(([n]) => n === k)?.[1];

test('valid-sudoku: 17 digits, the last one is caught by its box, not by its row or column', () => {
  const fs = w.frames();
  // One «next digit» step per filled cell, up to the one that repeats.
  const picks = fs.filter((fr) => fr.line === 2);
  assert.equal(picks.length, 17);
  const last = fs.at(-1);
  assert.ok(last);
  assert.equal(last.line, 7, 'returns false on the box check');
  assert.equal(fs.at(-2)?.line, 6);
  assert.deepEqual([v(last, 'r'), v(last, 'c'), v(last, 'd'), v(last, 'b')], ['8', '7', '7', '8']);
  // The row and column check before it came out false: the run went on to the box check.
  const rowCol = fs.findLastIndex((fr) => fr.line === 4);
  assert.equal(fs[rowCol + 1]?.line, 6);
  assert.equal(v(last, 'rows[r]'), '{}');
  assert.ok(!v(last, 'cols[c]')?.includes('7'), 'column 7 has no 7');
  assert.ok(v(last, 'boxes[b]')?.includes('7'), 'box 8 has the 7');
  // The earlier 7 in the box is marked as the repeat, the current one stays current.
  const states = (last.view as View).states;
  assert.equal(states[6 * 9 + 6], 'alt');
  assert.equal(states[8 * 9 + 7], 'cur');
  assert.equal(states.filter((s) => s === 'alt').length, 1);
});

test('valid-sudoku: every digit but the last goes into all three sets', () => {
  const fs = w.frames();
  const adds = fs.filter((fr) => fr.line === 8);
  assert.equal(adds.length, 16);
  for (const fr of adds) {
    const d = v(fr, 'd') ?? '';
    for (const k of ['rows[r]', 'cols[c]', 'boxes[b]']) assert.ok(v(fr, k)?.includes(d), `${k} misses ${d}`);
  }
});

test('valid-sudoku: the box number on each box step matches the row and column', () => {
  for (const fr of w.frames().filter((x) => x.line === 3)) {
    const r = Number(v(fr, 'r'));
    const c = Number(v(fr, 'c'));
    assert.equal(Number(v(fr, 'b')), Math.floor(r / 3) * 3 + Math.floor(c / 3));
  }
});
