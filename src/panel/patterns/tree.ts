import { edge, node, text } from './core.ts';
import type { CellState, EdgeKind } from './core.ts';

// The binary tree the tree variants run on: a leaf on the left, two leaves under the right child.
export const IDS = ['a', 'b', 'c', 'd', 'e'] as const;
export type Id = (typeof IDS)[number];
export type Side = 'left' | 'right';
// A child pointer, named by its parent and side; drawn as a "none" box when it is empty.
export type Slot = `${Id}.${Side}`;
export const SIDES: Side[] = ['left', 'right'];
export const ROOT: Id = 'a';
export const CHILD: Record<Id, Record<Side, Id | null>> = {
  a: { left: 'b', right: 'c' },
  b: { left: null, right: null },
  c: { left: 'd', right: 'e' },
  d: { left: null, right: null },
  e: { left: null, right: null },
};
export const slot = (id: Id, side: Side): Slot => `${id}.${side}`;

const R = 16;
const POS: Record<Id, [number, number]> = { a: [170, 24], b: [80, 76], c: [260, 76], d: [210, 128], e: [310, 128] };
const NIL: Partial<Record<Slot, [number, number]>> = {
  'b.left': [50, 128],
  'b.right': [110, 128],
  'd.left': [186, 170],
  'd.right': [234, 170],
  'e.left': [286, 170],
  'e.right': [334, 170],
};
export const TREE_BOTTOM = 180;
const IS_LEFT = Object.fromEntries(IDS.map((id) => [id, IDS.some((p) => CHILD[p].left === id)])) as Record<Id, boolean>;

export const drawTree = (look: {
  label: (id: Id) => unknown;
  state: (id: Id) => CellState;
  nil: (s: Slot) => CellState;
  pointer: (s: Slot) => EdgeKind;
  badge?: (id: Id) => string | null;
}): string => {
  let s = '';
  for (const id of IDS)
    for (const side of SIDES) {
      const child = CHILD[id][side];
      const at = slot(id, side);
      if (child) s += edge(...POS[id], ...POS[child], look.pointer(at), { r1: R, r2: R, arrow: true });
      else {
        const p = NIL[at];
        if (p) s += edge(...POS[id], p[0], p[1] - 9, look.pointer(at), { r1: R, arrow: true });
      }
    }
  for (const [at, p] of Object.entries(NIL) as [Slot, [number, number]][])
    s += `<g class="st-${look.nil(at)} nil"><rect x="${p[0] - 18}" y="${p[1] - 9}" width="36" height="18" rx="5"/><text x="${p[0]}" y="${p[1]}" text-anchor="middle" dominant-baseline="central">none</text></g>`;
  for (const id of IDS) {
    const [x, y] = POS[id];
    s += node(x, y, R, look.state(id), look.label(id));
    const b = look.badge?.(id);
    // Beside the node, away from the edge that comes down from its parent.
    if (b) s += IS_LEFT[id] ? text(x - R - 3, y - R + 3, b, 'th sm', 'end') : text(x + R + 3, y - R + 3, b, 'th sm', 'start');
  }
  return s;
};
