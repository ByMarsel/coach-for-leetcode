// What each linked list walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';
import { chainOrder, walk } from './list-drawing.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('linked list walkthroughs are in the registry in the card\'s order of problems', () => {
  const slugs = WALKTHROUGHS.map((w) => w.slug);
  const at = slugs.indexOf('reverse-linked-list');
  assert.deepEqual(slugs.slice(at, at + 8), [
    'reverse-linked-list',
    'merge-two-sorted-lists',
    'add-two-numbers',
    'reverse-linked-list-ii',
    'remove-duplicates-from-sorted-list-ii',
    'partition-list',
    'lru-cache',
    'reverse-nodes-in-k-group',
  ]);
});

test('chainOrder follows the list from its start, then keeps the nodes it no longer reaches in place', () => {
  // 0 → 3 → none, 1 and 2 cut off: they stay after the chain in the order they had.
  assert.deepEqual(chainOrder([3, 0, 1, null], 0, [0, 1, 2, 3]), [0, 3, 1, 2]);
  assert.deepEqual(walk([1, 2, 0], 0, [7, 8, 9], 5), [7, 8, 9, 7, 8], 'a cycle stops at the limit');
});

test('reverse-linked-list: the head 4 is turned to none first, and prev, not head, is returned: 9 → 2 → 7 → 4', () => {
  const fs = run('reverse-linked-list');
  const firstTurn = fs.find((fr) => fr.line === 5);
  assert.equal(v(firstTurn, 'cur'), '4');
  assert.equal(firstTurn?.view.next[0], -1, '4.next is the none on the left');
  assert.match(firstTurn?.cap.en ?? '', /head 4 now points to none/);
  const last = fs.at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'prev'), '9');
  assert.match(last?.cap.en ?? '', /9 → 2 → 7 → 4\. Not head/);
});

test('merge-two-sorted-lists: the answer starts from list2 after the dummy, the tie takes list1 first, 11 goes on in one move', () => {
  const fs = run('merge-two-sorted-lists');
  const wires = fs.filter((fr) => fr.line === 5 || fr.line === 8).map((fr) => (fr.line === 5 ? 'list1' : 'list2'));
  assert.deepEqual(wires, ['list2', 'list1', 'list1', 'list2', 'list2']);
  const head = fs.find((fr) => fr.line === 8);
  assert.equal(head?.view.hot, 6, 'the first node hangs off the dummy');
  assert.match(head?.cap.en ?? '', /answer starts with 1 from list2/);
  const tie = fs.find((fr) => fr.line === 4 && /a tie/.test(fr.cap.en));
  assert.equal(v(tie, 'list1'), '6');
  assert.equal(v(tie, 'list2'), '6');
  const rest = fs.find((fr) => fr.line === 11);
  assert.match(rest?.cap.en ?? '', /rest of list1 after 8 in one move: 11/);
  assert.match(fs.at(-1)?.cap.en ?? '', /1 → 3 → 6 → 6 → 8 → 11/);
});

test('add-two-numbers: 957 + 86, the loop runs once more for the carry alone, giving 3 → 4 → 0 → 1', () => {
  const fs = run('add-two-numbers');
  const digits = fs.filter((fr) => fr.line === 12).map((fr) => fr.view.digits.at(-1));
  assert.deepEqual(digits, [3, 4, 0, 1]);
  const carryOnly = fs.findIndex((fr) => fr.line === 4 && v(fr, 'l1') === 'none' && v(fr, 'l2') === 'none' && v(fr, 'carry') === '1');
  assert.ok(carryOnly > 0, 'no step where only the carry is left');
  assert.equal(fs[carryOnly + 1]?.line, 5, 'the loop goes on for the carry');
  assert.match(fs[carryOnly]?.cap.en ?? '', /still has to be written down/);
  const last = fs.at(-1);
  assert.equal(last?.line, 15);
  assert.equal(v(last, 'carry'), '0');
  assert.match(last?.cap.en ?? '', /1043 = 957 \+ 86/);
});

test('reverse-linked-list-ii: 8 points to none while the part is cut off; before.next = prev flips the drawing to 3 4 6 1 8 2', () => {
  const fs = run('reverse-linked-list-ii');
  const VALS = [3, 8, 1, 6, 4, 2];
  const cut = fs.find((fr) => fr.line === 10);
  assert.equal(cut?.view.next[1], null, '8.next is none');
  assert.deepEqual(cut?.view.order, [0, 1, 2, 3, 4, 5], 'the part keeps its place while it is reversed');
  const sew = fs.findIndex((fr) => fr.line === 13);
  assert.deepEqual(fs[sew - 1]?.view.order, [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(fs[sew]?.view.order.map((i: number) => VALS[i]), [3, 4, 6, 1, 8, 2]);
  assert.equal(fs[sew]?.view.next[1], null, '8 still ends in none until first.next = cur');
  assert.equal(fs[sew + 1]?.line, 14);
  assert.equal(fs[sew + 1]?.view.next[1], 5, 'first.next = cur: 8 → 2');
  assert.equal(fs.filter((fr) => fr.line === 8).length, 4, 'right - left + 1 nodes');
  assert.match(fs.at(-1)?.cap.en ?? '', /3 → 4 → 6 → 1 → 8 → 2/);
});

test('remove-duplicates-from-sorted-list-ii: the dummy skips the head run, 5 skips both 7s, prev never stands on a repeat', () => {
  const fs = run('remove-duplicates-from-sorted-list-ii');
  const cuts = fs.filter((fr) => fr.line === 12).map((fr) => [v(fr, 'prev'), fr.view.next[fr.view.hot]]);
  assert.deepEqual(cuts, [
    ['dummy', 2],
    ['5', 5],
  ]);
  assert.deepEqual(fs.at(-1)?.view.removed, [0, 1, 3, 4]);
  assert.deepEqual(
    fs.map((fr) => v(fr, 'prev')).filter((p, i, a) => p !== a[i - 1]),
    ['–', 'dummy', '5', '9'],
  );
  assert.match(fs.at(-1)?.cap.en ?? '', /5 → 9$/);
});

test('partition-list: 9 still points to 4 when the loop ends, more.next = none cuts it, then 2 → 6 joins the lists', () => {
  const fs = run('partition-list');
  const end = fs.findIndex((fr) => fr.line === 4 && v(fr, 'node') === 'none');
  const warn = fs[end];
  assert.equal(warn?.view.warn, 2, 'the end of the more list is 9');
  assert.equal(warn?.view.next[2], 3, '9.next is still 4');
  assert.deepEqual(warn?.view.less, [1, 3, 4]);
  assert.deepEqual(warn?.view.more, [0, 2]);
  const cut = fs[end + 1];
  assert.equal(cut?.line, 12);
  assert.equal(cut?.view.next[2], null);
  assert.match(cut?.cap.en ?? '', /1 → 4 → 2 → 6 → 9 → 4 → 2 → 6 → … forever/);
  assert.equal(fs[end + 2]?.view.next[4], 0, 'less.next = moreHead.next: 2 → 6');
  assert.match(fs.at(-1)?.cap.en ?? '', /1 → 4 → 2 → 6 → 9$/);
});

test('lru-cache: updating 4 makes it fresh, so 9 pushes out 7: get(7) is -1, get(4) is 45', () => {
  const fs = run('lru-cache');
  const evict = fs.find((fr) => fr.line === 18);
  assert.equal(v(evict, 'node'), '7:70');
  assert.equal(v(fs.find((fr) => fr.line === 20), 'map'), '{4, 9}');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 7 || fr.line === 11).map((fr) => fr.view.returned.at(-1)),
    [-1, 45],
  );
  // Every unlink takes a node out with two links, every addFront puts one in with two more.
  assert.equal(fs.filter((fr) => fr.line === 22).length, 3);
  assert.equal(fs.filter((fr) => fr.line === 25).length, 5);
  assert.equal(fs.at(-1)?.line, 11);
});

test('reverse-nodes-in-k-group: two groups of 3 are reversed and sewn, the last 2 nodes are counted and never touched', () => {
  const fs = run('reverse-nodes-in-k-group');
  const sews = fs.filter((fr) => fr.line === 17).map((fr) => [v(fr, 'before'), v(fr, 'prev')]);
  assert.deepEqual(sews, [
    ['dummy', '7'],
    ['4', '2'],
  ]);
  // 8 → 5 → none from the first step to the last.
  for (const fr of fs) assert.deepEqual([fr.view.next[6], fr.view.next[7]], [7, null]);
  const short = fs.at(-2);
  assert.equal(short?.line, 7);
  assert.equal(v(short, 'end'), 'none');
  assert.deepEqual(short?.view.counted, [6, 7]);
  assert.match(short?.cap.en ?? '', /only 2 nodes left, fewer than k = 3/);
  assert.match(fs.at(-1)?.cap.en ?? '', /7 → 1 → 4 → 2 → 9 → 3 → 8 → 5/);
});
