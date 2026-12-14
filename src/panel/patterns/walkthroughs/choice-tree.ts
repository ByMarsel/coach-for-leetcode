// The tree of choices the backtracking walkthroughs draw, like the card's own: one box per call, labelled with the
// choices on the way to it. Shared by the backtracking walkthroughs; not a walkthrough itself, so not in the registry.
import { W, cell, edge } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

export type TreeNode = {
  id: string;
  parent: string | null;
  label: string;
  // A branch the run cuts off instead of entering: drawn only once the run has a state for it.
  cut?: boolean;
};

export type TreeLayout = { nodes: TreeNode[]; pos: Map<string, [number, number]>; box: (id: string) => number; bottom: number };

export const BOX_H = 22;

// Leaves sit in equal slots across the drawing in the order the run reaches them; a parent sits over the middle of its
// children that are not cut. Rows are levelH apart, starting at top. Box width follows the label, at least minW.
export function layoutTree(
  nodes: readonly TreeNode[],
  { top = 14, levelH = 44, left = 6, right = W - 6, minW = 34, charW = 8 }: { top?: number; levelH?: number; left?: number; right?: number; minW?: number; charW?: number } = {},
): TreeLayout {
  const kids = new Map<string | null, TreeNode[]>();
  for (const n of nodes) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n]);
  const depth = new Map<string, number>();
  const leaves: string[] = [];
  const walk = (n: TreeNode, d: number): void => {
    depth.set(n.id, d);
    const under = kids.get(n.id) ?? [];
    if (!under.length) leaves.push(n.id);
    for (const k of under) walk(k, d + 1);
  };
  for (const root of kids.get(null) ?? []) walk(root, 0);
  const slot = (right - left) / Math.max(1, leaves.length);
  const pos = new Map<string, [number, number]>();
  const place = (n: TreeNode): number => {
    const under = kids.get(n.id) ?? [];
    // Over its branches that the run enters; cut ones stay to the side, so the parent does not hang over a gap
    // while they are still hidden.
    const x = under.length
      ? (() => {
          const xs = under.map(place);
          const real = xs.filter((_, k) => !under[k]?.cut);
          const ends = real.length ? real : xs;
          return ((ends[0] ?? 0) + (ends.at(-1) ?? 0)) / 2;
        })()
      : left + slot * (leaves.indexOf(n.id) + 0.5);
    pos.set(n.id, [x, top + (depth.get(n.id) ?? 0) * levelH]);
    return x;
  };
  for (const root of kids.get(null) ?? []) place(root);
  const labels = new Map(nodes.map((n) => [n.id, n.label]));
  const box = (id: string): number => Math.max(minW, (labels.get(id) ?? '').length * charW + 10);
  const deepest = Math.max(0, ...depth.values());
  return { nodes: [...nodes], pos, box, bottom: top + deepest * levelH + BOX_H / 2 };
}

// Boxes without a state are drawn as not reached yet ('new'), except cut branches, which appear only once cut.
export function drawTree(t: TreeLayout, st: Readonly<Record<string, CellState>>, ed: Readonly<Record<string, EdgeKind>>): string {
  const shown = t.nodes.filter((n) => !n.cut || st[n.id] !== undefined);
  let s = '';
  for (const n of shown) {
    if (n.parent === null) continue;
    const [x1, y1] = t.pos.get(n.parent) ?? [0, 0];
    const [x2, y2] = t.pos.get(n.id) ?? [0, 0];
    s += edge(x1, y1 + BOX_H / 2, x2, y2 - BOX_H / 2, ed[n.id] ?? 'new');
  }
  for (const n of shown) {
    const [x, y] = t.pos.get(n.id) ?? [0, 0];
    const w = t.box(n.id);
    s += cell(x - w / 2, y - BOX_H / 2, w, BOX_H, st[n.id] ?? 'new', n.label);
  }
  return s;
}

// A list as the tree labels it: '[ ]' for the empty one, else the items joined by commas.
export const treeLabel = (items: readonly unknown[]): string => (items.length ? items.join(',') : '[ ]');
