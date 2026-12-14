// What the graph walkthroughs of the dfs card have to show on their run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import cloneGraph from './clone-graph.ts';
import evaluateDivision from './evaluate-division.ts';

const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];
const fns = (fr: Frame<any> | undefined): string[] => fr?.calls?.stack.map((c) => `${c.fn}(${c.args})`) ?? [];

test('clone-graph: 1′ goes into the map before any neighbour, the walk round the triangle takes it from there, and 3 is copied once', () => {
  const fs = cloneGraph.frames();
  // Every node is copied exactly once.
  assert.deepEqual(fs.filter((fr) => fr.line === 7).map((fr) => v(fr, 'node')), ['1', '2', '3', '4', '5']);
  // copies[1] is set before clone(1) calls anything.
  const stored = fs.findIndex((fr) => fr.line === 8 && v(fr, 'node') === '1');
  const firstInner = fs.findIndex((fr) => fns(fr).length === 3);
  assert.ok(stored >= 0 && stored < firstInner, 'copies[1] is set after the first neighbour call');
  assert.equal(v(fs[stored], 'copies'), '{1: 1′}');
  // 1 → 2 → 3 and back to 1: clone(1) still waits at the bottom of the stack, and the new call hands 1′ back.
  const ring = fs.findIndex((fr) => fr.line === 5 && fns(fr).join(' > ') === 'cloneGraph(1) > clone(1) > clone(2) > clone(3) > clone(1)');
  assert.ok(ring > 0, 'the walk never comes round to 1');
  assert.match(fs[ring]?.cap.en ?? '', /1 → 2 → 3 → 1, round the triangle/);
  assert.equal(fs[ring + 1]?.line, 6);
  assert.equal(fs[ring + 1]?.calls?.stack.at(-1)?.ret, '1′');
  assert.match(fs[ring + 1]?.cap.en ?? '', /1, 2, 3, 1, 2, … forever/);
  assert.equal(fs[ring + 1]?.view.made.length, 3, 'a second copy of 1');
  assert.equal(fs[ring + 2]?.calls?.back, '1′');
  // 3 is reached from 2 first, then from 1 on the other side of the triangle: the second time it comes from the map.
  const at3 = fs.filter((fr) => fr.line === 5 && fns(fr).at(-1) === 'clone(3)').map((fr) => fns(fr).at(-2));
  assert.deepEqual(at3, ['clone(2)', 'clone(4)', 'clone(1)']);
  const late = fs.findIndex((fr) => fr.line === 5 && fns(fr).join(' > ') === 'cloneGraph(1) > clone(1) > clone(3)');
  assert.match(fs[late]?.cap.en ?? '', /reached it from 2 earlier/);
  assert.equal(fs[late + 1]?.calls?.stack.at(-1)?.ret, '3′');
  // The copy has the original's shape: each copy's neighbours as the original's.
  const arrows: string[] = fs.at(-1)?.view.arrows ?? [];
  assert.deepEqual([...arrows].sort(), ['1>2', '1>3', '2>1', '2>3', '3>1', '3>2', '3>4', '4>3', '4>5', '5>4']);
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, '1′');
});

test('evaluate-division: two arrows per equation, a dead end backed out of, and -1 for an unknown variable', () => {
  const fs = evaluateDivision.frames();
  const built = fs.filter((fr) => fr.line === 3 || fr.line === 4).map((fr) => fr.view.fresh);
  assert.deepEqual(built, ['p>r', 'r>p', 'r>u', 'u>r', 'r>s', 's>r']);
  assert.match(fs.find((fr) => fr.line === 4)?.cap.en ?? '', /1 \/ 5 = 0\.2/);
  // p / s: the walk tries u first; u is a dead end and returns -1, then r goes on to s.
  const dead = fs.findIndex((fr) => fr.line === 22 && v(fr, 'node') === 'u');
  const reached = fs.findIndex((fr) => fr.line === 14 && v(fr, 'node') === 's');
  assert.ok(dead > 0 && dead < reached, 'u is not a dead end before s');
  assert.equal(fs[dead]?.calls?.stack.at(-1)?.ret, '-1');
  assert.equal(fs[dead + 1]?.calls?.back, 'rest = -1');
  assert.equal(fs[dead + 2]?.line, 20);
  assert.equal(fs[dead + 3]?.line, 17);
  assert.equal(v(fs[dead + 3], 'next'), 's');
  // The products on the way back: 4 × 1, then 5 × 4; for s / p the reverse weights, 0.2 × 1, then 0.25 × 0.2.
  const returns = fs.filter((fr) => fr.line === 21).map((fr) => fr.calls?.stack.at(-1)?.ret);
  assert.deepEqual(returns, ['4', '20', '0.2', '0.05']);
  // p / q: q is in no equation, so no dfs runs for it.
  const lastQuery = fs.findIndex((fr) => fr.line === 6 && v(fr, 'end') === 'q');
  assert.ok(lastQuery > 0);
  assert.ok(fs.slice(lastQuery).every((fr) => fns(fr).length === 1), 'dfs runs for p / q');
  assert.equal(v(fs.at(-1), 'answers'), '[20, 0.05, -1]');
});
