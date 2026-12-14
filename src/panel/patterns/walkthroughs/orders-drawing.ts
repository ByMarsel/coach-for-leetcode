// Drawing shared by the walkthroughs that build a tree from two traversals (105 and 106): the traversal that gives
// the roots on top with its next pointer, the in-order under it with the current range, and the tree as it grows
// below, each node right under its own in-order cell, as the build variant of the divide and conquer card draws it.
import { array, edge, node, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

// A node is named by its index in the in-order; left and right stay undefined until the call that builds them returns.
export type Built = { depth: number; parent: number | null; left?: number | null; right?: number | null; status: 'cur' | 'wait' | 'done' };

export type OrdersView = {
  nodes: Record<number, Built>;
  // Indices of the roots' traversal already taken, the one the current call took as its root, and the one next points at.
  taken: number[];
  root: number | null;
  next: number | null;
  lo: number | null;
  hi: number | null;
  mid: number | null;
};

const R = 16;
const X0 = 100;
const CW = 36;
const GAP = 6;
const H = 30;
const SEQ_Y = 30;
const IN_Y = SEQ_Y + H + 60;
const TREE_Y = IN_Y + H + 64;
const LEVEL = 46;

export const nodeState = (b: Built): CellState => (b.status === 'cur' ? 'cur' : b.status === 'wait' ? 'fr' : 'done');

export function drawOrders(seqName: string, seq: readonly number[], inorder: readonly number[], view: OrdersView, levels: number): string {
  const seqStates = seq.map((_, k): CellState => (k === view.root ? 'cur' : view.taken.includes(k) ? 'done' : 'new'));
  const top = array({ values: seq, states: seqStates, y: SEQ_Y, h: H, w: CW, gap: GAP, x0: X0, ptrs: [[view.next, 'next']] });
  const inStates = inorder.map((_, k): CellState => {
    const b = view.nodes[k];
    if (b) return nodeState(b);
    return view.lo !== null && view.hi !== null && k >= view.lo && k <= view.hi ? 'alt' : 'new';
  });
  const mid = array({
    values: inorder,
    states: inStates,
    y: IN_Y,
    h: H,
    w: CW,
    gap: GAP,
    x0: X0,
    ptrs: [[view.lo, 'lo'], [view.mid, 'mid'], [view.hi, 'hi']],
  });
  let s = top.svg + mid.svg;
  s += text(8, SEQ_Y + H / 2, seqName, 'th', 'start');
  s += text(8, IN_Y + H / 2, 'inorder', 'th', 'start');
  const at = (k: number): [number, number] => [mid.X(k) + CW / 2, TREE_Y + (view.nodes[k]?.depth ?? 0) * LEVEL];
  for (const [k, b] of Object.entries(view.nodes)) {
    const c = Number(k);
    const p = b.parent === null ? undefined : view.nodes[b.parent];
    if (b.parent === null || !p) continue;
    // The child exists once its call has made it; the parent links to it when that call returns.
    const kind: EdgeKind = p.left === c || p.right === c ? 'tree' : 'new';
    s += edge(...at(b.parent), ...at(c), kind, { r1: R, r2: R });
  }
  for (const [k, b] of Object.entries(view.nodes)) s += node(...at(Number(k)), R, nodeState(b), inorder[Number(k)]);
  return svg(TREE_Y + (levels - 1) * LEVEL + R + 8, s, `tree from ${seqName} ${show(seq)} and inorder ${show(inorder)}`);
}

// The built tree read back in pre-, in- and post-order, for the checks: it is right exactly when it gives the input
// traversals back.
export const readBack = (nodes: Record<number, Built>, inorder: readonly number[], kind: 'pre' | 'in' | 'post'): number[] => {
  const root = Object.keys(nodes)
    .map(Number)
    .find((k) => nodes[k]?.parent === null);
  const walk = (k: number | null | undefined): number[] => {
    if (k === null || k === undefined) return [];
    const v = inorder[k] ?? 0;
    const l = walk(nodes[k]?.left);
    const r = walk(nodes[k]?.right);
    return kind === 'pre' ? [v, ...l, ...r] : kind === 'in' ? [...l, v, ...r] : [...l, ...r, v];
  };
  return walk(root);
};

// The built tree level by level, with none for an empty child inside it: the way the answer is written.
export const levelOrder = (nodes: Record<number, Built>, inorder: readonly number[]): string => {
  const root = Object.keys(nodes)
    .map(Number)
    .find((k) => nodes[k]?.parent === null);
  const out: string[] = [];
  const queue: (number | null)[] = root === undefined ? [] : [root];
  while (queue.length) {
    const k = queue.shift();
    if (k === null || k === undefined) {
      out.push('none');
      continue;
    }
    out.push(String(inorder[k]));
    queue.push(nodes[k]?.left ?? null, nodes[k]?.right ?? null);
  }
  while (out.at(-1) === 'none') out.pop();
  return `[${out.join(', ')}]`;
};

// Where the rows of cells end, for the test that six of them fit inside the drawing.
export const rowsEnd = (n: number): number => X0 + n * CW + (n - 1) * GAP;
