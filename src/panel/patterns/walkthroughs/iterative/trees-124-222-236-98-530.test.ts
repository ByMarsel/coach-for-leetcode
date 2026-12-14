// The trees batch (MAR-287): what each solution without recursion has to show on its run. The shared checks (the same
// answer as the recursive run, no function calling itself, lazy loading) are in iterative.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyAltRun, AnyWalkthrough, Frame } from '../../core.ts';
import { WALKTHROUGHS } from '../index.ts';

const SLUGS = [
  'validate-binary-search-tree',
  'minimum-absolute-difference-in-bst',
  'lowest-common-ancestor-of-a-binary-tree',
  'count-complete-tree-nodes',
  'binary-tree-maximum-path-sum',
];
const walkthroughOf = (slug: string): AnyWalkthrough => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, slug);
  return w;
};
const ALTS = new Map<string, AnyAltRun>(
  await Promise.all(SLUGS.map(async (slug) => [slug, (await walkthroughOf(slug).alt?.load())?.default] as [string, AnyAltRun])),
);
const altOf = (slug: string): AnyAltRun => {
  const a = ALTS.get(slug);
  assert.ok(a, `${slug} has no solution without recursion`);
  return a;
};
const varOf = (f: Frame<unknown> | undefined, k: string): string | undefined => f?.vars.find(([n]) => n === k)?.[1];
const code = (a: AnyAltRun, f: Frame<unknown>): string => (a.code[f.line] ?? '').trim();

// What the player's switch needs from each walkthrough: the id and label of the other solution, and a file that loads
// a run of its own. The press itself is the shared switch of MAR-274 (site/app/Solution.tsx), which shows the loaded
// run in place of the recursive one; this batch does not change it.
test('all five walkthroughs offer a solution without recursion, under the id iterative, that loads a run of its own', () => {
  for (const slug of SLUGS) {
    const w = walkthroughOf(slug);
    assert.equal(w.alt?.id, 'iterative', slug);
    assert.deepEqual(w.alt?.label, { en: 'Iterative', ru: 'Без рекурсии' }, slug);
    const a = altOf(slug);
    assert.notDeepEqual(a.code, w.code, `${slug}: the loaded run has its own pseudocode`);
    assert.ok(a.frames().length > 0, slug);
  }
});

// What of a drawing lies outside the view box, across and down: rectangles with their width and height, circles with
// their radius, lines at both ends, and text by its anchor and length. The drawings' text is monospace, 0.6em a
// character: 11px for the small classes (ts, sm), 13px for other classed text, 14px for a value inside a cell.
const W = 360;
const outside = (svg: string): string[] => {
  const h = Number(/viewBox="0 0 \d+ ([\d.]+)"/.exec(svg)?.[1]);
  const num = (tag: string, k: string): number => Number(new RegExp(`\\s${k}="(-?[\\d.]+)"`).exec(tag)?.[1] ?? 0);
  const out: string[] = [];
  const check = (lo: number, hi: number, top: number, bottom: number, what: string): void => {
    if (lo < -0.5 || hi > W + 0.5 || top < -0.5 || bottom > h + 0.5) out.push(`${what}: x ${lo.toFixed(1)}…${hi.toFixed(1)}, y ${top.toFixed(1)}…${bottom.toFixed(1)}`);
  };
  for (const [tag] of svg.matchAll(/<rect\b[^>]*>/g)) {
    const x = num(tag, 'x');
    const y = num(tag, 'y');
    check(x, x + num(tag, 'width'), y, y + num(tag, 'height'), tag);
  }
  for (const [tag] of svg.matchAll(/<circle\b[^>]*>/g)) {
    const r = num(tag, 'r');
    check(num(tag, 'cx') - r, num(tag, 'cx') + r, num(tag, 'cy') - r, num(tag, 'cy') + r, tag);
  }
  for (const [tag] of svg.matchAll(/<line\b[^>]*>/g)) {
    const xs = [num(tag, 'x1'), num(tag, 'x2')];
    const ys = [num(tag, 'y1'), num(tag, 'y2')];
    check(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), tag);
  }
  for (const [, attrs = '', body = ''] of svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)) {
    const cls = / class="([^"]*)"/.exec(attrs)?.[1];
    const size = cls === undefined ? 14 : /\b(ts|sm)\b/.test(cls) ? 11 : 13;
    const len = body.replace(/&(amp|lt|gt);/g, '_').length * size * 0.6;
    const x = num(attrs, 'x');
    const y = num(attrs, 'y');
    const anchor = / text-anchor="(\w+)"/.exec(attrs)?.[1] ?? 'start';
    const lo = anchor === 'middle' ? x - len / 2 : anchor === 'end' ? x - len : x;
    check(lo, lo + len, y - size / 2, y + size / 2, `text «${body}»`);
  }
  return out;
};

test('the bounds check catches a rectangle, a circle and a text that run past the view box', () => {
  const box = (s: string): string => `<svg class="anim" viewBox="0 0 360 100">${s}</svg>`;
  assert.deepEqual(
    outside(box('<rect x="300" y="10" width="40" height="30" rx="5"/><circle cx="20" cy="50" r="16"/><text class="t" x="180" y="50" text-anchor="middle">fits</text>')),
    [],
  );
  assert.equal(outside(box('<rect x="350" y="10" width="30" height="30" rx="5"/>')).length, 1, 'a rectangle 20 past the right edge');
  assert.equal(outside(box('<circle cx="10" cy="50" r="16"/>')).length, 1, 'a circle past the left edge');
  assert.equal(outside(box('<rect x="10" y="80" width="30" height="30"/>')).length, 1, 'a rectangle past the bottom');
  assert.equal(outside(box('<text class="th" x="350" y="50" text-anchor="start">best = 19</text>')).length, 1, 'a text running off the right edge');
  assert.equal(outside(box('<text class="th sm" x="4" y="50" text-anchor="end">p</text>')).length, 1, 'a text ending left of the edge');
});

for (const slug of SLUGS) {
  test(`${slug} iterative: one function with no call stack, and every drawing stays inside the view box`, () => {
    const a = altOf(slug);
    const fs = a.frames();
    assert.ok(fs.every((f) => f.calls === undefined), 'a call stack on a solution without calls');
    assert.equal(a.code.filter((ln) => ln.startsWith('function ')).length, 1);
    for (const ln of a.code) assert.ok(ln.length <= 57, `${ln.length} characters: ${ln}`);
    for (const f of fs)
      for (const lang of ['en', 'ru'] as const)
        assert.deepEqual(outside(a.render(f.view, lang)), [], `${lang}, step ${fs.indexOf(f) + 1}: ${f.cap.en}`);
    assert.match(a.complexity.en, /No recursion|no call stack/);
  });
}

// The two in-order walks: what comes off the stack, in order.
const popped = (a: AnyAltRun): string[] => a.frames().filter((f) => code(a, f) === 'node = stack.pop()').map((f) => varOf(f, 'node') ?? '');

test('98 iterative: 5, 10 and 6 come off the stack; 6 ≤ 10 returns false with 15 still waiting and 20 never reached', () => {
  const a = altOf('validate-binary-search-tree');
  const fs = a.frames();
  assert.deepEqual(popped(a), ['5', '10', '6']);
  const last = fs.at(-1);
  assert.equal(code(a, last as Frame<unknown>), 'return false');
  assert.equal(varOf(last, 'stack'), '[15]');
  assert.equal(varOf(last, 'prev'), '10');
  // 20 (node 4) is never node and never on the stack.
  assert.ok(fs.every((f) => f.view.node !== 4 && !f.view.stack.includes(4)));
  assert.equal(a.answer?.(fs), 'false');
  // 6 < 10 sits right of 10: a node waits for its left subtree, not for every smaller value (MAR-287 review).
  for (const t of [...a.why.en, ...fs.map((f) => f.cap.en)]) assert.doesNotMatch(t, /everything smaller/, t);
  for (const t of [...a.why.ru, ...fs.map((f) => f.cap.ru)]) assert.doesNotMatch(t, /всё, что меньше него/, t);
});

test('530 iterative: the nodes come off the stack sorted, best goes 5 then 4 at 24 − 20, the stack never holds more than one path', () => {
  const a = altOf('minimum-absolute-difference-in-bst');
  const fs = a.frames();
  assert.deepEqual(popped(a), ['4', '9', '15', '20', '24', '31']);
  const bests = fs.filter((f) => code(a, f).startsWith('best = min')).map((f) => varOf(f, 'best'));
  assert.deepEqual(bests, ['5', '5', '5', '4', '4']);
  // The tree is 3 levels high: never more than 3 nodes wait.
  assert.ok(Math.max(...fs.map((f) => f.view.stack.length)) <= 3);
  assert.equal(a.answer?.(fs), '4');
});

test('236 iterative: the walk stops before 4 and 7 come off the stack; p leaves 4, 8, 5 in seen, q climbs 7 → 1 → 8', () => {
  const a = altOf('lowest-common-ancestor-of-a-binary-tree');
  const fs = a.frames();
  assert.deepEqual(popped(a), ['5', '2', '9', '8', '1']);
  const walkEnd = fs.find((f) => /both have a parent/.test(f.cap.en));
  assert.equal(varOf(walkEnd, 'stack'), '[4, 7]');
  assert.equal(varOf(walkEnd, 'parent'), '{5: none, 8: 5, 2: 5, 9: 2, 4: 8, 1: 8, 7: 1}');
  assert.equal(varOf(fs.at(-1), 'seen'), '{4, 8, 5}');
  const qs = fs.filter((f) => code(a, f) === 'q = parent[q]').map((f) => varOf(f, 'q'));
  assert.deepEqual(qs, ['1', '8']);
  assert.equal(a.answer?.(fs), '8');
});

test('222 iterative: node goes 1 → 3 → 6 → 12, count grows by 8, 2, 1, 1; 5, 9, 10 and 11 are never looked at', () => {
  const a = altOf('count-complete-tree-nodes');
  const fs = a.frames();
  const at = fs.filter((f) => code(a, f) === 'while node is not none:').map((f) => varOf(f, 'node'));
  assert.deepEqual(at, ['1', '3', '6', '12', 'none']);
  const heights = fs.filter((f) => code(a, f).startsWith('if hl == hr')).map((f) => [varOf(f, 'hl'), varOf(f, 'hr')]);
  assert.deepEqual(heights, [['3', '3'], ['2', '1'], ['1', '0'], ['0', '0']]);
  const counts = fs.filter((f) => code(a, f).startsWith('count = count +')).map((f) => varOf(f, 'count'));
  assert.deepEqual(counts, ['8', '10', '11', '12']);
  // Nodes 5, 9, 10, 11 (indices 4, 8, 9, 10) are counted inside a perfect subtree, never walked or stood on.
  for (const i of [4, 8, 9, 10]) assert.ok(fs.every((f) => f.view.node !== i && !f.view.edge.includes(i)), `node ${i + 1} was looked at`);
  assert.match(a.complexity.en, /Memory O\(1\)/);
  assert.equal(a.answer?.(fs), '12');
});

test('124 iterative: every node is counted after its children, with the same gains as the recursive calls returned', () => {
  const w = walkthroughOf('binary-tree-maximum-path-sum');
  const a = altOf('binary-tree-maximum-path-sum');
  const fs = a.frames();
  const last = fs.at(-1);
  assert.ok(last);
  assert.deepEqual(varOf(last, 'nodes'), '[-5, 6, -1, 3, 9, -4, 7]');
  // In the order the second loop counted them, each node comes after its children.
  const counted = fs.filter((f) => code(a, f).startsWith('gain[node] =')).map((f) => f.view.node as number);
  assert.deepEqual(counted, [3, 6, 4, 1, 5, 2, 0]);
  const kids: Record<number, number[]> = { 0: [1, 2], 1: [3, 4], 2: [5], 4: [6] };
  counted.forEach((i, k) => {
    for (const c of kids[i] ?? []) assert.ok(counted.indexOf(c) < k, `${i} counted before its child ${c}`);
  });
  assert.deepEqual(last.view.gains, w.frames().at(-1)?.view.gains);
  // The best path 7 → 3 → 9 (nodes 3, 1, 4).
  assert.deepEqual(last.view.bestPath, [3, 1, 4]);
  assert.equal(a.answer?.(fs), '19');
  // The check follows the path along the edges: the same nodes out of order, or a node twice, fail it (MAR-287 review).
  // Both bad paths sum to 19, so only that part of the check can turn them down; its message says which part did.
  const withPath = (bestPath: number[]) => a.check([...fs.slice(0, -1), { ...last, view: { ...last.view, bestPath } }]);
  const msg = (bestPath: number[]): string => {
    const r = withPath(bestPath);
    assert.equal(r.ok, false, bestPath.join(', '));
    return r.msg ?? '';
  };
  assert.deepEqual(withPath([3, 1, 4]), { ok: true });
  assert.match(msg([1, 3, 4]), /no edge between 7 and 9/, '3 → 7 → 9 sums to 19, but 7 and 9 share no edge');
  assert.match(msg([0, 1, 4, 1, 4]), /repeats a node/, '-5 → 3 → 9 → 3 → 9 goes along edges and sums to 19, with 3 and 9 twice');
  assert.match(msg([]), /is empty/, 'an empty path');
});
