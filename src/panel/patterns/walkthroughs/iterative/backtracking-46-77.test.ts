// 46 Permutations and 77 Combinations without recursion (MAR-289): what each run has to show. The checks every other
// solution passes are in iterative.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyAltRun, AnyWalkthrough } from '../../core.ts';
import { WALKTHROUGHS } from '../index.ts';

const load = async (slug: string): Promise<[AnyWalkthrough, AnyAltRun]> => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w?.alt, slug);
  return [w, (await w.alt.load()).default];
};
const [perm, permAlt] = await load('permutations');
const [comb, combAlt] = await load('combinations');
const varOf = (f: { vars: [string, string][] } | undefined, k: string): string | undefined => f?.vars.find(([n]) => n === k)?.[1];
const xOf = (svg: string): number[] => [...svg.matchAll(/\b(?:x|x1|x2)="(-?[\d.]+)"/g)].map((m) => Number(m[1]));

test('46 iterative: rounds of 1 → 3 → 6 → 6 orders, each made once, and no call stack', () => {
  const fs = permAlt.frames();
  const sizes = fs.filter((f) => /^\s*perms = /.test(permAlt.code[f.line] ?? '')).map((f) => (JSON.parse(varOf(f, 'perms') ?? '[]') as number[][]).length);
  assert.deepEqual(sizes, [1, 3, 6, 6]);
  const added = fs.filter((f) => /next\.add/.test(permAlt.code[f.line] ?? '')).length;
  assert.equal(added, 3 + 6 + 6, 'one add per order of each round');
  assert.ok(fs.every((f) => f.calls === undefined));
  assert.equal(permAlt.anyOrder, true);
  // The orders come sorted, unlike the swaps of the recursion: the same set, another order.
  const mine = permAlt.answer?.(fs);
  const theirs = perm.frames().at(-1)?.calls?.stack[0]?.ret;
  assert.equal(mine, '[[4, 5, 6], [4, 6, 5], [5, 4, 6], [5, 6, 4], [6, 4, 5], [6, 5, 4]]');
  assert.notEqual(mine, theirs);
  // Every order it makes is a node of the recursive walkthrough's tree.
  const drawn = new Set(fs.flatMap((f) => Object.keys(f.view.st)));
  assert.equal(drawn.size, 1 + 3 + 6 + 6);
  for (const fr of fs) for (const x of xOf(permAlt.render(fr.view, 'en'))) assert.ok(x >= 0 && x <= 360, String(x));
});

test('77 iterative: states come off the stack in the recursion\'s call order, at most 4 at once, cut branches never pushed', () => {
  const fs = combAlt.frames();
  const pops = fs.filter((f) => /stack\.pop\(\)/.test(combAlt.code[f.line] ?? '')).map((f) => varOf(f, 'path'));
  // The recursion's calls of choose, in the order they start: the path each one is called with, which the call notes.
  const calls = comb
    .frames()
    .flatMap((f, i, all) => {
      const top = f.calls?.stack.at(-1);
      const was = all[i - 1]?.calls?.stack ?? [];
      if (top?.fn !== 'choose' || was.some((c) => c.id === top.id)) return [];
      assert.equal(top.note?.[0], 'path', `choose(${top.args}) notes no path`);
      return [top.note?.[1]];
    });
  assert.deepEqual(pops, ['[]', '[1]', '[1, 2]', '[1, 2, 3]', '[1, 2, 4]', '[1, 3]', '[1, 3, 4]', '[2]', '[2, 3]', '[2, 3, 4]']);
  assert.deepEqual(pops, calls, 'the states come off in the order the recursion makes its calls');
  const sizes = fs.map((f) => (varOf(f, 'stack')?.match(/\(/g) ?? []).length);
  assert.equal(Math.max(...sizes), 4);
  const pushed = fs.filter((f) => /stack\.push/.test(combAlt.code[f.line] ?? '')).map((f) => varOf(f, 'x'));
  assert.deepEqual(pushed, ['2', '1', '3', '2', '4', '3', '4', '3', '4']);
  // [3], [4], [1, 4] and [2, 4] would leave no room for the rest: drawn as cut, never on the stack.
  const last = fs.at(-1);
  for (const id of ['3', '4', '14', '24']) assert.equal(last?.view.st[id], 'alt', id);
  for (const f of fs) assert.doesNotMatch(varOf(f, 'stack') ?? '', /\[3\]|\[4\]|\[1, 4\]|\[2, 4\]/);
  assert.equal(combAlt.answer?.(fs), comb.frames().at(-1)?.calls?.stack[0]?.ret);
  assert.ok(!combAlt.anyOrder);
  for (const fr of fs) for (const x of xOf(combAlt.render(fr.view, 'ru'))) assert.ok(x >= 0 && x <= 360, String(x));
});
