// A binary heap kept in an array, and the tree the heap card draws it as. Shared by the heap walkthroughs;
// not a walkthrough itself, so it is not in the registry.
import { edge, node, text } from '../core.ts';
import type { CellState } from '../core.ts';

// before(a, b) is true when a belongs above b: a min-heap passes (a, b) => a < b, a max-heap (a, b) => a > b.
export type Before<X> = (a: X, b: X) => boolean;

export const heapPush = <X>(h: X[], v: X, before: Before<X>): void => {
  h.push(v);
  let i = h.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    const parent = h[p] as X;
    if (!before(v, parent)) break;
    h[i] = parent;
    h[p] = v;
    i = p;
  }
};

export const heapPop = <X>(h: X[], before: Before<X>): X | undefined => {
  const top = h[0];
  const last = h.pop();
  if (last === undefined || !h.length) return top;
  h[0] = last;
  let i = 0;
  for (;;) {
    let m = i;
    for (const c of [2 * i + 1, 2 * i + 2]) if (c < h.length && before(h[c] as X, h[m] as X)) m = c;
    if (m === i) break;
    const swap = h[m] as X;
    h[m] = h[i] as X;
    h[i] = swap;
    i = m;
  }
  return top;
};

export const R = 16;
const LEVEL = 50;

// Where heap slot i sits: the root in the middle, each level halving the span, as on the card.
export const treePos = (i: number, rootY: number): [number, number] => {
  const level = Math.floor(Math.log2(i + 1));
  const span = 220 / 2 ** level;
  return [70 + span * (i + 1.5 - 2 ** level), rootY + level * LEVEL];
};

// The lowest point the tree of n slots reaches, a caption under the nodes included.
export const treeBottom = (n: number, rootY: number, sub = false): number =>
  rootY + Math.floor(Math.log2(Math.max(n, 1))) * LEVEL + R + (sub ? 16 : 0);

// One slot: the label in the node and, if given, a small caption under it (a count, a point).
export type Slot = { label: unknown; state: CellState; sub?: string };

export const tree = (slots: readonly Slot[], rootY: number): string => {
  let s = '';
  slots.forEach((_, i) => {
    if (i) s += edge(...treePos((i - 1) >> 1, rootY), ...treePos(i, rootY), 'new', { r1: R, r2: R });
  });
  slots.forEach(({ label, state, sub }, i) => {
    const [x, y] = treePos(i, rootY);
    s += node(x, y, R, state, label);
    if (!sub) return;
    // The caption goes where no edge runs: under a leaf, over the root, beside an inner node on its outer side.
    if (2 * i + 1 >= slots.length) s += text(x, y + R + 8, sub, 'ts');
    else if (i === 0) s += text(x, y - R - 8, sub, 'ts');
    else s += i % 2 ? text(x - R - 4, y, sub, 'ts', 'end') : text(x + R + 4, y, sub, 'ts', 'start');
  });
  return s;
};
