// The grids and graphs batch (MAR-288): what each solution without recursion has to show on its run, beside the
// checks every other solution goes through in iterative.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyAltRun, AnyWalkthrough, Frame } from '../../core.ts';
import { WALKTHROUGHS } from '../index.ts';

const SLUGS = ['number-of-islands', 'max-area-of-island', 'surrounded-regions', 'pacific-atlantic-water-flow', 'clone-graph', 'evaluate-division'];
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
const onLine = (a: AnyAltRun, f: Frame<unknown>, code: string): boolean => (a.code[f.line] ?? '').trim().startsWith(code);
const cell = (f: Frame<unknown>): string => `(${varOf(f, 'r')}, ${varOf(f, 'c')})`;

test('the six solutions are one function each, with a stack or a queue and no call stack', () => {
  for (const slug of SLUGS) {
    const a = altOf(slug);
    assert.equal(a.code.filter((ln) => ln.startsWith('function ')).length, 1, slug);
    assert.match(a.code.join('\n'), /\b(stack|queue) = /, slug);
    assert.ok(a.frames().every((f) => f.calls === undefined), `${slug}: calls on a run without calls`);
  }
});

// The shapes of a drawing that reach outside its view box: a box by its x + width and y + height, a circle by cx ± r and
// cy ± r, a line by both ends, a curved edge by its ends and its control point, which bound the curve, a text by its
// anchor point (MAR-288 review). The arrowheads in <defs> are drawn in their own marker box, not on the drawing.
const outside = (out: string): string[] => {
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(out);
  const [w, h] = [Number(box?.[1] ?? 0), Number(box?.[2] ?? 0)];
  const num = (tag: string, k: string): number => Number(new RegExp(`\\s${k}="(-?[\\d.]+)"`).exec(tag)?.[1] ?? 0);
  const pairs = (d: string): [number[], number[]] => {
    const n = (d.match(/-?[\d.]+/g) ?? []).map(Number);
    return [n.filter((_, i) => i % 2 === 0), n.filter((_, i) => i % 2 === 1)];
  };
  return [...out.replace(/<defs>[\s\S]*?<\/defs>/, '').matchAll(/<(rect|circle|line|text|path)\b[^>]*>/g)]
    .filter(([tag, kind]) => {
      const [xs, ys] =
        kind === 'path'
          ? pairs(/\sd="([^"]*)"/.exec(tag)?.[1] ?? '')
          : kind === 'rect'
          ? [[num(tag, 'x'), num(tag, 'x') + num(tag, 'width')], [num(tag, 'y'), num(tag, 'y') + num(tag, 'height')]]
          : kind === 'circle'
            ? [[num(tag, 'cx') - num(tag, 'r'), num(tag, 'cx') + num(tag, 'r')], [num(tag, 'cy') - num(tag, 'r'), num(tag, 'cy') + num(tag, 'r')]]
            : kind === 'line'
              ? [[num(tag, 'x1'), num(tag, 'x2')], [num(tag, 'y1'), num(tag, 'y2')]]
              : [[num(tag, 'x')], [num(tag, 'y')]];
      return xs.some((x) => x < 0 || x > w) || ys.some((y) => y < 0 || y > h);
    })
    .map(([tag]) => tag);
};

test('the bounds check catches a box, a circle or a line that is cut off', () => {
  const view = (body: string): string => `<svg class="anim" viewBox="0 0 360 100">${body}</svg>`;
  assert.deepEqual(outside(view('<rect x="320" y="10" width="34" height="30"/><circle cx="40" cy="50" r="15"/>')), []);
  assert.equal(outside(view('<rect x="350" y="10" width="34" height="30"/>')).length, 1);
  assert.equal(outside(view('<rect x="10" y="80" width="34" height="30"/>')).length, 1);
  assert.equal(outside(view('<circle cx="350" cy="50" r="15"/>')).length, 1);
  assert.equal(outside(view('<line x1="10" y1="10" x2="370" y2="10"/>')).length, 1);
  assert.deepEqual(outside(view('<path fill="none" d="M65.0 60.0 Q115.0 48.0 164.0 60.0"/>')), []);
  assert.equal(outside(view('<path fill="none" d="M300.0 60.0 Q340.0 48.0 372.0 60.0"/>')).length, 1, 'a curve whose end is cut off');
  assert.equal(outside(view('<path fill="none" d="M100.0 10.0 Q150.0 -12.0 200.0 10.0"/>')).length, 1, 'a curve bulging over the top');
  // The arrowhead markers in <defs> are not on the drawing.
  assert.deepEqual(outside(view('<defs><marker><path d="M1 1L9 5L1 9z"/></marker></defs>')), []);
});

test('every drawing stays inside its view box, and the Russian counts agree with their numbers', () => {
  for (const slug of SLUGS) {
    const a = altOf(slug);
    for (const f of a.frames()) {
      for (const lang of ['en', 'ru'] as const) assert.deepEqual(outside(a.render(f.view, lang)), [], `${slug} ${lang}: ${f.cap.en}`);
      assert.doesNotMatch(f.cap.ru, /\b([05-9]|1\d) (клетки|пары|узла)(?![а-я])/, `${slug}: ${f.cap.ru}`);
      assert.doesNotMatch(f.cap.ru, /\b[234] (клеток|пар|узлов)(?![а-я])/, `${slug}: ${f.cap.ru}`);
    }
  }
});

test('200 iterative: the stack takes the cells in the order the explore calls entered them, each land cell pushed once', () => {
  const a = altOf('number-of-islands');
  const fs = a.frames();
  const popped = fs.filter((f) => onLine(a, f, '(r, c) = stack.pop()')).map(cell);
  const w = walkthroughOf('number-of-islands');
  const entered = w.frames().filter((f) => f.calls?.stack.at(-1)?.fn === 'explore' && f.line === 10).map(cell);
  assert.deepEqual(popped, entered);
  assert.deepEqual(popped, ['(0, 0)', '(1, 0)', '(2, 0)', '(2, 1)', '(2, 2)', '(1, 2)', '(0, 2)', '(3, 3)']);
  const pushes = fs.filter((f) => onLine(a, f, 'stack') && /push|\[\(row/.test(a.code[f.line] ?? '')).length;
  assert.equal(pushes, 8, 'eight land cells, each pushed once');
  // (0, 2) is reached by the flood from below before the scan gets to it, and the scan then finds it seen.
  assert.ok(fs.some((f) => /\(0, 2\) is land, but already in seen: the flood came up to it from \(1, 2\)/.test(f.cap.en)));
  assert.equal(a.answer?.(fs), '2');
  // A push says nothing about a direction from the pushed cell: all four neighbours are looked at when it comes off.
  for (const f of fs.filter((x) => onLine(a, x, 'stack.push'))) assert.doesNotMatch(f.cap.en, /\b(up|down|left|right)\b/, f.cap.en);
});

test('695 iterative: the islands measure 2, 1, 5 and 1; the plus’s centre puts three arms on the stack at once', () => {
  const a = altOf('max-area-of-island');
  const fs = a.frames();
  assert.deepEqual(fs.filter((f) => onLine(a, f, 'best = max')).map((f) => varOf(f, 'size')), ['2', '1', '5', '1']);
  assert.equal(Math.max(...fs.map((f) => f.view.stack.length)), 3);
  const counted = fs.at(-1)?.view.counted ?? {};
  assert.equal(Object.keys(counted).length, 9, 'every land cell counted once');
  assert.equal(a.answer?.(fs), '5');
  // The step that turns a cell into water shows it: ~ in it, lit as the neighbour, before it is pushed and counted.
  const sunk = fs.find((f) => onLine(a, f, 'grid[nr][nc] = water'));
  assert.ok(sunk);
  const at = `(${varOf(sunk, 'nr')}, ${varOf(sunk, 'nc')})`;
  assert.equal(at, '(0, 1)');
  const before = fs[fs.indexOf(sunk) - 1];
  assert.ok(before);
  // (0, 1) on the centred 4 × 4 grid: x = (360 - 148) / 2 + 38 = 144, y = 24.
  const cellOf = (out: string): string => {
    const m = /<g class="st-(\w+)"><rect x="144" y="24"[^>]*\/>(?:<text[^>]*>([^<]*)<\/text>)?/.exec(out);
    return m ? `${m[1]} ${m[2] ?? ''}`.trim() : 'missing';
  };
  assert.equal(cellOf(a.render(sunk.view, 'en')), 'alt ~', 'the sunk cell shows ~');
  assert.notEqual(cellOf(a.render(before.view, 'en')), cellOf(a.render(sunk.view, 'en')));
});

test('130 iterative: both border O cells are on the stack before the loop; the stack keeps (2, 3) and (1, 3), not (2, 1)', () => {
  const a = altOf('surrounded-regions');
  const fs = a.frames();
  const loop = fs.findIndex((f) => onLine(a, f, 'while stack'));
  assert.deepEqual(fs[loop]?.view.stack, [
    [2, 4],
    [3, 2],
  ]);
  assert.deepEqual(fs.filter((f) => onLine(a, f, '(r, c) = stack.pop()')).map(cell), ['(3, 2)', '(2, 4)', '(2, 3)', '(1, 3)']);
  assert.deepEqual(fs.at(-1)?.view.board, ['XXXXX', 'XXXOX', 'XXXOO', 'XXOXX']);
  assert.deepEqual(fs.at(-1)?.view.board, walkthroughOf('surrounded-regions').frames().at(-1)?.view.board);
});

test('417 iterative: each queue starts with its whole coast; both oceans reach the same cells as the recursive climbs', () => {
  const a = altOf('pacific-atlantic-water-flow');
  const fs = a.frames();
  const starts = fs.filter((f) => onLine(a, f, 'queue = every cell')).map((f) => varOf(f, 'queue'));
  assert.deepEqual(starts, ['[(0, 0), (0, 1), (0, 2), (1, 0), (2, 0)]', '[(0, 2), (1, 2), (2, 0), (2, 1), (2, 2)]']);
  const mine = fs.at(-1)?.view.reached;
  const rec = walkthroughOf('pacific-atlantic-water-flow').frames().at(-1)?.view.reached;
  for (const o of ['pacific', 'atlantic']) assert.deepEqual([...(mine?.[o] ?? [])].sort(), [...(rec?.[o] ?? [])].sort(), o);
  assert.deepEqual(fs.filter((f) => onLine(a, f, 'queue.push')).map((f) => varOf(f, 'nr') + ',' + varOf(f, 'nc')), ['1,1', '1,1', '1,0']);
});

test('133 iterative: the queue takes 1, 2, 3, 4, 5 breadth-first; each copy is made once, and the copy is the recursive one', () => {
  const a = altOf('clone-graph');
  const fs = a.frames();
  assert.match(a.code[1] ?? '', /if node is none: return none/, 'an empty graph returns none before node.val');
  assert.deepEqual(fs.filter((f) => onLine(a, f, 'cur = queue.pop')).map((f) => varOf(f, 'cur')), ['1', '2', '3', '4', '5']);
  assert.deepEqual(fs.filter((f) => onLine(a, f, 'copies[next] = new')).map((f) => varOf(f, 'next')), ['2', '3', '4', '5']);
  // When 2 is taken, 1 and 3 are both found in copies.
  const hits = fs.filter((f) => onLine(a, f, 'if next not in copies') && f.view.hit).map((f) => `${varOf(f, 'cur')}>${varOf(f, 'next')}`);
  assert.deepEqual(hits, ['2>1', '2>3', '3>1', '3>2', '4>3', '5>4']);
  const lists = (arrows: string[]): string[] => [...arrows].sort();
  assert.deepEqual(lists(fs.at(-1)?.view.arrows ?? []), lists(walkthroughOf('clone-graph').frames().at(-1)?.view.arrows ?? []));
});

test('399 iterative: p / s takes s off before u; s / p takes the dead end u off, which pushes nothing, then p', () => {
  const a = altOf('evaluate-division');
  const fs = a.frames();
  const pops = fs.filter((f) => onLine(a, f, 'node, product = stack.pop()'));
  assert.deepEqual(
    pops.map((f) => `${varOf(f, 'start')}/${varOf(f, 'end')}:${varOf(f, 'node')}=${varOf(f, 'product')}`),
    ['p/s:p=1', 'p/s:r=5', 'p/s:s=20', 's/p:s=1', 's/p:r=0.25', 's/p:u=0.125', 's/p:p=0.05'],
  );
  const found = fs.find((f) => onLine(a, f, 'break') && varOf(f, 'start') === 'p');
  assert.equal(varOf(found, 'stack'), '[(u, 2.5)]', 'u stays on the stack');
  assert.ok(fs.some((f) => f.view.dead.includes('u') && varOf(f, 'start') === 's'), 'u is a dead end for s / p');
  assert.equal(a.answer?.(fs), '[20, 0.05, -1]');
  // The search stops on the end: s stays lit as end, not as a variable whose arrows were looked along; r was.
  const added = fs.find((f) => onLine(a, f, 'answers.add(answer)') && varOf(f, 'start') === 'p');
  assert.ok(added);
  const out = a.render(added.view, 'en');
  const stateOf = (v: string): string | undefined => new RegExp(`<g class="st-(\\w+)"><circle[^>]*/><text[^>]*>${v}</text>`).exec(out)?.[1];
  assert.equal(stateOf('s'), 'alt');
  assert.equal(stateOf('r'), 'done');
  assert.equal(stateOf('p'), 'done');
});
