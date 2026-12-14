// Drawing shared by the fast and slow pointers walkthroughs whose list loops back: the card's row of nodes in
// fast-slow.ts, with the last node's link drawn as an arc over the row back to where the loop starts, or as a small
// loop over the node itself when it points to itself (1 → 1 in Happy Number).
import { edge, node, pointer, text } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

// A link from one node to another: drawn in its kind while a pointer walks along it.
export type Move = [number, number, EdgeKind];

export type LoopList = {
  labels: readonly (string | number)[];
  // Where the last node points.
  back: number;
  x: (i: number) => number;
  y: number;
  r: number;
  states: readonly CellState[];
  moved: readonly Move[];
  // Pointer names by node; names on one node are joined.
  names: ReadonlyMap<number, string[]>;
  // A label over the first node, such as 'head'.
  head?: string;
};

const arcAbove = (x1: number, x2: number, y: number, lift: number, kind: EdgeKind): string =>
  `<path class="ed-${kind}" fill="none" d="M${x1} ${y} C${x1} ${y - lift} ${x2} ${y - lift} ${x2} ${y - 1}" marker-end="url(#arr-${kind})"/>`;

const selfLoop = (x: number, y: number, r: number, kind: EdgeKind): string =>
  `<path class="ed-${kind}" fill="none" d="M${x - 7} ${y - r + 2} C${x - 26} ${y - r - 30} ${x + 26} ${y - r - 30} ${x + 7} ${y - r + 1}" marker-end="url(#arr-${kind})"/>`;

export const loopList = (o: LoopList): string => {
  const n = o.labels.length;
  const last = n - 1;
  let s = o.head ? text(o.x(0), o.y - o.r - 12, o.head, 'ts') : '';
  for (let i = 0; i < n; i++) {
    const j = i === last ? o.back : i + 1;
    const kind = o.moved.find(([a, b]) => a === i && b === j)?.[2] ?? 'new';
    if (i !== last) s += edge(o.x(i), o.y, o.x(j), o.y, kind, { r1: o.r, r2: o.r, arrow: true });
    else if (j === i) s += selfLoop(o.x(i), o.y, o.r, kind);
    else s += arcAbove(o.x(i), o.x(j), o.y - o.r, 40, kind);
  }
  o.labels.forEach((v, i) => (s += node(o.x(i), o.y, o.r, o.states[i] ?? 'new', v)));
  for (const [i, list] of o.names) s += pointer(o.x(i), o.y + o.r + 5, list.join(', '));
  return s;
};

// Where a node of the loop list leads: the next one, or back for the last.
export const stepper =
  (n: number, back: number) =>
  (i: number): number =>
    i === n - 1 ? back : i + 1;

// «3 steps» and «3 шага» for the captions.
export const stepsEn = (n: number): string => `${n} step${n === 1 ? '' : 's'}`;
export const stepsRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? 'шаг' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'шага' : 'шагов';
  return `${n} ${word}`;
};

// Slow and fast as pointer names, slow first.
export const pointerNames = (slow: number | null, fast: number | null): Map<number, string[]> => {
  const names = new Map<number, string[]>();
  if (slow !== null) names.set(slow, ['slow']);
  if (fast !== null) names.set(fast, [...(names.get(fast) ?? []), 'fast']);
  return names;
};
