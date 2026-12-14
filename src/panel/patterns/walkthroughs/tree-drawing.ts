// Drawing helpers shared by the tree traversal walkthroughs: the same nodes, arrows and none boxes as the card's
// tree in tree.ts, for whatever small binary tree a walkthrough brings.
import { W, edge, node, text } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

export type Side = 'left' | 'right';
export type Kids = { left: number | null; right: number | null };
// A binary tree as arrays: node i holds vals[i], and node 0 is the root.
export type Tree = { vals: readonly number[]; kids: readonly Kids[] };
// An empty child pointer, named by its parent and side; drawn as a "none" box.
export type Nil = `${number}.${Side}`;

export const SIDES: Side[] = ['left', 'right'];
export const nilOf = (i: number, side: Side): Nil => `${i}.${side}`;

export const R = 16;
const Y0 = 24;
const DY = 52;
// How far a none box sits from its parent, across and down.
const NIL_DX = 22;
const NIL_DY = 46;
const NIL_HALF = 18;

export type Layout = {
  pos: [number, number][];
  nils: Map<Nil, [number, number]>;
  // Whether a node hangs on the left of its parent: its labels go on the left, away from that edge.
  isLeft: boolean[];
  bottom: number;
  // The bottom of the nodes alone, for a drawing without none boxes.
  nodesBottom: number;
};

// Nodes go across by their place in sorted (in-order) order and down by depth, so no two ever overlap,
// and every empty child gets a none box under its parent.
export const layout = (t: Tree): Layout => {
  const n = t.vals.length;
  const rank: number[] = [];
  const depth: number[] = [];
  const isLeft: boolean[] = t.vals.map(() => false);
  let next = 0;
  const visit = (i: number | null, d: number): void => {
    if (i === null) return;
    const k = t.kids[i] as Kids;
    if (k.left !== null) isLeft[k.left] = true;
    visit(k.left, d + 1);
    rank[i] = next++;
    depth[i] = d;
    visit(k.right, d + 1);
  };
  visit(0, 0);
  const margin = NIL_DX + NIL_HALF + 4;
  const step = n > 1 ? Math.min(56, (W - 2 * margin) / (n - 1)) : 0;
  const x0 = (W - step * (n - 1)) / 2;
  const pos = t.vals.map((_, i): [number, number] => [x0 + (rank[i] ?? 0) * step, Y0 + (depth[i] ?? 0) * DY]);
  const nils = new Map<Nil, [number, number]>();
  let bottom = 0;
  t.vals.forEach((_, i) => {
    const [x, y] = pos[i] as [number, number];
    bottom = Math.max(bottom, y + R);
    for (const side of SIDES)
      if ((t.kids[i] as Kids)[side] === null) {
        nils.set(nilOf(i, side), [x + (side === 'left' ? -NIL_DX : NIL_DX), y + NIL_DY]);
        bottom = Math.max(bottom, y + NIL_DY + 9);
      }
  });
  const nodesBottom = Math.max(...pos.map(([, y]) => y)) + R + 6;
  return { pos, nils, isLeft, bottom: bottom + 6, nodesBottom };
};

export const at = (l: Layout, i: number): [number, number] => l.pos[i] ?? [0, 0];

// An arrow from node i to node j; curve bends it (see edge in core.ts).
export const link = (l: Layout, i: number, j: number, kind: EdgeKind, curve = 0): string =>
  edge(...at(l, i), ...at(l, j), kind, { r1: R, r2: R, arrow: true, curve });

export const nilLink = (l: Layout, s: Nil, kind: EdgeKind): string => {
  const p = l.nils.get(s);
  if (!p) return '';
  return edge(...at(l, Number(s.split('.')[0])), p[0], p[1] - 9, kind, { r1: R, arrow: true });
};

export const nilBox = (l: Layout, s: Nil, st: CellState): string => {
  const p = l.nils.get(s);
  if (!p) return '';
  return `<g class="st-${st} nil"><rect x="${p[0] - NIL_HALF}" y="${p[1] - 9}" width="${NIL_HALF * 2}" height="18" rx="5"/><text x="${p[0]}" y="${p[1]}" text-anchor="middle" dominant-baseline="central">none</text></g>`;
};

export const circle = (l: Layout, i: number, st: CellState, label: unknown): string => node(...at(l, i), R, st, label);

// A short note beside a node, away from the edge that comes down from its parent: #3, ↑true, prev.
export const badge = (l: Layout, i: number, s: string): string => {
  const [x, y] = at(l, i);
  return l.isLeft[i] ? text(x - R - 3, y - R + 3, s, 'th sm', 'end') : text(x + R + 3, y - R + 3, s, 'th sm', 'start');
};

// A short note right under a node, for a drawing without none boxes there.
export const under = (l: Layout, i: number, s: string): string => {
  const [x, y] = at(l, i);
  return text(x, y + R + 10, s, 'th sm');
};

// Where a traversal stands: the current node (or the empty child it reached), the nodes waiting on a stack,
// the ones finished, the none boxes already reached, and nodes the step compares with.
export type Visit = {
  cur: number | null;
  curNil?: Nil | null;
  waiting: readonly number[];
  done: readonly number[];
  seenNil?: readonly Nil[];
  alt?: readonly number[];
  badge?: (i: number) => string | null;
};

// The whole tree as the card draws it: an arrow lights up on the way to the current node, stays lit once
// its end was reached, and none boxes show which empty children the run has looked at.
export const drawVisit = (t: Tree, l: Layout, v: Visit): string => {
  const reached = (i: number): boolean => i === v.cur || v.waiting.includes(i) || v.done.includes(i);
  const seen = (s: Nil): boolean => s === v.curNil || (v.seenNil ?? []).includes(s);
  let s = '';
  t.vals.forEach((_, i) => {
    for (const side of SIDES) {
      const j = (t.kids[i] as Kids)[side];
      if (j !== null) s += link(l, i, j, j === v.cur ? 'cur' : reached(j) ? 'tree' : 'new');
      else {
        const nil = nilOf(i, side);
        s += nilLink(l, nil, nil === v.curNil ? 'cur' : seen(nil) ? 'tree' : 'new');
      }
    }
  });
  for (const nil of l.nils.keys()) s += nilBox(l, nil, nil === v.curNil ? 'cur' : seen(nil) ? 'done' : 'out');
  t.vals.forEach((val, i) => {
    const st: CellState =
      i === v.cur ? 'cur' : (v.alt ?? []).includes(i) ? 'alt' : v.waiting.includes(i) ? 'fr' : v.done.includes(i) ? 'done' : 'new';
    s += circle(l, i, st, val);
    const b = v.badge?.(i);
    if (b) s += badge(l, i, b);
  });
  return s;
};

// The three orders by plain recursion, for the checks.
export const order = (t: Tree, kind: 'pre' | 'in' | 'post', i: number | null = 0): number[] => {
  if (i === null) return [];
  const k = t.kids[i] as Kids;
  const v = t.vals[i] as number;
  const l = order(t, kind, k.left);
  const r = order(t, kind, k.right);
  return kind === 'pre' ? [v, ...l, ...r] : kind === 'in' ? [...l, v, ...r] : [...l, ...r, v];
};

// A node's value as the variables show it; none for an empty pointer.
export const valOf = (t: Tree, i: number | null | undefined): string => (i === null || i === undefined ? 'none' : String(t.vals[i]));
