// What the depth-first search walkthroughs have to show on their runs, beyond the checks every walkthrough shares.
// The key steps of each group live beside it: dfs-tree-pairs, dfs-tree-down, dfs-tree-up, dfs-grid and dfs-graph.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';
import maxDepth from './maximum-depth-of-binary-tree.ts';

const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('dfs walkthroughs are in the registry in the card\'s order of problems', () => {
  const slugs = WALKTHROUGHS.filter((w) => w.pattern === 'dfs').map((w) => w.slug);
  assert.deepEqual(slugs, [
    'maximum-depth-of-binary-tree',
    'same-tree',
    'invert-binary-tree',
    'symmetric-tree',
    'path-sum',
    'number-of-islands',
    'max-area-of-island',
    'clone-graph',
    'pacific-atlantic-water-flow',
    'sum-root-to-leaf-numbers',
    'count-complete-tree-nodes',
    'lowest-common-ancestor-of-a-binary-tree',
    'surrounded-regions',
    'evaluate-division',
    'binary-tree-maximum-path-sum',
  ]);
});

test('maximum-depth-of-binary-tree: the first leaf 4 says 1, the right side says 3, and the root returns 1 + max(1, 3) = 4', () => {
  const fs = maxDepth.frames();
  // The leaf 4 is the first node to return, with depth 1.
  const firstReturn = fs.find((fr) => fr.line === 5);
  assert.equal(v(firstReturn, 'node'), '4');
  assert.equal(firstReturn?.calls?.stack.at(-1)?.ret, '1');
  // Back at the root after the left side: left = 1, the right side still unknown, and the caption says the first leaf
  // does not decide.
  const atRoot = fs.find((fr) => fr.line === 3 && v(fr, 'node') === '11' && v(fr, 'left') === '1');
  assert.ok(atRoot);
  assert.equal(v(atRoot, 'right'), '–');
  assert.match(atRoot.cap.en, /first one the walk reached/);
  // The deepest leaf 6 is reached four calls down.
  const deepest = fs.find((fr) => fr.line === 1 && v(fr, 'node') === '6');
  assert.deepEqual(deepest?.calls?.stack.map((c) => c.args), ['11', '8', '2', '6']);
  const last = fs.at(-1);
  assert.equal(v(last, 'left'), '1');
  assert.equal(v(last, 'right'), '3');
  assert.equal(last?.calls?.stack[0]?.ret, '4');
  assert.match(last?.cap.en ?? '', /11 → 8 → 2 → 6/);
});
