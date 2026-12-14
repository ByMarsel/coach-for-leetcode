// The trie the trie walkthroughs draw, in the card's look: a node is named by the letters on the way to it, the root
// is '', and a second ring around a node ends a word. Positions come from the whole trie up front, so nodes do not
// move while it grows.
import { edge, node, text } from '../core.ts';
import type { CellState, EdgeKind } from '../core.ts';

export const R = 13;

export const q = (s: string): string => `"${s}"`;
export const qr = (s: string): string => `«${s}»`;
// The node as the path to it: root→t→o.
export const nodeVar = (p: string): string => ['root', ...p].join('→');
// A node by its letter, which the walkthroughs keep unique within their trie, or the root.
export const nameEn = (p: string): string => (p ? q(p.slice(-1)) : 'the root');
export const nameRu = (p: string): string => (p ? qr(p.slice(-1)) : 'корень');
export const ofRu = (p: string): string => (p ? `У ${qr(p.slice(-1))}` : 'У корня');
export const underRu = (p: string): string => (p ? `под ${qr(p.slice(-1))}` : 'под корнем');
export const cap1 = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

// Every node of the trie that holds these words, root first, parents before children.
export const prefixes = (words: readonly string[]): string[] => {
  const all = new Set<string>(['']);
  for (const w of words) for (let k = 1; k <= w.length; k++) all.add(w.slice(0, k));
  return [...all].sort((a, b) => a.length - b.length || a.localeCompare(b));
};

export const childrenOf = (nodes: readonly string[], p: string): string[] =>
  nodes.filter((c) => c.length === p.length + 1 && c.startsWith(p)).sort();

// Leaves spread evenly from x0 to x1 in letter order, each parent centred over its first and last child.
export function layoutTrie(nodes: readonly string[], x0: number, x1: number, y0 = 20, dy = 44): Map<string, [number, number]> {
  const pos = new Map<string, [number, number]>();
  const leaves: string[] = [];
  const collect = (p: string): void => {
    const kids = childrenOf(nodes, p);
    if (!kids.length) leaves.push(p);
    for (const c of kids) collect(c);
  };
  collect('');
  const gap = leaves.length > 1 ? (x1 - x0) / (leaves.length - 1) : 0;
  const place = (p: string): number => {
    const xs = childrenOf(nodes, p).map(place);
    const x = xs.length ? ((xs[0] ?? 0) + (xs.at(-1) ?? 0)) / 2 : leaves.length > 1 ? x0 + leaves.indexOf(p) * gap : (x0 + x1) / 2;
    pos.set(p, [x, y0 + p.length * dy]);
    return x;
  };
  place('');
  return pos;
}

export type TrieLook = {
  nodes: readonly string[];
  pos: ReadonlyMap<string, [number, number]>;
  ends: readonly string[];
  state: (p: string) => CellState;
  edgeKind: (p: string) => EdgeKind;
};

export function drawTrie({ nodes, pos, ends, state, edgeKind }: TrieLook): string {
  const at = (p: string): [number, number] => pos.get(p) ?? [0, 0];
  let s = '';
  for (const p of nodes) if (p) s += edge(...at(p.slice(0, -1)), ...at(p), edgeKind(p), { r1: R, r2: R });
  for (const p of nodes) {
    const [x, y] = at(p);
    const st = state(p);
    if (ends.includes(p)) s += `<g class="st-${st}"><circle cx="${x}" cy="${y}" r="${R + 4}"/></g>`;
    s += node(x, y, R, st, p.slice(-1));
  }
  const [rx, ry] = at('');
  return s + text(rx - R - 6, ry, 'root', 'ts', 'end');
}

// A letter the walk needs but the trie lacks, drawn where its node would hang.
export function drawGhost(pos: ReadonlyMap<string, [number, number]>, p: string): string {
  const [px, py] = pos.get(p.slice(0, -1)) ?? [0, 0];
  const [x, y] = pos.get(p) ?? [0, 0];
  return edge(px, py, x, y, 'out', { r1: R, r2: R }) + node(x, y, R, 'out', p.slice(-1));
}
