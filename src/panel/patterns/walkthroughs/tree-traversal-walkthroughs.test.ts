// What each tree traversal walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { W } from '../core.ts';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';
import { R, layout, order } from './tree-drawing.ts';
import type { Tree } from './tree-drawing.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('tree traversal walkthroughs are in the registry in the card\'s order of problems, without 105', () => {
  const slugs = WALKTHROUGHS.map((w) => w.slug);
  const at = slugs.indexOf('binary-tree-inorder-traversal');
  assert.deepEqual(slugs.slice(at, at + 8), [
    'binary-tree-inorder-traversal',
    'binary-tree-preorder-traversal',
    'binary-tree-postorder-traversal',
    'minimum-absolute-difference-in-bst',
    'validate-binary-search-tree',
    'kth-smallest-element-in-a-bst',
    'flatten-binary-tree-to-linked-list',
    'binary-search-tree-iterator',
  ]);
  // 105 is on this card and on divide and conquer; its walkthrough belongs to the divide and conquer one.
  assert.ok(!slugs.slice(at, at + 8).includes('construct-binary-tree-from-preorder-and-inorder-traversal'));
});

test('tree layout: nodes never overlap, none boxes sit under their parents and stay inside the drawing', () => {
  // A lopsided tree with seven nodes and four levels: the widest and deepest shape the walkthroughs use.
  const t: Tree = {
    vals: [13, 7, 18, 3, 10, 25, 8],
    kids: [
      { left: 1, right: 2 },
      { left: 3, right: 4 },
      { left: null, right: 5 },
      { left: null, right: null },
      { left: 6, right: null },
      { left: null, right: null },
      { left: null, right: null },
    ],
  };
  const l = layout(t);
  l.pos.forEach(([x1, y1], i) =>
    l.pos.forEach(([x2, y2], j) => {
      if (i < j) assert.ok(Math.hypot(x1 - x2, y1 - y2) > 2 * R + 8, `${t.vals[i]} and ${t.vals[j]} overlap`);
    }),
  );
  assert.equal(l.nils.size, t.vals.length + 1, 'an n-node tree has n + 1 empty children');
  for (const [s, [x, y]] of l.nils) {
    assert.ok(x - 18 >= 0 && x + 18 <= W, `${s} sticks out`);
    for (const [nx, ny] of l.pos) assert.ok(Math.abs(nx - x) > R + 18 || Math.abs(ny - y) > R + 9, `${s} covers a node`);
    assert.ok(y + 9 <= l.bottom);
  }
  // Sorted order runs left to right.
  const xs = order({ vals: t.vals.map((_, i) => i), kids: t.kids }, 'in').map((i) => l.pos[i]?.[0] ?? 0);
  assert.deepEqual(xs, [...xs].sort((a, b) => a - b));
});

test('binary-tree-inorder-traversal: the root 6 is pushed first and popped only after 7, 2 and 4', () => {
  const fs = run('binary-tree-inorder-traversal');
  const pushes = fs.filter((fr) => fr.line === 6).map((fr) => fr.view.stack.at(-1));
  assert.equal(pushes[0], 0, 'the root goes on the stack first');
  const pops = fs.filter((fr) => fr.line === 8);
  assert.deepEqual(pops.map((fr) => v(fr, 'cur')), ['7', '2', '4', '6', '9', '3']);
  assert.match(pops[3]?.cap.en ?? '', /root comes off only now, after \[7, 2, 4\]/);
  // 9 has no left child: it is pushed and popped straight away.
  assert.match(fs.find((fr) => fr.line === 7 && v(fr, 'cur') === 'none' && /9 has no left/.test(fr.cap.en))?.cap.en ?? '', /9/);
  assert.equal(v(fs.at(-1), 'out'), '[7, 2, 4, 6, 9, 3]');
});

test('binary-tree-preorder-traversal: 5 pushes 1 before 8, so 8 and its subtree come out first and 1 waits', () => {
  const fs = run('binary-tree-preorder-traversal');
  const pushed = fs.filter((fr) => fr.line === 9 || fr.line === 11).map((fr) => v(fr, 'stack'));
  assert.deepEqual(pushed.slice(0, 2), ['[1]', '[1, 8]'], 'right child first, then left');
  const pops = fs.filter((fr) => fr.line === 6).map((fr) => v(fr, 'node'));
  assert.deepEqual(pops, ['5', '8', '3', '1', '6', '2']);
  assert.match(fs.find((fr) => fr.line === 6 && v(fr, 'node') === '1')?.cap.en ?? '', /before 8, under it/);
  assert.equal(v(fs.at(-1), 'out'), '[5, 8, 3, 1, 6, 2]');
});

test('binary-tree-postorder-traversal: 9 and 4 are on top twice, and last sends them to out the second time', () => {
  const fs = run('binary-tree-postorder-traversal');
  const tops = fs.filter((fr) => fr.line === 10).map((fr) => v(fr, 'node'));
  assert.deepEqual(tops, ['9', '5', '9', '4', '8', '2', '4']);
  // The first time 9 is on top it goes right; the second time 9.right is last and 9 goes to out.
  const back = fs.findIndex((fr) => fr.line === 11 && v(fr, 'node') === '9' && v(fr, 'last') === '5');
  assert.ok(back > 0);
  assert.match(fs[back]?.cap.en ?? '', /back from the right subtree/);
  assert.equal(fs[back + 1]?.line, 14);
  assert.equal(v(fs[back + 1], 'out'), '[5, 9]');
  assert.equal(fs.filter((fr) => fr.line === 12).length, 2, 'only 9 and 4 go right');
  assert.equal(v(fs.at(-1), 'out'), '[5, 9, 8, 2, 4]');
});

test('minimum-absolute-difference-in-bst: 24 is compared with the root 20, not its parent 31, and gives 4', () => {
  const fs = run('minimum-absolute-difference-in-bst');
  const gaps = fs.filter((fr) => fr.line === 11).map((fr) => [v(fr, 'node'), v(fr, 'prev'), v(fr, 'best')]);
  assert.deepEqual(gaps, [
    ['9', '4', '5'],
    ['15', '9', '5'],
    ['20', '15', '5'],
    ['24', '20', '4'],
    ['31', '24', '4'],
  ]);
  const key = fs.find((fr) => fr.line === 11 && v(fr, 'node') === '24');
  assert.deepEqual(key?.calls?.stack.map((c) => c.args), ['20', '20', '31', '24'], '20 waits two calls up');
  assert.match(key?.cap.en ?? '', /root 20, two levels up, not its parent 31/);
  const last = fs.at(-1);
  assert.equal(last?.line, 4);
  assert.equal(v(last, 'best'), '4');
});

test('validate-binary-search-tree: 6 fails against prev 10, false goes up, and 20 is never visited', () => {
  const fs = run('validate-binary-search-tree');
  const fail = fs.findIndex((fr) => fr.line === 9 && v(fr, 'node') === '6');
  assert.equal(v(fs[fail], 'prev'), '10');
  assert.match(fs[fail]?.cap.en ?? '', /Its parent 15 sees nothing wrong/);
  assert.equal(fs[fail + 1]?.line, 10);
  // false lands in 15, then in 10, then in isValidBST.
  assert.deepEqual(
    fs.slice(fail + 1).filter((fr) => fr.calls?.back !== undefined).map((fr) => [fr.calls?.stack.at(-1)?.args, fr.calls?.back]),
    [
      ['15', 'false'],
      ['10', 'false'],
      ['10', 'false'],
    ],
  );
  assert.ok(fs.every((fr) => !fr.view.stack.includes(4)), '20 is never called');
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, 'false');
});

test('kth-smallest-element-in-a-bst: the 4th pop, 10, is returned while 13 waits and 18, 25 are never reached', () => {
  const fs = run('kth-smallest-element-in-a-bst');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 7).map((fr) => v(fr, 'cur')),
    ['3', '7', '8', '10'],
  );
  const last = fs.at(-1);
  assert.equal(last?.line, 10);
  assert.equal(v(last, 'cur'), '10');
  assert.equal(v(last, 'k'), '0');
  assert.deepEqual(last?.view.stack, [0], '13 still on the stack');
  assert.ok(fs.every((fr) => !fr.view.stack.includes(2) && !fr.view.stack.includes(5) && fr.view.cur !== 2), '18 and 25 untouched');
});

test('flatten-binary-tree-to-linked-list: 2, the right half, hangs under 6; no left link is left at the end', () => {
  const fs = run('flatten-binary-tree-to-linked-list');
  const hang = fs.find((fr) => fr.line === 7);
  assert.equal(v(hang, 'node'), '4');
  assert.equal(v(hang, 'last'), '6');
  assert.equal(hang?.view.kids[4].right, 2, '6.right = 2');
  assert.match(hang?.cap.en ?? '', /whole right half of the tree hangs under 6/);
  // last walks two steps right from 8 to find 6, and none from 1 or 5.
  assert.deepEqual(fs.filter((fr) => fr.line === 6).map((fr) => v(fr, 'last')), ['6']);
  const end = fs.at(-1)?.view;
  assert.ok(end.kids.every((k: { left: number | null }) => k.left === null));
  assert.match(fs.at(-1)?.cap.en ?? '', /4 → 8 → 1 → 6 → 2 → 5/);
});

test('binary-search-tree-iterator: next() of 5 pushes 9 on top of 12; the stack never holds more than a path', () => {
  const fs = run('binary-search-tree-iterator');
  assert.deepEqual(fs.at(-1)?.view.returned, ['5', '9', '12', 'true', '14', '17', 'false']);
  const firstReturn = fs.find((fr) => fr.line === 7);
  assert.equal(v(firstReturn, 'stack'), '[12, 9]');
  assert.match(fs.find((fr) => /went on top of 12/.test(fr.cap.en))?.cap.en ?? '', /9 went on top of 12/);
  assert.ok(Math.max(...fs.map((fr) => fr.view.stack.length)) <= 3, 'the tree is 3 levels high');
  assert.equal(fs.at(-1)?.line, 9);
});
