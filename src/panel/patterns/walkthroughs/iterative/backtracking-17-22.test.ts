// 17 and 22 without recursion (MAR-289): what each layered run has to show, beyond the checks every other solution shares
// in iterative.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyAltRun, Frame } from '../../core.ts';
import { WALKTHROUGHS } from '../index.ts';

const altOf = async (slug: string): Promise<AnyAltRun> => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w?.alt, `${slug} has no other solution`);
  return (await w.alt.load()).default;
};
const v = (f: Frame<any> | undefined, k: string): string | undefined => f?.vars.find(([n]) => n === k)?.[1];

test('17 iterative: words grows 1 → 3 → 9, each layer is a level of the tree, the words come in the recursion\'s order', async () => {
  const a = await altOf('letter-combinations-of-a-phone-number');
  const fs = a.frames();
  assert.equal(v(fs[1], 'words'), '[""]');
  const layers = fs.filter((f) => a.code[f.line]?.trim().startsWith('words = next')).map((f) => v(f, 'words'));
  assert.deepEqual(layers, ['[d, e, f]', '[dt, du, dv, et, eu, ev, ft, fu, fv]']);
  // Nine adds in the second layer, d first: the words of one letter are grown one by one, in order.
  const adds = fs.filter((f) => f.line === 11).map((f) => v(f, 'next'));
  assert.equal(adds.length, 3 + 9);
  assert.equal(adds.at(-1), '[dt, du, dv, et, eu, ev, ft, fu, fv]');
  // While the second layer grows, the first is in words and the root is out of every list.
  const mid = fs.find((f) => f.line === 11 && v(f, 'word') === '"e"');
  assert.equal(mid?.view.st[''], 'out');
  assert.equal(mid?.view.st.e, 'cur');
  assert.equal(mid?.view.st.d, 'fr');
  assert.equal(mid?.view.st.ft, undefined, 'a word of the next layer drawn before it is made');
  const last = fs.at(-1);
  assert.match(a.code[last?.line ?? -1] ?? '', /return words/);
  assert.equal(a.answer?.(fs), '[dt, du, dv, et, eu, ev, ft, fu, fv]');
  assert.ok(fs.every((f) => f.calls === undefined), 'one function: no call stack');
});

test('22 iterative: layers of 1, 1, 2, 2, 2 strings; the five cut brackets are the recursion\'s cut branches', async () => {
  const a = await altOf('generate-parentheses');
  const fs = a.frames();
  const sizes = [fs[0], ...fs.filter((f) => f.line === 9)].map((f) => f?.view.layer.length);
  assert.deepEqual(sizes, [1, 1, 2, 2, 2]);
  const cuts = fs.filter((f) => (f.line === 5 || f.line === 7) && f.view.checked?.[1] === false).map((f) => f.cap.en.match(/"[()]+"(?= is cut)|no string starts/)?.[0]);
  assert.deepEqual(cuts, ['no string starts', '"((("', '"())"', '"(()("', '"()(("']);
  // Every cut bracket is a cut leaf of the recursion's tree, drawn as cut once it is ruled out.
  const end = fs.at(-1)?.view.st ?? {};
  for (const id of [')', '(((', '())', '(()(', '()((']) assert.equal(end[id], 'alt', id);
  assert.equal(v(fs.at(-2), 'layer'), '[("(())", 2, 2), ("()()", 2, 2)]');
  assert.equal(a.answer?.(fs), '["(())", "()()"]');
  assert.ok(fs.every((f) => f.calls === undefined), 'one function: no call stack');
});
