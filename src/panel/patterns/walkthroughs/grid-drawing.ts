// Drawing helpers shared by the depth-first search grid walkthroughs: cells with their row and column numbers, as
// the card's grid draws them, and the row of dfs calls under it. Not a walkthrough itself, so it is not in the registry.
import { W, cell, row, text } from '../core.ts';
import type { CellState } from '../core.ts';

// Up, down, left, right: the order every grid walkthrough looks at a cell's neighbours in.
export const DIRS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export const at = (r: number, c: number): string => `(${r}, ${c})`;
export const key = (r: number, c: number): string => `${r},${c}`;

// The cells next to (r, c) inside a rows × cols grid, in the order of DIRS.
export const around = (r: number, c: number, rows: number, cols: number): [number, number][] =>
  DIRS.map(([dr, dc]): [number, number] => [r + dr, c + dc]).filter(([a, b]) => a >= 0 && a < rows && b >= 0 && b < cols);

// A grid of square cells; look gives each cell its state and label (null for none).
// x0 is the left edge of the grid; when it is left out, the grid is centred.
export const drawGrid = ({
  rows,
  cols,
  look,
  y0 = 24,
  x0,
  cw = 34,
  gap = 4,
  indexGap = 11,
}: {
  rows: number;
  cols: number;
  look: (r: number, c: number) => readonly [CellState, unknown];
  y0?: number;
  x0?: number;
  cw?: number;
  gap?: number;
  // How far the row and column numbers sit from the grid.
  indexGap?: number;
}): { svg: string; left: number; right: number; bottom: number } => {
  const width = cols * cw + (cols - 1) * gap;
  const left = x0 ?? (W - width) / 2;
  let s = '';
  for (let c = 0; c < cols; c++) s += text(left + c * (cw + gap) + cw / 2, y0 - indexGap, c, 'ts');
  for (let r = 0; r < rows; r++) s += text(left - indexGap, y0 + r * (cw + gap) + cw / 2, r, 'ts');
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const [st, label] = look(r, c);
      s += cell(left + c * (cw + gap), y0 + r * (cw + gap), cw, cw, st, label);
    }
  return { svg: s, left, right: left + width, bottom: y0 + rows * (cw + gap) - gap };
};

const CALL_W = 34;
const CALL_GAP = 4;
const CALL_X0 = 124;
// How many call boxes fit between the label and the right edge of the drawing.
const FIT = Math.floor((W - CALL_X0 + CALL_GAP) / (CALL_W + CALL_GAP));

// The call stack under the grid, top on the right. A deeper stack shows its last calls after '…'.
export const callRow = (lang: 'en' | 'ru', calls: readonly string[], y: number): string => {
  const label = lang === 'ru' ? 'стек вызовов' : 'call stack';
  const sub = lang === 'ru' ? 'вершина справа' : 'top on the right';
  const items = calls.map((x, i): [string, CellState] => [x, i === calls.length - 1 ? 'cur' : 'fr']);
  if (items.length <= FIT) return row(label, items, y, { sub, x0: CALL_X0, w: CALL_W, gap: CALL_GAP });
  return (
    row(label, items.slice(-(FIT - 1)), y, { sub, x0: CALL_X0 + CALL_W + CALL_GAP, w: CALL_W, gap: CALL_GAP }) +
    text(CALL_X0 + CALL_W / 2, y + 15, '…', 'th')
  );
};

// The stack or queue of a walk without recursion, in the place of the call row (MAR-288). A stack has its top on the
// right and drops its oldest cells after '…' when it is too long; a queue has its front on the left and drops its last.
export const todoRow = (label: string, sub: string, items: readonly [string, CellState][], y: number, kind: 'stack' | 'queue'): string => {
  const o = { sub, x0: CALL_X0, w: CALL_W, gap: CALL_GAP };
  if (items.length <= FIT) return row(label, items, y, o);
  if (kind === 'stack') return row(label, items.slice(-(FIT - 1)), y, { ...o, x0: CALL_X0 + CALL_W + CALL_GAP }) + text(CALL_X0 + CALL_W / 2, y + 15, '…', 'th');
  return row(label, items.slice(0, FIT - 1), y, o) + text(CALL_X0 + (FIT - 1) * (CALL_W + CALL_GAP) + CALL_W / 2, y + 15, '…', 'th');
};

// A call's cell as its box in the call row shows it: 1,2 for (1, 2).
export const short = (r: number, c: number): string => `${r},${c}`;

export const islandsEn = (n: number): string => `${n} ${n === 1 ? 'island' : 'islands'}`;
export const islandsRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? 'остров' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'острова' : 'островов';
  return `${n} ${word}`;
};
