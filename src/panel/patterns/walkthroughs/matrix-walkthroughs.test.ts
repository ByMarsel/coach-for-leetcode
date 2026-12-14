// What each matrix traversal walkthrough has to show on its run, beyond the checks every walkthrough shares.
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

test('spiral-matrix: the last ring is one row, the check stops before 14 and 13 are added again, 1 to 15', () => {
  const fs = run('spiral-matrix');
  const last = fs.at(-1);
  assert.equal(last?.line, 14);
  assert.equal(v(last, 'out'), `[${Array.from({ length: 15 }, (_, k) => k + 1).join(', ')}]`);
  // The break: right before the return, with the boundaries crossed and the would-be repeats marked.
  const stop = fs.at(-2);
  assert.equal(stop?.line, 9);
  assert.deepEqual([v(stop, 'top'), v(stop, 'bottom')], ['2', '1']);
  assert.deepEqual(stop?.view.twice, [
    [1, 2],
    [1, 1],
  ]);
  assert.match(stop?.cap.en ?? '', /14 and 13 a second time/);
  // The bottom row and the left column of the inner ring never run.
  const afterInner = fs.findIndex((fr) => fr.line === 5 && v(fr, 'top') === '1');
  assert.ok(afterInner > 0);
  assert.ok(!fs.slice(afterInner).some((fr) => fr.line === 10 || fr.line === 12));
  // Only the first ring passes the check and goes on.
  assert.equal(fs.filter((fr) => fr.line === 9).length, 2);
});

test('rotate-image: four cycles, tmp keeps the top letter while it is nowhere in the matrix, ends turned', () => {
  const fs = run('rotate-image');
  assert.equal(fs.filter((fr) => fr.line === 4).length, 4, 'three cycles on the outer ring, one on the inner');
  const firstWrite = fs.find((fr) => fr.line === 6);
  assert.equal(v(firstWrite, 'tmp'), 'A');
  assert.ok(!firstWrite?.view.m.flat().includes('A'), 'A is gone from the matrix');
  assert.equal(firstWrite?.view.m[0][0], 'M');
  // The corner (0, 3) starts no cycle: i stops at last - 1.
  assert.deepEqual(
    fs.filter((fr) => fr.line === 4).map((fr) => [v(fr, 'layer'), v(fr, 'i')]),
    [
      ['0', '0'],
      ['0', '1'],
      ['0', '2'],
      ['1', '1'],
    ],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.deepEqual(last?.view.m[0], ['M', 'I', 'E', 'A']);
});

test('set-matrix-zeroes: row 0 gets a mark but rowZero stays false, so its 7 and 1 survive', () => {
  const fs = run('set-matrix-zeroes');
  assert.equal(v(fs[0], 'rowZero'), 'false');
  assert.equal(v(fs[1], 'colZero'), 'true');
  const mark = fs.find((fr) => fr.line === 5);
  assert.deepEqual([v(mark, 'r'), v(mark, 'c')], ['1', '1']);
  assert.equal(fs.filter((fr) => fr.line === 5).length, 1, 'one zero off the edges');
  // At the rowZero check row 0 already holds the mark of column 1.
  const check = fs.find((fr) => fr.line === 9);
  assert.deepEqual(check?.view.m[0], [5, 0, 7, 1]);
  assert.match(check?.cap.en ?? '', /7 and 1 stay/);
  // The original zero in column 0 clears row 2 as a mark.
  assert.ok(fs.some((fr) => fr.line === 7 && v(fr, 'r') === '2' && /from the start/.test(fr.cap.en)));
  const last = fs.at(-1);
  assert.equal(last?.line, 13);
  assert.ok(!fs.some((fr) => fr.line === 10), 'row 0 is never cleared as a whole');
  assert.ok(fs.some((fr) => fr.line === 12), 'column 0 is cleared as a whole');
  assert.deepEqual(last?.view.m, [
    [0, 0, 7, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 3, 5],
  ]);
});

test('game-of-life: (2, 1) counts the two neighbours already marked 2 and is born; the row turns into a column', () => {
  const fs = run('game-of-life');
  const count = fs.find((fr) => fr.line === 2 && v(fr, 'r') === '2' && v(fr, 'c') === '1');
  assert.equal(v(count, 'live'), '3');
  assert.equal(count?.view.m[1][0], 2);
  assert.equal(count?.view.m[1][2], 2);
  const after = fs[fs.indexOf(count!) + 2];
  assert.equal(after?.line, 6, '(2, 1) becomes 3');
  // A 3 already written does not count: (0, 2) sees 2 alive neighbours, not 3.
  const c02 = fs.find((fr) => fr.line === 2 && v(fr, 'r') === '0' && v(fr, 'c') === '2');
  assert.equal(c02?.view.m[0][1], 3);
  assert.equal(v(c02, 'live'), '2');
  // Two die, two are born; nothing changes before every cell is decided.
  assert.equal(fs.filter((fr) => fr.line === 4).length, 2);
  assert.equal(fs.filter((fr) => fr.line === 6).length, 2);
  const decode = fs.findIndex((fr) => fr.line === 7);
  assert.ok(!fs.slice(0, decode).some((fr) => fr.line === 8));
  assert.equal(fs.filter((fr) => fr.line === 8).length, 4, 'the four cells that change are decoded');
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.deepEqual(last?.view.m, [
    [0, 1, 0],
    [0, 1, 0],
    [0, 1, 0],
  ]);
});
