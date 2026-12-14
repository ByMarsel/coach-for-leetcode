import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defineRunTests } from '../run-checks.ts';
import w from './copy-list-with-random-pointer.ts';
import type { Target } from './copy-list-with-random-pointer.ts';

type View = {
  made: boolean[];
  next: (Target | undefined)[];
  random: (Target | undefined)[];
  at: number | null;
  hot: ['next' | 'random', number] | null;
  busy: number | null;
  done: boolean;
};

defineRunTests('copy-list-with-random-pointer walkthrough', w, { allLinesRun: false });

const fs = w.frames();
const view = (i: number): View => fs[i]?.view as View;
// The second pass starts where node goes back to the head.
const pass2 = fs.findIndex((fr) => fr.line === 6);

test('copy-list-with-random-pointer: pass 1 makes the copies one by one, with no links', () => {
  assert.ok(pass2 > 0, 'no second pass');
  let made = 0;
  for (let i = 0; i < pass2; i++) {
    const v = view(i);
    assert.ok(v.next.every((t) => t === undefined) && v.random.every((t) => t === undefined), `step ${i + 1}: a link in pass 1`);
    const now = v.made.filter(Boolean).length;
    if (fs[i]?.line === 4) {
      assert.equal(now, made + 1, `step ${i + 1}: line 4 makes one copy`);
      // In list order: the copy made is the node the run stands on.
      assert.equal(v.made.lastIndexOf(true), made);
      assert.equal(v.at, made);
    } else assert.equal(now, made, `step ${i + 1}: a copy made off line 4`);
    made = now;
  }
  assert.equal(made, 4, 'every node has its copy before pass 2');
});

test('copy-list-with-random-pointer: pass 2 sets one link per step, next on line 8 and random on line 9', () => {
  const links = (v: View): string => JSON.stringify([v.next, v.random]);
  const set = (v: View): number => [...v.next, ...v.random].filter((t) => t !== undefined).length;
  for (let i = pass2 + 1; i < fs.length; i++) {
    const before = view(i - 1);
    const now = view(i);
    const line = fs[i]?.line;
    if (line === 8 || line === 9) {
      assert.equal(set(now), set(before) + 1, `step ${i + 1}: one link`);
      const k = line === 8 ? 'next' : 'random';
      assert.deepEqual(now.hot, [k, now.at], `step ${i + 1}: the link set is ${k} of the node's copy`);
      assert.equal(now[k][now.at ?? -1] === undefined, false);
    } else assert.equal(links(now), links(before), `step ${i + 1}: links change off lines 8 and 9`);
  }
});

test('copy-list-with-random-pointer: the copy mirrors the list and never points into it', () => {
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  const v = view(fs.length - 1);
  assert.deepEqual(v.next, [['copy', 1], ['copy', 2], ['copy', 3], null]);
  // random: 3 → 5, 8 → 3, 5 → none, 1 → itself.
  assert.deepEqual(v.random, [['copy', 2], ['copy', 0], null, ['copy', 3]]);
  assert.ok(w.check(fs).ok);
});

test('copy-list-with-random-pointer: check() catches a link into the original list', () => {
  const last = fs.at(-1);
  assert.ok(last);
  const v = last.view as View;
  const bad = { ...last, view: { ...v, random: [['orig', 2] as Target, ...v.random.slice(1)] } };
  const r = w.check([...fs.slice(0, -1), bad]);
  assert.equal(r.ok, false);
  assert.match(r.msg ?? '', /original/);
});
