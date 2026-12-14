import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS } from '../index.ts';
import { PRACTICE } from '../problems.ts';
import { bilingual, defineRunTests, howOk } from '../run-checks.ts';
import { WALKTHROUGHS } from './index.ts';

test('walkthroughs have distinct slugs', () => {
  assert.ok(WALKTHROUGHS.length > 0);
  assert.equal(new Set(WALKTHROUGHS.map((w) => w.slug)).size, WALKTHROUGHS.length);
});

for (const w of WALKTHROUGHS) {
  test(`${w.slug}: a problem practised on its card`, () => {
    assert.ok(PATTERNS.some((p) => p.id === w.pattern), `no card ${w.pattern}`);
    assert.ok(
      PRACTICE.some((pr) => pr.slug === w.slug && pr.pattern === w.pattern),
      `${w.slug} is not in the problems of ${w.pattern} in problems.ts`,
    );
  });

  test(`${w.slug}: the problem retold, why it works and its cost, in English and Russian`, () => {
    for (const t of [w.retold, w.complexity]) assert.ok(bilingual(t));
    assert.ok(howOk(w.why), 'why');
    assert.ok(w.why.en.length >= 2 && w.why.en.length <= 3, `${w.why.en.length} points on why it works`);
    for (const s of [w.complexity.en, w.complexity.ru]) assert.match(s, /O\(/, 'complexity in O-notation');
  });

  defineRunTests(`${w.slug} walkthrough`, w, { allLinesRun: false });

  test(`${w.slug}: most of the pseudocode runs`, () => {
    const ran = new Set(w.frames().map((fr) => fr.line));
    const body = w.code.map((ln, i) => [ln, i] as const).filter(([ln, i]) => i > 0 && ln.trim());
    assert.ok(ran.size >= body.length * 0.75, `only ${ran.size} of ${body.length} lines run`);
  });

  test(`${w.slug}: the run ends on a return`, () => {
    const last = w.frames().at(-1);
    assert.match(w.code[last?.line ?? -1] ?? '', /^\s*return\b/);
  });
}

test('container-with-most-water: best becomes 30 where 30 is found, mid-run, and then stays', () => {
  const w = WALKTHROUGHS.find((x) => x.slug === 'container-with-most-water');
  assert.ok(w);
  const fs = w.frames();
  const v = (i: number, k: string) => fs[i]?.vars.find(([n]) => n === k)?.[1];
  const found = fs.findIndex((_, i) => v(i, 'area') === '30');
  const raised = fs.findIndex((_, i) => v(i, 'best') === '30');
  assert.ok(found > 0, 'area 30 never comes up');
  // The step right after the area line updates best: the history shows best → 30 there.
  assert.equal(raised, found + 1);
  assert.equal(fs[raised]?.line, 7);
  // Not on the first pair and not at the end: smaller containers come before and after it.
  assert.notEqual(v(found - 1, 'best'), '0');
  assert.ok(fs.slice(raised + 1).some((_, i) => v(raised + 1 + i, 'area') !== '30'), 'no container is checked after 30');
  for (let i = raised; i < fs.length; i++) assert.equal(v(i, 'best'), '30', `step ${i + 1}`);
});
