// The board both N-Queens walkthroughs draw, and the rule they place queens by. Shared by n-queens and n-queens-ii;
// not a walkthrough itself, so it is not in the registry.
import { T, cell, text } from '../core.ts';
import type { CellState, Text } from '../core.ts';

// queens[r] is the column of the queen in row r; the next queen goes to row queens.length.
export type Queens = readonly number[];

export const at = (r: number, c: number): string => `(${r}, ${c})`;

// Why column c of the next row is attacked, by the first queen above that attacks it; null when the cell is free.
export const attackOf = (queens: Queens, c: number): Text | null => {
  const r = queens.length;
  for (const [qr, qc] of queens.entries()) {
    if (qc === c) return T(`${c}: column of ${at(qr, qc)}`, `${c}: столбец ${at(qr, qc)}`);
    if (Math.abs(qc - c) === r - qr) return T(`${c}: diagonal of ${at(qr, qc)}`, `${c}: диагональ ${at(qr, qc)}`);
  }
  return null;
};

export const freeColumns = (queens: Queens, n: number): number[] =>
  Array.from({ length: n }, (_, c) => c).filter((c) => attackOf(queens, c) === null);

// Every arrangement of n queens, one per row, found by trying all n^n of them: the brute force for the checks.
export const bruteForce = (n: number): number[][] => {
  const all: number[][] = [];
  for (let code = 0; code < n ** n; code++) {
    const q = Array.from({ length: n }, (_, k) => Math.floor(code / n ** (n - 1 - k)) % n);
    const ok = q.every((c, r) => q.every((c2, r2) => r2 === r || (c2 !== c && Math.abs(c2 - c) !== Math.abs(r2 - r))));
    if (ok) all.push(q);
  }
  return all;
};

export type Board = {
  // Queens on the board: the ones above in 'fr', the one just placed in 'cur', a full board in 'done'.
  queens: number[];
  last: CellState;
  // The row being filled and its attacked columns, drawn with ×; null when no row is being looked at.
  row: number | null;
  attacked: number[];
  // Columns of that row tried already and left behind (the runs without recursion, MAR-290), drawn faded.
  passed?: number[];
};

// The board with its row and column numbers, cells of size s from (x0, y0).
export function drawBoard(n: number, b: Board, x0: number, y0: number, s: number): string {
  const X = (c: number): number => x0 + c * (s + 2);
  const Y = (r: number): number => y0 + r * (s + 2);
  let out = '';
  for (let c = 0; c < n; c++) out += text(X(c) + s / 2, y0 - 10, c, 'ts');
  for (let r = 0; r < n; r++) out += text(x0 - 10, Y(r) + s / 2, r, 'ts');
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const q = b.queens[r] === c;
      const here = r === b.row;
      const st: CellState = q
        ? r === b.queens.length - 1
          ? b.last
          : b.last === 'done'
            ? 'done'
            : 'fr'
        : here && b.passed?.includes(c)
          ? 'out'
          : here && b.attacked.includes(c)
            ? 'alt'
            : 'new';
      out += cell(X(c), Y(r), s, s, st, q ? 'Q' : st === 'alt' ? '×' : undefined);
    }
  return out;
}

// A small board without numbers: one saved arrangement.
export function miniBoard(n: number, queens: readonly number[], x0: number, y0: number, s: number): string {
  let out = '';
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      out += `<g class="st-${queens[r] === c ? 'done' : 'new'}"><rect x="${x0 + c * s}" y="${y0 + r * s}" width="${s}" height="${s}" rx="1"/></g>`;
  return out;
}
