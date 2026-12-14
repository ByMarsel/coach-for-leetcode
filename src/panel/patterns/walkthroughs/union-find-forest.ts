// The union-find card's drawing and its find(x), shared by the card's walkthroughs: every item is a circle in a row,
// hung under its parent by an arrow, so each group is a tree with its root on top; the parent array sits right below.
// Items are 0..n-1 inside the run and carry their own names on the page: '1'..'5', 'a'..'d'.
import { cell, edge, node, text } from '../core.ts';
import type { CellState } from '../core.ts';

export type Forest = {
  parent: number[];
  // Items looked at now.
  cur: number[];
  // Items find has climbed from on this step: their arrows up are lit.
  hot: number[];
};

export type ForestLayout = {
  names: readonly string[];
  // Centre of the first circle and the distance between two circles; the parent cells sit right under them.
  x0: number;
  step: number;
  r: number;
  cellW: number;
  // Centre of a root's circle and the drop to each level below it.
  top: number;
  dy: number;
  // The deepest level the run reaches, so the picture keeps its size on every step.
  levels: number;
  // Where the word «parent» goes: left of the cells, as on the card, or under them when something else is on the left.
  title: 'left' | 'below';
};

export const depthOf = (parent: readonly number[], i: number): number => {
  const up = parent[i] ?? i;
  return up === i ? 0 : 1 + depthOf(parent, up);
};

export const rootOf = (parent: readonly number[], i: number): number => {
  const up = parent[i] ?? i;
  return up === i ? i : rootOf(parent, up);
};

// The circles, arrows and parent cells; bottom is the lowest y they use.
export function forest(view: Forest, l: ForestLayout): { svg: string; bottom: number } {
  const deepest = Math.max(0, ...view.parent.map((_, i) => depthOf(view.parent, i)));
  // A deeper tree would run into the parent cells: the layout has to be made taller.
  if (deepest > l.levels) throw new Error(`a tree ${deepest} levels deep in a drawing for ${l.levels}`);
  const X = (i: number): number => l.x0 + i * l.step;
  const Y = (i: number): number => l.top + l.dy * depthOf(view.parent, i);
  const state = (i: number): CellState => (view.cur.includes(i) ? 'cur' : view.parent[i] === i ? 'done' : 'new');
  // An arrow that runs through a circle on its way would read as a link to that item: the example has to avoid it.
  view.parent.forEach((p, i) => {
    if (p === i) return;
    const [ax, ay, bx, by] = [X(i), Y(i), X(p), Y(p)];
    const len2 = (bx - ax) ** 2 + (by - ay) ** 2;
    view.parent.forEach((_, k) => {
      if (k === i || k === p) return;
      const t = Math.max(0, Math.min(1, ((X(k) - ax) * (bx - ax) + (Y(k) - ay) * (by - ay)) / len2));
      const d = Math.hypot(ax + t * (bx - ax) - X(k), ay + t * (by - ay) - Y(k));
      if (d < l.r + 4) throw new Error(`the arrow ${l.names[i]} → ${l.names[p]} runs through ${l.names[k]}`);
    });
  });
  let s = '';
  view.parent.forEach((p, i) => {
    if (p !== i) s += edge(X(i), Y(i), X(p), Y(p), view.hot.includes(i) ? 'cur' : 'new', { r1: l.r, r2: l.r, arrow: true });
  });
  view.parent.forEach((_, i) => (s += node(X(i), Y(i), l.r, state(i), l.names[i])));
  const ay = l.top + l.dy * l.levels + l.r + 24;
  const h = 34;
  view.parent.forEach((p, i) => {
    s += text(X(i), ay - 12, l.names[i], 'ts');
    s += cell(X(i) - l.cellW / 2, ay, l.cellW, h, state(i), l.names[p]);
  });
  if (l.title === 'left') return { svg: s + text(8, ay + h / 2, 'parent', 'th', 'start'), bottom: ay + h };
  return { svg: s + text(X(0) - l.cellW / 2, ay + h + 14, 'parent', 'th', 'start'), bottom: ay + h + 22 };
}

// The lines of find(x) in a walkthrough's pseudocode, which always reads
//   function find(x):
//       while parent[x] is not x:
//           x = parent[x]
//       return x
export type FindLines = { loop: number; hop: number; ret: number };

// Where those lines are in a pseudocode, so a walkthrough never numbers them by hand.
export function findLines(code: readonly string[]): FindLines {
  const start = code.indexOf('function find(x):');
  const at = (line: string): number => {
    const i = code.indexOf(line, start);
    if (start < 0 || i < 0) throw new Error(`no «${line.trim()}» in find`);
    return i;
  };
  return { loop: at('    while parent[x] is not x:'), hop: at('        x = parent[x]'), ret: at('    return x') };
}

// One step of find: the line it runs, where x is now and the items it has climbed from.
export type FindStep = (line: number, x: number, hot: number[], en: string, ru: string) => void;

// Runs find(start) step by step: a check of the while on every item it passes and a hop up after each check that
// holds, then the check that fails on the root and the return. Returns the root.
export function traceFind(parent: readonly number[], start: number, lines: FindLines, names: readonly string[], step: FindStep): number {
  const n = (i: number): string => names[i] ?? String(i);
  let x = start;
  const hot: number[] = [];
  for (let up = parent[x] ?? x; up !== x; up = parent[x] ?? x) {
    step(lines.loop, x, [...hot], `x = ${n(x)} is not a root: parent[${n(x)}] = ${n(up)}`, `x = ${n(x)} — не корень: parent[${n(x)}] = ${n(up)}`);
    hot.push(x);
    x = up;
    step(lines.hop, x, [...hot], `Go up: x = ${n(x)}`, `Поднимаемся: x = ${n(x)}`);
  }
  step(lines.loop, x, [...hot], `x = ${n(x)} is a root: parent[${n(x)}] = ${n(x)}`, `x = ${n(x)} — корень: parent[${n(x)}] = ${n(x)}`);
  step(lines.ret, x, [...hot], `Return the root ${n(x)}`, `Возвращаем корень ${n(x)}`);
  return x;
}
