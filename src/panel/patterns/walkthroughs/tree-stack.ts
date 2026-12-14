// Drawing shared by the tree walkthroughs without recursion (MAR-286): the tree with no none boxes, each node
// coloured by where it is in the loop, and the stack of our own under it, each entry a node with what the recursion
// would have passed down with it. Only the iterative files import this, so it loads with them, never with the page.
import { row } from '../core.ts';
import type { CellState, ContentLang, EdgeKind } from '../core.ts';
import { SIDES, badge, circle, link } from './tree-drawing.ts';
import type { Layout, Tree } from './tree-drawing.ts';

// The arrow into a node lights up once the loop has reached it: cur when it is the node just taken off the stack.
export const drawTree = (t: Tree, l: Layout, state: (i: number) => CellState, note?: (i: number) => string | null): string => {
  let s = '';
  t.kids.forEach((k, i) => {
    for (const side of SIDES) {
      const j = k[side];
      if (j === null) continue;
      const st = state(j);
      const kind: EdgeKind = st === 'cur' ? 'cur' : st === 'new' ? 'new' : 'tree';
      s += link(l, i, j, kind);
    }
  });
  t.vals.forEach((x, i) => {
    s += circle(l, i, state(i), x);
    const b = note?.(i);
    if (b) s += badge(l, i, b);
  });
  return s;
};

export const STACK_X = 116;
export const STACK_W = 62;

// The stack as a row, its top on the right; the entry pushed on this step stands out.
export const stackRow = (lang: ContentLang, items: readonly string[], fresh: number, y: number, w = STACK_W): string =>
  row(
    lang === 'ru' ? 'стек' : 'stack',
    items.map((x, k): [string, CellState] => [x, k >= items.length - fresh ? 'cur' : 'fr']),
    y,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: STACK_X, w },
  );
