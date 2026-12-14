// 78 Subsets and 90 Subsets II without recursion (MAR-289): what each run built round by round has to show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyAltRun, Frame } from '../../core.ts';
import { WALKTHROUGHS } from '../index.ts';

const altOf = async (slug: string): Promise<AnyAltRun> => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w?.alt, slug);
  return (await w.alt.load()).default;
};
const varOf = (f: Frame<unknown> | undefined, k: string): string | undefined => f?.vars.find(([n]) => n === k)?.[1];
const count = (results: string | undefined): number => (JSON.parse(results ?? '[]') as unknown[]).length;
const inWidth = (a: AnyAltRun): void => {
  for (const fr of a.frames())
    for (const m of a.render(fr.view, 'en').matchAll(/\b(?:x|x1|x2)="(-?[\d.]+)"/g)) assert.ok(Number(m[1]) >= 0 && Number(m[1]) <= 360, m[0]);
};

test('78 iterative: each round doubles the list, 1 → 2 → 4 → 8, and copies only the subsets there before it', async () => {
  const a = await altOf('subsets');
  const fs = a.frames();
  assert.deepEqual(fs.filter((f) => f.line === 3).map((f) => varOf(f, 'size')), ['1', '2', '4']);
  assert.deepEqual(fs.filter((f) => f.line === 2).map((f) => count(varOf(f, 'results'))), [1, 2, 4]);
  assert.equal(count(varOf(fs.at(-1), 'results')), 8);
  // Within a round i never reaches the copies the round adds.
  for (const f of fs.filter((x) => x.line === 4)) assert.ok(Number(varOf(f, 'i')) < Number(varOf(f, 'size')));
  assert.equal(varOf(fs.at(-1), 'results'), '[[], [2], [5], [2, 5], [8], [2, 8], [5, 8], [2, 5, 8]]');
  assert.equal(a.anyOrder, true);
  assert.ok(fs.every((f) => f.calls === undefined), 'one function: no call stack');
  assert.match(a.complexity.en, /Memory O\(1\)/);
  inWidth(a);
});

test('78 iterative: each new subset lights up in the tree as the child of the one it copies', async () => {
  const a = await altOf('subsets');
  const fs = a.frames();
  for (const f of fs.filter((x) => x.line === 5)) {
    const st: Record<string, string> = f.view.st;
    const cur = Object.keys(st).filter((id) => st[id] === 'cur');
    const from = Object.keys(st).filter((id) => st[id] === 'fr');
    assert.equal(cur.length, 1);
    assert.equal(from.length, 1);
    assert.equal(cur[0]?.slice(0, -1), from[0], `${cur[0]} hangs under ${from[0]}`);
    assert.equal(f.view.ed[cur[0] ?? ''], 'cur');
  }
  // In the end all 8 nodes of the tree are found.
  assert.equal(Object.values(fs.at(-1)?.view.st ?? {}).filter((s) => s === 'done').length, 8);
});

test('90 iterative: the second 3 copies only [3] and [1, 3]; [ ] and [1] are skipped as the cut branches', async () => {
  const a = await altOf('subsets-ii');
  const fs = a.frames();
  assert.deepEqual(fs.filter((f) => f.line === 8).map((f) => varOf(f, 'size')), ['1', '2', '4']);
  // Only the second 3 is a repeat, and it starts at the last round's subsets.
  assert.deepEqual(fs.filter((f) => f.line === 7).map((f) => varOf(f, 'start')), ['2']);
  const copied = fs.filter((f) => f.line === 9 && varOf(f, 'i') === '2').map((f) => varOf(f, 'j'));
  assert.deepEqual(copied, ['2', '3']);
  const last = varOf(fs.at(-1), 'results');
  assert.equal(last, '[[], [1], [3], [1, 3], [3, 3], [1, 3, 3]]');
  const keys = (JSON.parse(last ?? '[]') as number[][]).map((s) => s.join());
  assert.equal(new Set(keys).size, keys.length, 'a subset twice');
  // The skipped copies are the recursion's cut branches: [3] by the second 3 (node 2) and [1, 3] (node 02).
  const skip = fs.find((f) => f.line === 7);
  assert.equal(skip?.view.st['2'], 'alt');
  assert.equal(skip?.view.st['02'], 'alt');
  assert.deepEqual(
    skip?.view.results.map(([, s]: [string, string]) => s),
    ['out', 'out', 'done', 'done'],
  );
  assert.equal(fs.at(-1)?.view.st['2'], 'alt', 'the cut stays drawn');
  assert.equal(fs.filter((f) => f.view.st['2'] === 'alt').length, fs.length - fs.indexOf(skip!));
  assert.equal(a.anyOrder, true);
  assert.ok(fs.every((f) => f.calls === undefined), 'one function: no call stack');
  inWidth(a);
});
