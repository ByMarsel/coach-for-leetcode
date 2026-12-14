// The intervals card's drawing for the interval walkthroughs: bars on a shared number axis, one lane per interval
// or one row per list, with the interval written on the left. Same scale as the card (intervals.ts), so the pages match it.
import { cell, edge, text } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

export type Interval = [number, number];
export type Bar = [number, number, CellState];

export const MAX = 12;
const U = 21;
export const X = (v: number): number => 90 + v * U;
export const LANE = 22;
export const BAR = 16;

export const fmt = ([s, e]: Interval): string => `[${s}, ${e}]`;
export const list = (ivs: readonly Interval[]): string => ivs.map(fmt).join(', ');
export const listOf = (ivs: readonly Interval[]): string => `[${list(ivs)}]`;

// One bar per lane from the top, each with its interval on the left; the current one in bold.
export const lanes = (bars: readonly Bar[], y0 = 4): string =>
  bars
    .map(([a, b, st], i) => {
      const y = y0 + i * LANE;
      return text(8, y + BAR / 2, fmt([a, b]), st === 'cur' ? 'th' : 't', 'start') + cell(X(a), y, (b - a) * U, BAR, st);
    })
    .join('');

// A named row of bars that do not overlap, such as the merged result. Each bar is inset a little,
// so two that touch, like [1, 3] and [3, 5], still read as two.
export const barRow = (label: string, bars: readonly Bar[], y: number): string =>
  text(8, y + BAR / 2, label, 'th', 'start') + bars.map(([a, b, st]) => cell(X(a) + 1.5, y, Math.max((b - a) * U - 3, 2), BAR, st)).join('');

// A vertical line at a value, from y1 down to y2: the end the run compares with.
export const guide = (v: number, y1: number, y2: number, kind: EdgeKind = 'alt'): string => edge(X(v), y1, X(v), y2, kind);

export const axis = (y: number): string => {
  let s = edge(X(0), y, X(MAX), y, 'new');
  for (let v = 0; v <= MAX; v++) {
    s += edge(X(v), y - 3, X(v), y + 3, 'new');
    s += text(X(v), y + 13, v, 'ts');
  }
  return s;
};

// Every way to pick a subset of n items, as index lists; for brute-force checks on small examples.
export const subsets = (n: number): number[][] =>
  Array.from({ length: 2 ** n }, (_, mask) => [...Array(n).keys()].filter((k) => mask & (1 << k)));
