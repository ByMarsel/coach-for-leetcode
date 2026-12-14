// What the DFS walkthroughs that build a node's answer from its children's (236, 124) have to show on their run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import lca from './lowest-common-ancestor-of-a-binary-tree.ts';
import maxPathSum from './binary-tree-maximum-path-sum.ts';

const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('lowest-common-ancestor-of-a-binary-tree: 8 is the one call that hears back from both sides, and the root only passes it up', () => {
  const fs = lca.frames();
  // The return node line runs exactly once, in lca(8), with p on its left and q on its right.
  const split = fs.filter((fr) => fr.line === 6);
  assert.equal(split.length, 1);
  assert.equal(v(split[0], 'node'), '8');
  assert.equal(v(split[0], 'left'), '4');
  assert.equal(v(split[0], 'right'), '7');
  assert.match(split[0]?.cap.en ?? '', /lowest common ancestor/);
  // 1 is above 7 but holds only q: it passes 7 up.
  const one = fs.find((fr) => fr.line === 8 && v(fr, 'node') === '1');
  assert.equal(v(one, 'left'), '7');
  // The root hears none from the right and passes 8 up.
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'node'), '5');
  assert.equal(v(last, 'left'), '8');
  assert.equal(v(last, 'right'), 'none');
  assert.equal(last?.calls?.stack[0]?.ret, '8');
});

test('binary-tree-maximum-path-sum: -4 and -1 are dropped, 3 puts 19 into best but returns 12, and the root does not beat 19', () => {
  const fs = maxPathSum.frames();
  // A negative branch is dropped: max(gain, 0) = 0, on the lines that call gain.
  const drops = fs.filter((fr) => (fr.line === 8 || fr.line === 9) && /< 0/.test(fr.cap.en));
  assert.deepEqual(
    drops.map((fr) => v(fr, 'node')),
    ['9', '6'],
  );
  for (const fr of drops) assert.match(fr.cap.en, /drop it: (left|right) = max\(-\d, 0\) = 0/);
  // At 3 the path bends: both sides go into best, only one goes up.
  const bend = fs.find((fr) => fr.line === 10 && v(fr, 'node') === '3');
  assert.equal(v(bend, 'best'), '19');
  assert.match(bend?.cap.en ?? '', /7 → 3 → 9 bends at 3/);
  const up = fs.find((fr) => fr.line === 11 && v(fr, 'node') === '3');
  assert.equal(up?.calls?.stack.at(-1)?.ret, '12');
  // The root's two-sided path is only 13, so best stays 19 and the answer leaves the root out.
  const atRoot = fs.find((fr) => fr.line === 10 && v(fr, 'node') === '-5');
  assert.match(atRoot?.cap.en ?? '', /= 13 ≤ best 19/);
  const last = fs.at(-1);
  assert.equal(last?.calls?.stack[0]?.ret, '19');
  assert.deepEqual(last?.view.bestPath, [3, 1, 4], 'the best path is 7, 3, 9');
});
