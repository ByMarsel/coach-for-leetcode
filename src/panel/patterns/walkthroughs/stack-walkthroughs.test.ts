// What each stack walkthrough has to show on its run, beyond the checks every walkthrough shares.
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

test('valid-parentheses: "]" meets "]" once the pairs inside are gone; the second call ends with ")" still expected', () => {
  const fs = run('valid-parentheses');
  // The stack holds the closers expected, not the openers.
  assert.ok(fs.some((fr) => v(fr, 'expect') === "['}', ']', ')']"));
  const key = fs.find((fr) => fr.line === 7 && v(fr, 's') === '"{[()()]}"' && v(fr, 'ch') === "']'");
  assert.equal(v(key, 'expect'), "['}']");
  assert.match(key?.cap.en ?? '', /the pairs inside are already gone/);
  const ends = fs.filter((fr) => fr.line === 9).map((fr) => [v(fr, 's'), v(fr, 'expect')]);
  assert.deepEqual(ends, [
    ['"{[()()]}"', '[]'],
    ['"(()[]"', "[')']"],
  ]);
  // Neither call fails on a closer: both reach the last line, which decides.
  assert.ok(!fs.some((fr) => fr.line === 6 || fr.line === 8));
  assert.deepEqual(
    fs.at(-1)?.view.rows.map((r: { result: boolean | null }) => r.result),
    [true, false],
  );
  assert.deepEqual(fs.at(-1)?.view.rows[1].states, ['alt', 'done', 'done', 'done', 'done']);
});

test('simplify-path: ".." at the root pops nothing, the second ".." pops "tmp": "/srv/www/app"', () => {
  const fs = run('simplify-path');
  const ups = fs.filter((fr) => fr.line === 6).map((fr) => v(fr, 'folders'));
  assert.deepEqual(ups, ['[]', '["srv", "www", "tmp"]']);
  const pops = fs.filter((fr) => fr.line === 7).map((fr) => v(fr, 'folders'));
  assert.deepEqual(pops, ['["srv", "www"]']);
  // Empty parts (start, "//", end) and "." are skipped.
  assert.deepEqual(
    fs.filter((fr) => fr.line === 4).map((fr) => v(fr, 'part')),
    ['""', '""', '"."', '""'],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(last?.view.result, '/srv/www/app');
});

test('min-stack: the second 3 keeps getMin at 3 after a pop, then 5 comes back with no search', () => {
  const fs = run('min-stack');
  const pushed = fs.filter((fr) => fr.line === 7).map((fr) => v(fr, 'stack'));
  assert.equal(pushed.at(-1), '[(5, 5), (3, 3), (7, 3), (3, 3)]');
  const mins = fs.filter((fr) => fr.line === 13).map((fr) => [v(fr, 'stack'), fr.view.ret]);
  assert.deepEqual(mins, [
    ['[(5, 5), (3, 3), (7, 3), (3, 3)]', 3],
    ['[(5, 5), (3, 3), (7, 3)]', 3],
    ['[(5, 5)]', 5],
  ]);
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.deepEqual(last?.view.returned, [3, 3, 5, 5]);
});

test('evaluate-reverse-polish-notation: 3 − 10 with right popped first, −28 ÷ 5 truncated to −5', () => {
  const fs = run('evaluate-reverse-polish-notation');
  const calcs = fs.filter((fr) => fr.line === 6).map((fr) => [v(fr, 'left'), v(fr, 't'), v(fr, 'right'), v(fr, 'nums')]);
  assert.deepEqual(calcs, [
    ['3', '"-"', '10', '[-7]'],
    ['-7', '"*"', '4', '[-28]'],
    ['-28', '"/"', '5', '[-5]'],
  ]);
  // right is popped before left on every operator.
  for (const fr of fs.filter((x) => x.line === 4)) assert.equal(v(fr, 'left'), '–');
  assert.match(fs.filter((fr) => fr.line === 6).at(-1)?.cap.en ?? '', /towards zero: −5, not −6/);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'nums'), '[-5]');
});

test('basic-calculator: the inner 5 becomes −5, then −2 becomes 2 under the outer minus: 16', () => {
  const fs = run('basic-calculator');
  const saves = fs.filter((fr) => fr.line === 9).map((fr) => v(fr, 'stack'));
  assert.deepEqual(saves, ['[12, -1]', '[12, -1, 3, -1]']);
  const flips = fs.filter((fr) => fr.line === 13).map((fr) => v(fr, 'result'));
  assert.deepEqual(flips, ['-5', '2']);
  const backs = fs.filter((fr) => fr.line === 14).map((fr) => [v(fr, 'result'), v(fr, 'stack')]);
  assert.deepEqual(backs, [
    ['-2', '[12, -1]'],
    ['14', '[]'],
  ]);
  // "12" is read as one number, digit by digit.
  assert.ok(fs.some((fr) => fr.line === 4 && v(fr, 'num') === '12'));
  const last = fs.at(-1);
  assert.equal(last?.line, 15);
  assert.equal(last?.view.answer, 16);
});
