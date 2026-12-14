// What each union-find walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyWalkthrough, Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';

const SLUGS = ['find-if-path-exists-in-graph', 'number-of-provinces', 'redundant-connection', 'satisfiability-of-equality-equations', 'accounts-merge'];
const get = (slug: string): AnyWalkthrough => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w;
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('union-find walkthroughs: the card’s problems in the card’s order', () => {
  assert.deepEqual(
    WALKTHROUGHS.filter((w) => w.pattern === 'union-find').map((w) => w.slug),
    SLUGS,
  );
});

for (const slug of SLUGS)
  test(`${slug}: find runs on its own lines, and its steps say what those lines do`, () => {
    const w = get(slug);
    for (const [i, fr] of w.frames().entries()) {
      const code = w.code[fr.line]?.trim();
      const at = `step ${i + 1}`;
      if (fr.cap.en.startsWith('Return the root')) assert.equal(code, 'return x', at);
      if (fr.cap.en.startsWith('Go up')) assert.equal(code, 'x = parent[x]', at);
      if (/^x = \S+ is (not )?a root/.test(fr.cap.en)) assert.equal(code, 'while parent[x] is not x:', at);
      if (code === 'return x') assert.match(fr.cap.en, /^Return the root/, at);
    }
  });

test('find-if-path-exists-in-graph: no edge 0–3, yet find(3) climbs 3 → 2 → 0 and the answer is true', () => {
  const fs = get('find-if-path-exists-in-graph').frames();
  const rootD = fs.findIndex((fr) => fr.line === 8 && v(fr, 'rootD') === '0');
  assert.ok(rootD > 0);
  // The climb right before it: x goes 3, 2, 0.
  const climb = fs.slice(fs.findIndex((fr) => fr.line === 8), rootD).filter((fr) => v(fr, 'x') !== '–');
  assert.deepEqual([...new Set(climb.map((fr) => v(fr, 'x')))], ['3', '2', '0']);
  assert.deepEqual(fs[rootD - 1]?.view.hot, [3, 2]);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(last?.view.answer, true);
  assert.equal(v(last, 'rootS'), '0');
  // Vertex 4 has no edges and stays a group of its own.
  assert.equal(last?.view.parent[4], 4);
});

test('number-of-provinces: four 1s above the diagonal, three merges, and 1–2 is already one province', () => {
  const fs = get('number-of-provinces').frames();
  assert.deepEqual(
    fs.filter((fr) => fr.line === 3).map((fr) => [v(fr, 'i'), v(fr, 'j')]),
    [
      ['0', '1'],
      ['0', '2'],
      ['1', '2'],
      ['3', '4'],
    ],
  );
  assert.equal(fs.filter((fr) => fr.line === 8).length, 3);
  const same = fs.find((fr) => fr.line === 6 && v(fr, 'i') === '1');
  assert.deepEqual([v(same, 'rootI'), v(same, 'rootJ'), v(same, 'provinces')], ['0', '0', '3']);
  assert.equal(fs.filter((fr) => fr.line === 6 && v(fr, 'rootI') === v(fr, 'rootJ')).length, 1);
  assert.match(same?.cap.en ?? '', /one province already/);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'provinces'), '2');
});

test('redundant-connection: 3–1 closes the cycle once find(3) reaches 1, and 4–5 is never looked at', () => {
  const fs = get('redundant-connection').frames();
  const hit = fs.find((fr) => fr.line === 5 && v(fr, 'rootA') === v(fr, 'rootB'));
  assert.deepEqual([v(hit, 'a'), v(hit, 'b'), v(hit, 'rootA')], ['3', '1', '1']);
  assert.equal(fs.filter((fr) => fr.line === 5).length, 4, 'four edges are checked');
  assert.ok(!fs.some((fr) => v(fr, 'a') === '4' && v(fr, 'b') === '5'), '4–5 is read');
  // Before 3–1 the tree is two levels deep: 4 → 3 → 1.
  assert.deepEqual(hit?.view.parent, [0, 0, 0, 2, 4]);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.match(last?.cap.en ?? '', /^Return \[3, 1\]\. 4–5 is never looked at/);
});

test('satisfiability-of-equality-equations: equalities first, so c != a fails though it came before b == c', () => {
  const fs = get('satisfiability-of-equality-equations').frames();
  // When c != a is read in the first pass, c is still a group of its own: checked there, it would pass.
  const early = fs.find((fr) => fr.line === 2 && v(fr, 'u') === 'c');
  assert.equal(v(early, 'parent'), '{a: a, b: a, c: c, d: d}');
  // The second pass only starts once every equality is in.
  const second = fs.findIndex((fr) => fr.line === 8);
  assert.equal(v(fs[second], 'parent'), '{a: a, b: a, c: a, d: d}');
  assert.ok(!fs.slice(0, second).some((fr) => fr.line >= 8 && fr.line <= 13));
  // d != b holds, c != a does not.
  const checks = fs.filter((fr) => fr.line === 12).map((fr) => [v(fr, 'u'), v(fr, 'v'), v(fr, 'rootU'), v(fr, 'rootV')]);
  assert.deepEqual(checks, [
    ['d', 'b', 'd', 'a'],
    ['c', 'a', 'a', 'a'],
  ]);
  const last = fs.at(-1);
  assert.equal(last?.line, 13);
  assert.equal(last?.view.failed, 2);
  assert.match(last?.cap.en ?? '', /before "b==c", it would have passed/);
});

test('accounts-merge: account 2 joins account 0 through account 1; account 3, another Ann, stays apart', () => {
  const fs = get('accounts-merge').frames();
  const joins = fs.filter((fr) => fr.line === 10).map((fr) => [v(fr, 'rootO'), v(fr, 'rootI'), v(fr, 'email')]);
  assert.deepEqual(joins, [
    ['0', '1', 'ann@work'],
    ['0', '2', 'a.k@uni'],
  ]);
  // The second join climbs from account 1, which had a.k@uni first, to its root 0.
  const via = fs.find((fr) => fr.line === 9 && v(fr, 'rootI') === '2');
  assert.match(via?.cap.en ?? '', /shares no email with account 0, but reaches it through account 1/);
  const last = fs.at(-1);
  assert.equal(last?.line, 15);
  assert.deepEqual(last?.view.parent, [0, 0, 0, 3]);
  assert.deepEqual(last?.view.groups, [
    [0, ['ann@home', 'ann@work', 'a.k@uni', 'ak@mail']],
    [3, ['ann@x']],
  ]);
  assert.match(last?.cap.en ?? '', /\["Ann", "a\.k@uni", "ak@mail", "ann@home", "ann@work"\], \["Ann", "ann@x"\]/);
  // Repeated emails are kept once.
  assert.equal(fs.filter((fr) => fr.line === 14 && /is there already/.test(fr.cap.en)).length, 2);
});
