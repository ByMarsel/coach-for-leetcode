// Drawing helpers shared by the linked list walkthroughs: the same nodes, arrows, none boxes and pointers as the
// cards in linked-list.ts and linked-list-dummy.ts, placed wherever a walkthrough needs them.
import { W, edge, esc, node, pointer, text } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

// Where something sits: a circle of radius r, or a box of half width `half` and half height `hh`.
export type Spot = { x: number; y: number; r?: number; half?: number; hh?: number };

export const circleAt = (x: number, y: number, r: number): Spot => ({ x, y, r });
export const boxAt = (x: number, y: number, half: number, hh = 10): Spot => ({ x, y, half, hh });

// How far the outline of a spot is from its centre, along the direction (ux, uy).
const reach = (s: Spot, ux: number, uy: number): number => {
  if (s.half === undefined) return s.r ?? 0;
  const hh = s.hh ?? 10;
  const ax = Math.abs(ux);
  const ay = Math.abs(uy);
  return Math.min(ax > 1e-9 ? s.half / ax : Infinity, ay > 1e-9 ? hh / ay : Infinity);
};

const halfHeight = (s: Spot): number => (s.half === undefined ? (s.r ?? 0) : (s.hh ?? 10));

// An arrow from the outline of a to the outline of b; curve bends it (see edge in core.ts).
export const link = (a: Spot, b: Spot, kind: EdgeKind, curve = 0): string => {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / d;
  const uy = (b.y - a.y) / d;
  return edge(a.x, a.y, b.x, b.y, kind, { r1: reach(a, ux, uy), r2: reach(b, ux, uy), arrow: true, curve });
};

// An arrow that hops over the nodes between a and b: it leaves the top of a and lands on the top of b.
export const hop = (a: Spot, b: Spot, kind: EdgeKind, lift = 30): string => {
  const right = b.x > a.x ? 1 : -1;
  const ends = (s: Spot, side: number): [number, number] =>
    s.half === undefined
      ? [s.x + side * (s.r ?? 0) * 0.5, s.y - (s.r ?? 0) * 0.87]
      : [s.x + side * s.half * 0.5, s.y - (s.hh ?? 10)];
  const [x1, y1] = ends(a, right);
  const [x2, y2raw] = ends(b, -right);
  const y2 = y2raw - 1;
  const top = Math.min(y1, y2) - lift;
  const f = (n: number): string => n.toFixed(1);
  return `<path class="ed-${kind}" fill="none" d="M${f(x1)} ${f(y1)} C${f(x1 + right * 8)} ${f(top)} ${f(x2 - right * 8)} ${f(top)} ${f(x2)} ${f(y2)}" marker-end="url(#arr-${kind})"/>`;
};

// A list node: a circle with its value.
export const circle = (s: Spot, st: CellState, label: unknown): string => node(s.x, s.y, s.r ?? 14, st, label);

// A box with a small label: a dummy node, none, or the head and tail of a cache list.
export const labelBox = (s: Spot, st: CellState, label: string): string => {
  const half = s.half ?? 18;
  const hh = s.hh ?? 10;
  return `<g class="st-${st} nil"><rect x="${s.x - half}" y="${s.y - hh}" width="${half * 2}" height="${hh * 2}" rx="5"/><text x="${s.x}" y="${s.y}" text-anchor="middle" dominant-baseline="central">${esc(label)}</text></g>`;
};

export const noneBox = (x: number, y: number, half = 18): string => labelBox(boxAt(x, y, half, 9), 'new', 'none');

// How far a label moves out when it would overlap its neighbour.
export const LINE = 13;

// Pointer names under a spot (or over it, with up); names on one spot are joined into one label.
export type Tag = { at: Spot; name: string; up?: boolean };

export const tags = (list: readonly Tag[]): string => {
  const spots = new Map<string, { at: Spot; up: boolean; names: string[] }>();
  for (const t of list) {
    const up = t.up ?? false;
    const key = `${t.at.x},${t.at.y},${up}`;
    const spot = spots.get(key) ?? { at: t.at, up, names: [] };
    if (!spot.names.includes(t.name)) spot.names.push(t.name);
    spots.set(key, spot);
  }
  // Labels that would overlap a neighbour's on the same side move one line further out.
  const placed: { up: boolean; y: number; left: number; right: number; level: number }[] = [];
  let s = '';
  for (const { at, up, names } of [...spots.values()].sort((a, b) => a.at.x - b.at.x)) {
    const label = names.join(', ');
    const half = label.length * 3.3;
    const lx = Math.min(Math.max(at.x, half + 2), W - half - 2);
    const hh = halfHeight(at);
    const y = up ? at.y - hh : at.y + hh;
    let level = 0;
    while (placed.some((p) => p.up === up && Math.abs(p.y - y) < 12 && p.level === level && lx - half < p.right + 4 && lx + half > p.left - 4)) level++;
    placed.push({ up, y, left: lx - half, right: lx + half, level });
    if (up) s += `<path class="ptr" d="M${at.x} ${at.y - hh - 5} l-6 -9 h12z"/>${text(lx, at.y - hh - 25 - level * LINE, label, 'th sm')}`;
    else if (!level) s += pointer(at.x, at.y + hh + 5, label);
    else s += `<path class="ptr" d="M${at.x} ${at.y + hh + 5} l-6 9 h12z"/>${text(lx, at.y + hh + 25 + level * LINE, label, 'th sm')}`;
  }
  return s;
};

// The order to draw list nodes in: first the nodes the list now runs through from start, then the ones it no longer
// reaches, in the order they were drawn before. A part cut off while it is reversed keeps its place, and the moment
// it is hooked back in, the drawing follows the new order.
export const chainOrder = (next: readonly (number | null)[], start: number | null, before: readonly number[]): number[] => {
  const seen = new Set<number>();
  const out: number[] = [];
  for (let i = start; i !== null && i !== undefined && !seen.has(i); i = next[i] ?? null) {
    seen.add(i);
    out.push(i);
  }
  return [...out, ...before.filter((i) => !seen.has(i))];
};

// The values a list runs through from start, at most limit of them (a cycle cannot hang the tests).
export const walk = (next: readonly (number | null)[], start: number | null, vals: readonly number[], limit = 50): number[] => {
  const out: number[] = [];
  for (let i = start; i !== null && i !== undefined && out.length < limit; i = next[i] ?? null) out.push(vals[i] ?? NaN);
  return out;
};
