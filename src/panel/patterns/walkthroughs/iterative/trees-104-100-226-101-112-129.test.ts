// The trees batch (MAR-286): what each solution without recursion has to show on its run. The shared checks (the same
// answer as the recursive run, no function calling itself, lazy loading) are in iterative.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyAltRun, AnyWalkthrough, Frame } from '../../core.ts';
import { WALKTHROUGHS } from '../index.ts';

const SLUGS = ['maximum-depth-of-binary-tree', 'same-tree', 'invert-binary-tree', 'symmetric-tree', 'path-sum', 'sum-root-to-leaf-numbers'];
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
const pops = (a: AnyAltRun): Frame<any>[] => a.frames().filter((f) => /= stack\.pop\(\)$/.test(code(a, f)));

test('all six walkthroughs offer a solution without recursion, under the id iterative, that loads a run of its own', () => {
  for (const slug of SLUGS) {
    const w = walkthroughOf(slug);
    assert.equal(w.alt?.id, 'iterative', slug);
    assert.deepEqual(w.alt?.label, { en: 'Iterative', ru: 'Без рекурсии' }, slug);
    const a = altOf(slug);
    assert.notDeepEqual(a.code, w.code, `${slug}: the loaded run has its own pseudocode`);
    assert.ok(a.code.some((ln) => /stack\.pop\(\)/.test(ln)), `${slug}: a stack of its own`);
  }
});

test('pseudocode lines are at most 57 characters, so they fit the code panel', () => {
  for (const slug of SLUGS) for (const ln of altOf(slug).code) assert.ok(ln.length <= 57, `${slug}: ${ln.length} characters: ${ln.trim()}`);
});

// The stack as the drawing spells it, bottom first: its cells (on the stack or just pushed) read row by row, left to
// right. 100 and 101 draw a pair as a column, its first place in the upper row and its second in the lower one.
const PAIR_ROWS = new Set(['same-tree', 'symmetric-tree']);
const drawnStack = (slug: string, svg: string): string => {
  const cells = [...svg.matchAll(/<g class="st-(?:fr|cur)"><rect x="([\d.]+)" y="([\d.]+)" width="(?:44|62)" height="30" rx="5"\/><text [^>]*>([^<]*)<\/text><\/g>/g)].map((m) => ({
    x: Number(m[1]),
    y: Number(m[2]),
    s: m[3] ?? '',
  }));
  const rows = [...new Set(cells.map((c) => c.y))].sort((p, q) => p - q).map((y) => cells.filter((c) => c.y === y).sort((p, q) => p.x - q.x).map((c) => c.s));
  if (!PAIR_ROWS.has(slug)) return `[${(rows[0] ?? []).join(', ')}]`;
  const [up = [], down = []] = rows;
  assert.equal(up.length, down.length, `${slug}: ${up.length} upper cells, ${down.length} lower`);
  return `[${up.map((x, k) => `(${x}, ${down[k]})`).join(', ')}]`;
};
// What a step taking an entry off the stack took, as the variables show it on that step.
const POPPED: Record<string, string[]> = {
  'maximum-depth-of-binary-tree': ['node', 'depth'],
  'same-tree': ['p', 'q'],
  'invert-binary-tree': ['node'],
  'symmetric-tree': ['a', 'b'],
  'path-sum': ['node', 'target'],
  'sum-root-to-leaf-numbers': ['node', 'number'],
};

// The task asks for what is on the stack at every step: the variables list it once it exists, and the drawing has
// a row for it on every step that spells the same entries in the same order, the top on the right. A pop takes the
// entry that was on the right the step before and leaves the rest as it was.
test('every step shows what is on the stack, in the variables and in the drawing, in the same order', () => {
  for (const slug of SLUGS) {
    const a = altOf(slug);
    const fs = a.frames();
    const set = fs.findIndex((f) => /^stack = /.test(code(a, f)));
    assert.ok(set >= 0, `${slug}: no step sets the stack`);
    fs.forEach((f, i) => {
      const at = `${slug} step ${i + 1}`;
      const shown = varOf(f, 'stack') ?? '';
      const svg = a.render(f.view, 'en');
      assert.match(svg, />stack(?: of pairs)?[,<]/, `${at}: no stack row`);
      if (i < set) {
        assert.equal(drawnStack(slug, svg), '[]', at);
        return;
      }
      assert.match(shown, /^\[/, `${at}: stack = ${shown}`);
      assert.equal(drawnStack(slug, svg), shown, `${at}: the drawing and the variables differ`);
      if (!/= stack\.pop\(\)$/.test(code(a, f))) return;
      const keys = POPPED[slug] ?? [];
      const got = keys.map((k) => varOf(f, k)).join(', ');
      const top = keys.length > 1 ? `(${got})` : got;
      const before = varOf(fs[i - 1], 'stack') ?? '';
      const rest = before === `[${top}]` ? '[]' : before.endsWith(`, ${top}]`) ? `${before.slice(0, -(top.length + 3))}]` : null;
      assert.ok(rest !== null, `${at}: popped ${top}, but the top was the right end of ${before}`);
      assert.equal(shown, rest, `${at}: the rest of the stack changed`);
    });
  }
});

test('the stack check catches a drawing with its cells in the wrong order', () => {
  const svg = (a: string, b: string): string =>
    `<g class="st-fr"><rect x="116" y="200" width="62" height="30" rx="5"/><text x="147" y="215">${a}</text></g><g class="st-cur"><rect x="184" y="200" width="62" height="30" rx="5"/><text x="215" y="215">${b}</text></g>`;
  assert.equal(drawnStack('maximum-depth-of-binary-tree', svg('(8, 2)', '(4, 2)')), '[(8, 2), (4, 2)]');
  assert.notEqual(drawnStack('maximum-depth-of-binary-tree', svg('(4, 2)', '(8, 2)')), '[(8, 2), (4, 2)]');
});

// A right child pushed with no left sibling is on top: its caption must not say it waits under a left one.
test('104, 112, 129 iterative: a right child pushed alone is said to come off next, not to wait under a left one', () => {
  for (const [slug, node] of [['path-sum', '4'], ['sum-root-to-leaf-numbers', '5']] as const) {
    const a = altOf(slug);
    const fs = a.frames();
    const i = fs.findIndex((f) => code(a, f).startsWith('stack.push((node.right') && varOf(f, 'node') === node);
    assert.ok(i >= 0, slug);
    assert.doesNotMatch(fs[i]?.cap.en ?? '', /waits under the left/, slug);
    assert.match(fs[i]?.cap.en ?? '', /only a right child, so it is on top and comes off next/, slug);
    assert.match(fs[i]?.cap.ru ?? '', /только правый потомок, он сверху/, slug);
    // And it is what comes off next.
    const next = fs.slice(i + 1).find((f) => /= stack\.pop\(\)$/.test(code(a, f)));
    assert.equal(varOf(next, 'node'), slug === 'path-sum' ? '5' : '8', slug);
  }
  for (const slug of ['maximum-depth-of-binary-tree', 'path-sum', 'sum-root-to-leaf-numbers']) {
    const a = altOf(slug);
    const fs = a.frames();
    fs.forEach((f, i) => {
      if (!/waits under the left/.test(f.cap.en)) return;
      const left = fs[i + 1];
      assert.ok(left && code(a, left).startsWith('stack.push((node.left'), `${slug} step ${i + 1}: a right child waits, but no left one is pushed`);
    });
  }
});

test('112 iterative: target in a pair is what is still to collect from the node down, not what the path above collects', () => {
  const a = altOf('path-sum');
  assert.match(a.why.en[0] ?? '', /what is still to collect from it down, the target minus the values on the path above it/);
  assert.match(a.why.ru[0] ?? '', /сколько ещё собрать от него и ниже — target минус значения на пути над ним/);
  for (const t of [...a.why.en, ...a.why.ru]) assert.doesNotMatch(t, /path above it still has to collect|сколько пути над ним/);
});

test('112 iterative: why it works says 4 comes off as (4, 4) and gets rest 0 only after its own value', () => {
  const a = altOf('path-sum');
  assert.match(a.why.en.join(' '), /4 comes off as \(4, 4\), and its rest is 4 − 4 = 0/);
  assert.match(a.why.ru.join(' '), /4 снимается как \(4, 4\), и его rest = 4 − 4 = 0/);
  const pop = a.frames().find((f) => code(a, f) === 'node, target = stack.pop()' && varOf(f, 'node') === '4');
  assert.equal(varOf(pop, 'target'), '4');
  assert.equal(varOf(pop, 'rest'), '–', 'rest is not set yet when 4 comes off');
});

test('104 iterative: nodes come off as the recursion visits them, each with its own depth, and best ends at 4', () => {
  const a = altOf('maximum-depth-of-binary-tree');
  const ps = pops(a);
  assert.deepEqual(
    ps.map((f) => `${varOf(f, 'node')}:${varOf(f, 'depth')}`),
    ['11:1', '4:2', '8:2', '2:3', '6:4', '13:3'],
  );
  const fs = a.frames();
  assert.deepEqual(
    fs.filter((f) => code(a, f) === 'best = max(best, depth)').map((f) => varOf(f, 'best')),
    ['1', '2', '2', '3', '4', '4'],
  );
  assert.ok(Math.max(...fs.map((f) => f.view.stack.length)) <= 2);
  assert.equal(a.answer?.(fs), '4');
});

test('100 iterative: the left pair comes off first; (4, none) under 6 returns false with (none, 4) left on the stack', () => {
  const a = altOf('same-tree');
  const fs = a.frames();
  assert.deepEqual(
    pops(a).map((f) => `${varOf(f, 'p')},${varOf(f, 'q')}`),
    ['5,5', '8,8', 'none,none', 'none,none', '6,6', '4,none'],
  );
  const last = fs.at(-1);
  assert.equal(code(a, last as Frame<unknown>), 'return false');
  assert.equal(varOf(last, 'stack'), '[(none, 4)]');
  assert.equal(a.answer?.(fs), 'false');
});

test('226 iterative: each node swaps once, top down: 6 first, while 1 and 4 under 2 wait; the mirror is the recursive one', () => {
  const a = altOf('invert-binary-tree');
  const fs = a.frames();
  const swaps = fs.filter((f) => code(a, f).startsWith('node.left, node.right =')).map((f) => varOf(f, 'node'));
  assert.deepEqual(swaps, ['6', '9', '8', '2', '4', '1']);
  const w = walkthroughOf('invert-binary-tree');
  assert.deepEqual(fs.at(-1)?.view.kids, w.frames().at(-1)?.view.kids, 'the same children at every node');
  const rootSwap = fs.find((f) => code(a, f).startsWith('node.left') && varOf(f, 'node') === '6');
  assert.match(rootSwap?.cap.en ?? '', /1 and 4 along, not swapped yet/);
  // The tree on that very step: 6 has 9 on the left and 2 on the right, while 2 still has 1 on the left and 4 on the
  // right, and 9 still has 8 on the right (indices: 6 0, 2 1, 9 2, 1 3, 4 4, 8 5).
  const kids = rootSwap?.view.kids;
  assert.deepEqual(kids?.[0], { left: 2, right: 1 }, 'the root swapped');
  assert.deepEqual(kids?.[1], { left: 3, right: 4 }, '1 and 4 under 2 not swapped yet');
  assert.deepEqual(kids?.[2], { left: null, right: 5 }, '8 under 9 not swapped yet');
  assert.deepEqual(fs[fs.indexOf(rootSwap!) - 1]?.view.kids[0], { left: 1, right: 2 }, 'the step before, the root is as it was');
});

test('101 iterative: the outer 5s first, then two pairs of none, then 7 and 9 by the middle return false', () => {
  const a = altOf('symmetric-tree');
  const fs = a.frames();
  assert.deepEqual(
    pops(a).map((f) => `${varOf(f, 'a')},${varOf(f, 'b')}`),
    ['6,6', '5,5', 'none,none', 'none,none', '7,9'],
  );
  assert.equal(varOf(fs.at(-1), 'stack'), '[]');
  assert.equal(a.answer?.(fs), 'false');
});

test('112 iterative: 4 gets rest 0 but is no leaf, 5 misses with −5, 1 returns true and (2, 1) is never popped', () => {
  const a = altOf('path-sum');
  const fs = a.frames();
  const rests = fs.filter((f) => code(a, f) === 'rest = target - node.val').map((f) => `${varOf(f, 'node')}:${varOf(f, 'rest')}`);
  assert.deepEqual(rests, ['6:4', '4:0', '5:-5', '3:1', '1:0']);
  const atFour = fs.find((f) => varOf(f, 'node') === '4' && code(a, f).startsWith('if node.left is none and'));
  assert.match(atFour?.cap.en ?? '', /not a leaf/);
  const last = fs.at(-1);
  assert.equal(code(a, last as Frame<unknown>), 'return true');
  assert.equal(varOf(last, 'stack'), '[(2, 1)]');
  assert.equal(a.answer?.(fs), 'true');
});

test('129 iterative: each pair carries the number above its node; the leaves add 273, 270 and 258 to total as they come off', () => {
  const a = altOf('sum-root-to-leaf-numbers');
  const fs = a.frames();
  assert.deepEqual(
    pops(a).map((f) => `${varOf(f, 'node')}:${varOf(f, 'number')}`),
    ['2:0', '7:2', '3:27', '0:27', '5:2', '8:25'],
  );
  assert.deepEqual(
    fs.filter((f) => code(a, f) === 'total = total + number').map((f) => varOf(f, 'total')),
    ['273', '543', '801'],
  );
  assert.ok(!fs.some((f) => code(a, f) === 'total = total + number' && varOf(f, 'node') === '5'), '25 is added');
  assert.equal(a.answer?.(fs), '801');
});

// What of a drawing lies outside the view box or its cell (the same measure as the MAR-287 checks): rectangles with
// their width and height, circles with their radius, lines at both ends, and text by its anchor and length. The
// drawings' text is monospace, 0.6em a character: 11px for the small classes (ts, sm), 13px for other classed text,
// 14px for a value inside a cell.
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
  // A value written in a cell fits the cell.
  for (const [, w = '', body = ''] of svg.matchAll(/<rect [^>]*width="([\d.]+)" height="30"[^>]*\/><text [^>]*>([^<]*)<\/text>/g))
    if (body.length * 14 * 0.6 > Number(w) - 2) out.push(`«${body}» is wider than its cell, ${w}`);
  return out;
};

test('the measure catches a cell value wider than its cell and a rectangle past the edge', () => {
  const svg = (body: string): string => `<svg class="anim" viewBox="0 0 360 100">${body}</svg>`;
  assert.equal(outside(svg('<g class="st-fr"><rect x="10" y="10" width="44" height="30" rx="5"/><text x="32" y="25" text-anchor="middle">(13, 3)</text></g>')).length, 1);
  assert.equal(outside(svg('<g class="st-fr"><rect x="10" y="10" width="62" height="30" rx="5"/><text x="41" y="25" text-anchor="middle">(13, 3)</text></g>')).length, 0);
  assert.equal(outside(svg('<rect x="350" y="10" width="30" height="30"/>')).length, 1);
});

test('every step of the six draws inside its view box, in English and Russian, and every value fits its cell', () => {
  for (const slug of SLUGS) {
    const a = altOf(slug);
    a.frames().forEach((f, i) => {
      for (const lang of ['en', 'ru'] as const) assert.deepEqual(outside(a.render(f.view, lang)), [], `${slug} step ${i + 1} ${lang}`);
    });
  }
});
