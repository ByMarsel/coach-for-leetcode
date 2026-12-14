// What the DFS walkthroughs of 112, 129 and 222 have to show on their runs, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import pathSum from './path-sum.ts';
import sumRootToLeafNumbers from './sum-root-to-leaf-numbers.ts';
import countCompleteTreeNodes from './count-complete-tree-nodes.ts';

const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('path-sum: 6 → 4 reaches 0 at an inner node, its empty child still returns false, and 2 is never visited', () => {
  const fs = pathSum.frames();
  // At 4 the rest is already 0, but 4 is not a leaf.
  const inner = fs.find((fr) => fr.line === 4 && v(fr, 'node') === '4');
  assert.equal(v(inner, 'rest'), '0');
  assert.match(inner?.cap.en ?? '', /not a leaf/);
  // The call on 4's empty left child gets target 0 and returns false.
  const none = fs.filter((fr) => v(fr, 'node') === 'none');
  assert.ok(none.length > 0, 'no call on an empty child');
  assert.ok(none.every((fr) => v(fr, 'target') === '0'));
  assert.equal(none.at(-1)?.calls?.stack.at(-1)?.ret, 'false');
  assert.match(none.at(-1)?.cap.en ?? '', /not a leaf/);
  // 6 → 3 → 1 is found; the right child of 3 is never entered, as the left side already said true.
  const leaf = fs.find((fr) => fr.line === 5 && v(fr, 'node') === '1');
  assert.equal(leaf?.calls?.stack.at(-1)?.ret, 'true');
  assert.ok(fs.every((fr) => v(fr, 'node') !== '2'), '2 is visited');
  assert.ok(fs.some((fr) => fr.line === 7 && /2, on the right, is never visited/.test(fr.cap.en)));
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, 'true');
});

test('sum-root-to-leaf-numbers: each node appends its digit, only leaves give numbers, and 25 never gets into the sum', () => {
  const fs = sumRootToLeafNumbers.frames();
  const numbers = fs.filter((fr) => fr.line === 4).map((fr) => v(fr, 'number'));
  assert.deepEqual(numbers, ['2', '27', '273', '270', '25', '258']);
  // The leaf 0 still shifts 27 one place: 270.
  assert.match(fs.find((fr) => fr.line === 5 && v(fr, 'node') === '0')?.cap.en ?? '', /27 became 270/);
  // Only leaves return their number: 25 at node 5 is never one of them.
  const leafReturns = fs.filter((fr) => fr.line === 6).map((fr) => v(fr, 'number'));
  assert.deepEqual(leafReturns, ['273', '270', '258']);
  assert.ok(!(fs.at(-1)?.view.found as number[]).includes(25));
  const back5 = fs.find((fr) => fr.line === 10 && v(fr, 'node') === '5');
  assert.equal(v(back5, 'total'), '258');
  assert.match(back5?.cap.en ?? '', /25 itself is never added/);
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, '801');
});

test('count-complete-tree-nodes: the subtree of 2 is perfect and returns 7 at once, without looking at 9 and 10', () => {
  const fs = countCompleteTreeNodes.frames();
  // The root's edges differ: 4 and 3 nodes.
  assert.equal(v(fs.find((fr) => fr.line === 5), 'hl'), '4');
  assert.equal(v(fs.find((fr) => fr.line === 5), 'hr'), '3');
  // Under 2 both edges are 3 nodes long: 2³ − 1 = 7 comes back from the formula line.
  const perfect = fs.find((fr) => fr.line === 6 && v(fr, 'node') === '2');
  assert.equal(perfect?.calls?.stack.at(-1)?.ret, '7');
  assert.match(perfect?.cap.en ?? '', /9 and 10 are never even looked at/);
  // 9 and 10 (nodes 8 and 9) are on no edge walked and get no call of their own.
  for (const fr of fs) {
    const view = fr.view as { edge: number[]; stack: number[] };
    for (const i of [8, 9]) assert.ok(!view.edge.includes(i) && !view.stack.includes(i), `node ${i + 1} looked at`);
  }
  // Only seven calls for twelve nodes: 1, 2, 3, 6, 12, none and 7.
  const started = new Set(fs.flatMap((fr) => fr.calls?.stack.map((c) => `${c.id}:${c.args}`) ?? []));
  assert.deepEqual([...started].map((s) => s.split(':')[1]), ['1', '2', '3', '6', '12', 'none', '7']);
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, '12');
});
