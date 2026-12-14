// A directed graph of numbered nodes drawn the way the topological sort card draws its courses: circles, arrows
// and, above each node, how many arrows it still waits on. Shared by the topological sort walkthroughs;
// not a walkthrough itself, so it is not in the registry.
import { cell, edge, node } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

export const R = 15;

// An arrow from the first node to the second.
export type Arrow = readonly [number, number];
export const key = ([u, v]: Arrow): string => `${u}>${v}`;

export const coursesEn = (n: number): string => `${n} ${n === 1 ? 'course' : 'courses'}`;
export const coursesRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? 'курс' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'курса' : 'курсов';
  return `${n} ${word}`;
};
export const joinWith = (items: readonly unknown[], and: string): string =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${String(items.at(-1))}`;

// arrows: the ones drawn; kinds: the arrows drawn in another kind than 'new', by key; counts: the number above
// each node, or none before they are counted; curves: a bend for an arrow that has one going back beside it.
export const drawGraph = ({
  pos,
  arrows,
  states,
  counts,
  kinds = {},
  curves = {},
}: {
  pos: readonly (readonly [number, number])[];
  arrows: readonly Arrow[];
  states: readonly CellState[];
  counts: readonly number[] | null;
  kinds?: Record<string, EdgeKind>;
  curves?: Record<string, number>;
}): string => {
  let s = '';
  for (const a of arrows) {
    const [x1, y1] = pos[a[0]] ?? [0, 0];
    const [x2, y2] = pos[a[1]] ?? [0, 0];
    s += edge(x1, y1, x2, y2, kinds[key(a)] ?? 'new', { r1: R, r2: R, arrow: true, curve: curves[key(a)] ?? 0 });
  }
  pos.forEach(([x, y], i) => {
    s += node(x, y, R, states[i] ?? 'new', i);
    if (counts) s += cell(x - 9, y - 35, 18, 16, 'new', counts[i]);
  });
  return s;
};
