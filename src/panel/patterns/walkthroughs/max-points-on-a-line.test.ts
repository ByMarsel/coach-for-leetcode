import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defineRunTests } from '../run-checks.ts';
import w from './max-points-on-a-line.ts';

defineRunTests('max-points-on-a-line walkthrough', w, { allLinesRun: false });

const POINTS: [number, number][] = [
  [1, 1],
  [2, 3],
  [4, 2],
  [3, 5],
  [0, 4],
  [5, 9],
];

const v = (fr: { vars: [string, string][] } | undefined, k: string) => fr?.vars.find(([n]) => n === k)?.[1];

test('max-points-on-a-line: our example has 4 points on one line, by brute force', () => {
  let most = 0;
  for (const [i, [x1, y1]] of POINTS.entries())
    for (const [x2, y2] of POINTS.slice(i + 1)) {
      const on = POINTS.filter(([x, y]) => (x2 - x1) * (y - y1) === (y2 - y1) * (x - x1)).length;
      most = Math.max(most, on);
    }
  assert.equal(most, 4);
  const last = w.frames().at(-1);
  assert.equal(last?.line, 8);
  assert.equal(v(last, 'best'), '4');
});

test('max-points-on-a-line: best turns 4 while p is (1, 1) and never changes after', () => {
  const fs = w.frames();
  const raised = fs.findIndex((fr) => v(fr, 'best') === '4');
  assert.ok(raised > 0, 'best never becomes 4');
  assert.equal(v(fs[raised], 'p'), '(1, 1)');
  assert.equal(fs[raised]?.line, 7);
  assert.equal(v(fs[raised - 1], 'best'), '1');
  for (let i = raised; i < fs.length; i++) assert.equal(v(fs[i], 'best'), '4', `step ${i + 1}`);
});

test('max-points-on-a-line: every pair is looked at once, and only with the later point as q', () => {
  const fs = w.frames();
  const pairs = fs.filter((fr) => fr.line === 4).map((fr) => `${v(fr, 'p')} ${v(fr, 'q')}`);
  assert.equal(pairs.length, (POINTS.length * (POINTS.length - 1)) / 2);
  assert.equal(new Set(pairs).size, pairs.length);
  const order = POINTS.map(([x, y]) => `(${x}, ${y})`);
  for (const pr of pairs) {
    const [p, q] = pr.split(') (').map((s, k) => (k === 0 ? `${s})` : `(${s}`));
    assert.ok(order.indexOf(p ?? '') < order.indexOf(q ?? ''), pr);
  }
});

test('max-points-on-a-line: slopes are reduced and signed one way, so 4/2 lands on 2/1 and 1/-2 on -1/2', () => {
  const fs = w.frames();
  const counts = fs.filter((fr) => fr.line === 5).map((fr) => v(fr, 'count') ?? '');
  // From (1, 1): three points on 2/1, the third of them after 4/2 and 8/4 reduce.
  assert.ok(counts.includes('{2/1: 3, 1/3: 1, -3/1: 1}'), counts.join(' | '));
  // From (2, 3): (4, 2) and (0, 4) share -1/2.
  assert.ok(counts.includes('{-1/2: 2, 2/1: 2}'), counts.join(' | '));
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  for (const c of counts)
    for (const [, a, b] of c.matchAll(/(-?\d+)\/(-?\d+)/g)) {
      const dy = Number(a);
      const dx = Number(b);
      assert.equal(gcd(dx, dy), 1, `${dy}/${dx} is not reduced`);
      assert.ok(dx > 0 || (dx === 0 && dy === 1), `${dy}/${dx} is not signed one way`);
    }
});
