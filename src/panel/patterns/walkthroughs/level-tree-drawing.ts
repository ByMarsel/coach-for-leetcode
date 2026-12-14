// A binary tree of any shape, laid out by level, for the BFS walkthroughs: the card's tree in tree.ts has one fixed
// shape, and each walkthrough needs its own. Built from a level-order list with none for a missing child, and drawn
// with the same nodes and arrows as the card, each node in its slot of the level, so a missing child leaves a gap.
// tree-drawing.ts is the tree traversal walkthroughs' helper: it lays nodes out in sorted order with none boxes.
import { W, edge, node, text } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

export type Side = 'left' | 'right';
export type TreeNode = {
  // The node's place in level order, which is also the order BFS takes nodes in.
  id: number;
  val: number;
  left: number | null;
  right: number | null;
  depth: number;
  // Its place among all 2^depth slots of its level, so a missing child leaves a gap.
  slot: number;
};
export type Tree = { nodes: TreeNode[]; depth: number };

export const SIDES: Side[] = ['left', 'right'];
export const R = 14;
const TOP = 22;
const LEVEL_GAP = 50;
const MARGIN = 20;

// [5, 3, 8, null, 6] is 5 with children 3 and 8, and 3 has only a right child, 6. Like LeetCode's notation,
// the children of a missing node are not listed.
export const buildTree = (levelOrder: readonly (number | null)[]): Tree => {
  const nodes: TreeNode[] = [];
  const first = levelOrder[0];
  if (first === undefined || first === null) return { nodes, depth: 0 };
  nodes.push({ id: 0, val: first, left: null, right: null, depth: 0, slot: 0 });
  let k = 1;
  for (let parent = 0; parent < nodes.length && k < levelOrder.length; parent++) {
    const p = nodes[parent];
    if (!p) break;
    for (const side of SIDES) {
      const v = levelOrder[k++];
      if (v === undefined) break;
      if (v === null) continue;
      const id = nodes.length;
      nodes.push({ id, val: v, left: null, right: null, depth: p.depth + 1, slot: p.slot * 2 + (side === 'left' ? 0 : 1) });
      p[side] = id;
    }
  }
  return { nodes, depth: Math.max(...nodes.map((n) => n.depth)) + 1 };
};

export const levelsOf = (t: Tree): number[][] => {
  const out: number[][] = [];
  for (const n of t.nodes) (out[n.depth] ??= []).push(n.val);
  return out;
};

export const nodeX = (n: TreeNode): number => MARGIN + ((n.slot + 0.5) * (W - 2 * MARGIN)) / 2 ** n.depth;
export const nodeY = (n: TreeNode): number => TOP + n.depth * LEVEL_GAP;
// Where the drawing ends below the deepest level.
export const treeBottom = (t: Tree): number => TOP + (t.depth - 1) * LEVEL_GAP + R + 8;

export type TreeLook = {
  state: (id: number) => CellState;
  // The arrow from a parent to its child, by the child's id; 'new' when not given.
  pointer?: (child: number) => EdgeKind;
  // A short note beside a node, away from the arrow that comes down to it.
  badge?: (id: number) => string | null;
};

export const drawBinaryTree = (t: Tree, look: TreeLook): string => {
  let s = '';
  for (const n of t.nodes)
    for (const side of SIDES) {
      const c = n[side];
      const child = c === null ? undefined : t.nodes[c];
      if (child) s += edge(nodeX(n), nodeY(n), nodeX(child), nodeY(child), look.pointer?.(child.id) ?? 'new', { r1: R, r2: R, arrow: true });
    }
  for (const n of t.nodes) {
    const x = nodeX(n);
    const y = nodeY(n);
    s += node(x, y, R, look.state(n.id), n.val);
    const b = look.badge?.(n.id);
    if (!b) continue;
    const isLeft = n.slot % 2 === 0 && n.depth > 0;
    s += isLeft ? text(x - R - 3, y - R + 3, b, 'th sm', 'end') : text(x + R + 3, y - R + 3, b, 'th sm', 'start');
  }
  return s;
};
