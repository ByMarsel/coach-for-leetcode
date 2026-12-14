// 221. Maximal Square, on our own 4 × 4 grid of 0s and 1s: each 1 keeps the side of the biggest all-1 square whose
// bottom-right corner it is, one more than the smallest of its three neighbours above, to the left and on the diagonal.
import { W, T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const GRID = [
  [1, 1, 1, 0],
  [1, 1, 1, 1],
  [1, 1, 1, 1],
  [0, 1, 1, 1],
];
const M = GRID.length;
const N = GRID[0]?.length ?? 0;
const one = (r: number, c: number): boolean => GRID[r]?.[c] === 1;
const at = (r: number, c: number): string => `(${r}, ${c})`;
const grid = (g: readonly number[][]): string => g.map((r) => `[${r.join(', ')}]`).join(', ');
// The cells whose three reads get a step each: the first inner cell, and the one an upper 0 holds back.
const DETAILED = ['1,1', '2,3'];

// Brute force: try every square and keep the biggest that is all 1s.
const WANT = ((): number => {
  let best = 0;
  for (let r = 0; r < M; r++)
    for (let c = 0; c < N; c++)
      for (let k = 1; r + k <= M && c + k <= N; k++) {
        let full = true;
        for (let a = r; a < r + k; a++) for (let b = c; b < c + k; b++) if (!one(a, b)) full = false;
        if (full) best = Math.max(best, k * k);
      }
  return best;
})();

// The three neighbours a cell reads.
type From = 'up' | 'left' | 'diag';
type Read = [From, EdgeKind];
const STEP: Record<From, [number, number]> = { up: [-1, 0], left: [0, -1], diag: [-1, -1] };
type View = {
  dp: number[][];
  // Cells the loop has reached: they show dp, the others still show the grid.
  seen: boolean[][];
  cur: [number, number] | null;
  reads: Read[];
  // The answer: the top-left corner and the side of the biggest square.
  square: [number, number, number] | null;
};
type Look = { reads?: Read[]; square?: [number, number, number] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const dp: number[][] = GRID.map((line) => line.map(() => 0));
  const seen: boolean[][] = GRID.map((line) => line.map(() => false));
  let r: number | null = null;
  let c: number | null = null;
  let up: number | null = null;
  let left: number | null = null;
  let diag: number | null = null;
  let side: number | null = null;
  const fmt = (): string => `[${dp.map((line) => `[${line.join(', ')}]`).join(', ')}]`;
  const get = (a: number, b: number): number => dp[a]?.[b] ?? 0;
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['dp', fmt()], ['side', show(side)], ['r', show(r)], ['c', show(c)], ['up', show(up)], ['left', show(left)], ['diag', show(diag)]],
      cap: T(en, ru),
      view: {
        dp: dp.map((x) => [...x]),
        seen: seen.map((x) => [...x]),
        cur: look.square ? null : r !== null && c !== null ? [r, c] : null,
        reads: look.reads ?? [],
        square: look.square ?? null,
      },
    });
  };

  push(
    1,
    'dp[r][c]: the side of the biggest square of 1s whose bottom-right corner is (r, c). All 0 to begin with',
    'dp[r][c]: сторона самого большого квадрата из единиц, у которого правый нижний угол в (r, c). Сначала везде 0',
  );
  side = 0;
  push(2, 'No square found yet: side = 0', 'Квадратов пока нет: side = 0');
  for (let i = 0; i < M; i++) {
    r = i;
    c = null;
    push(3, i === 0 ? 'Row 0, left to right' : `Row ${i}: row ${i - 1} above it is done`, i === 0 ? 'Строка 0 слева направо' : `Строка ${i}: строка ${i - 1} над ней готова`);
    for (let j = 0; j < N; j++) {
      c = j;
      const row = seen[i];
      if (row) row[j] = true;
      if (!one(i, j)) {
        push(4, `${at(i, j)} is 0: no square of 1s has its corner here, dp stays 0`, `${at(i, j)} — это 0: здесь не кончается ни один квадрат из единиц, dp остаётся 0`);
        continue;
      }
      const read = (k: From): number => {
        const [dr, dc] = STEP[k];
        return i + dr >= 0 && j + dc >= 0 ? get(i + dr, j + dc) : 0;
      };
      const inGrid = (k: From): boolean => i + STEP[k][0] >= 0 && j + STEP[k][1] >= 0;
      up = read('up');
      left = read('left');
      diag = read('diag');
      if (DETAILED.includes(`${i},${j}`)) {
        push(4, `${at(i, j)} is 1: how big a square can end here?`, `${at(i, j)} — это 1: какой квадрат может здесь кончаться?`);
        push(5, `Above: up = dp[${i - 1}][${j}] = ${up}`, `Сверху: up = dp[${i - 1}][${j}] = ${up}`, { reads: [['up', 'alt']] });
        push(6, `To the left: left = dp[${i}][${j - 1}] = ${left}`, `Слева: left = dp[${i}][${j - 1}] = ${left}`, { reads: [['left', 'alt']] });
        push(7, `On the diagonal: diag = dp[${i - 1}][${j - 1}] = ${diag}`, `По диагонали: diag = dp[${i - 1}][${j - 1}] = ${diag}`, { reads: [['diag', 'alt']] });
      }
      const opts: [From, number][] = [['up', up], ['left', left], ['diag', diag]];
      const low = Math.min(up, left, diag);
      const v = 1 + low;
      const line = dp[i];
      if (line) line[j] = v;
      const formula = `dp[${i}][${j}] = 1 + min(${up}, ${left}, ${diag}) = ${v}`;
      const holders = opts.filter(([, x]) => x === low).map(([k]) => k);
      const edgeCell = i === 0 || j === 0;
      const [en, ru] = edgeCell
        ? [`on the edge, only a 1 × 1 square ends here`, `край сетки, здесь кончается только квадрат 1 × 1`]
        : holders.length === 3
          ? [`all three reach ${low}, so a ${v} × ${v} square ends here`, `все три дают ${low}, поэтому здесь кончается квадрат ${v} × ${v}`]
          : [
              `${holders.join(' and ')} ${holders.length > 1 ? 'reach' : 'reaches'} only ${low}, so the biggest square here is ${v} × ${v}`,
              `${holders.join(' и ')} ${holders.length > 1 ? 'дают' : 'даёт'} только ${low}, поэтому самый большой квадрат здесь ${v} × ${v}`,
            ];
      push(8, `${formula}: ${en}`, `${formula}: ${ru}`, {
        reads: opts.filter(([k]) => inGrid(k)).map(([k, x]): Read => [k, x === low ? 'alt' : 'out']),
      });
      if (v > side) {
        side = v;
        push(9, `A new biggest square: side = ${side}`, `Новый самый большой квадрат: side = ${side}`);
      }
    }
  }
  // The pseudocode returns only the area; the square is found back for the picture: the first corner with dp == side.
  let square: [number, number, number] = [0, 0, side];
  for (let a = M - 1; a >= 0; a--) for (let b = N - 1; b >= 0; b--) if (get(a, b) === side) square = [a - side + 1, b - side + 1, side];
  push(
    10,
    `Answer: side * side = ${side} * ${side} = ${side * side}, the square with its corner at ${at(square[0] + side - 1, square[1] + side - 1)}`,
    `Ответ: side * side = ${side} * ${side} = ${side * side}, квадрат с углом в ${at(square[0] + side - 1, square[1] + side - 1)}`,
    { square },
  );
  return f;
}

// The drawing: one table. A cell not reached yet shows the grid (a 1 light, a 0 dark); a reached 1 shows its dp.
// Arrows into the current cell from the three cells it reads, dark for the ones that are not the smallest.
const CW = 50;
const CH = 30;
const GAP = 16;
const GX = (W - (N * CW + (N - 1) * GAP)) / 2;
const GY = 26;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CH + GAP);

function render(view: View): string {
  const { cur, square } = view;
  const reads = new Map(view.reads.map(([k, kind]) => [STEP[k].join(), kind] as const));
  const readAt = (r: number, c: number): EdgeKind | undefined => (cur ? reads.get(`${r - cur[0]},${c - cur[1]}`) : undefined);
  const inSquare = (r: number, c: number): boolean =>
    square !== null && r >= square[0] && r < square[0] + square[2] && c >= square[1] && c < square[1] + square[2];
  let s = '';
  for (let c = 0; c < N; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
  for (let r = 0; r < M; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
  for (let r = 0; r < M; r++)
    for (let c = 0; c < N; c++) {
      const seen = view.seen[r]?.[c] ?? false;
      const state: CellState =
        cur && cur[0] === r && cur[1] === c
          ? 'cur'
          : inSquare(r, c)
            ? 'done'
            : readAt(r, c) === 'alt'
              ? 'alt'
              : !one(r, c)
                ? 'out'
                : seen
                  ? 'fr'
                  : 'new';
      s += cell(X(c), Y(r), CW, CH, state, seen ? view.dp[r]?.[c] : GRID[r]?.[c]);
    }
  if (cur) {
    const [r, c] = cur;
    for (const [k, kind] of view.reads) {
      const [dr, dc] = STEP[k];
      const x1 = dc ? X(c) - GAP + 1 : X(c) + CW / 2;
      const y1 = dr ? Y(r) - GAP + 1 : Y(r) + CH / 2;
      s += edge(x1, y1, dc ? X(c) - 1 : x1, dr ? Y(r) - 1 : y1, kind, { arrow: true });
    }
  }
  return svg(Y(M) - GAP + 10, s, grid(GRID));
}

const walkthrough: Walkthrough<View> = {
  slug: 'maximal-square',
  pattern: 'dp',
  titleRu: 'Наибольший квадрат',
  hook: T('Each cell stores the side of the largest square ending there: 1 + min of three neighbours, O(m × n).', 'Клетка хранит сторону квадрата, кончающегося в ней: 1 + минимум трёх соседей, O(m × n).'),
  retold: T(
    `A grid holds 0s and 1s. Find the biggest square made only of 1s and return its area. Our example: ${grid(GRID)}. The biggest square of 1s is 3 × 3, so the answer is ${WANT}.`,
    `В сетке стоят нули и единицы. Нужно найти самый большой квадрат только из единиц и вернуть его площадь. Наш пример: ${grid(GRID)}. Самый большой квадрат из единиц — 3 × 3, ответ ${WANT}.`,
  ),
  example: T(
    `a ${M} × ${N} grid with 0s in two corners. Watch (2, 3): to the left a 3 × 3 square ends, but the 0 at (0, 3) leaves only 1 above, so (2, 3) gets 2.`,
    `сетка ${M} × ${N} с нулями в двух углах. Смотрите на (2, 3): слева кончается квадрат 3 × 3, но из-за нуля в (0, 3) сверху только 1, и у (2, 3) выходит 2.`,
  ),
  why: {
    en: [
      'A k × k square of 1s with its corner at (r, c) contains the (k - 1) × (k - 1) squares ending above, to the left and on the diagonal. So it exists exactly when all three of those cells reach k - 1: dp is 1 + the smallest of them.',
      'The smallest one is the limit: at (2, 3) the left reaches 3 and the diagonal 2, but up is 1, because the 0 at (0, 3) breaks every bigger square there.',
      'Row by row, the three cells a cell reads are filled before it, and side keeps the biggest value seen, so the area is side × side at the end.',
    ],
    ru: [
      'Квадрат k × k из единиц с углом в (r, c) содержит квадраты (k - 1) × (k - 1), которые кончаются сверху, слева и по диагонали. Поэтому он есть ровно тогда, когда все три клетки дают хотя бы k - 1: dp — это 1 + наименьшая из них.',
      'Наименьшая и ограничивает: в (2, 3) слева 3, по диагонали 2, но сверху 1 — ноль в (0, 3) ломает там любой квадрат побольше.',
      'По строкам все три клетки, которые читает клетка, заполнены раньше неё, а side хранит наибольшее значение, поэтому в конце площадь — side × side.',
    ],
  },
  complexity: T(
    'Time O(m × n): each cell reads three neighbours once. Memory O(m × n) for the table; a cell reads only its row and the row above, so two rows are enough.',
    'Время O(m × n): каждая клетка один раз читает трёх соседей. Память O(m × n) на таблицу; клетка читает только свою строку и строку над ней, так что хватит двух строк.',
  ),
  code: [
    'function maximalSquare(grid):',
    "    dp = table of the grid's size, all 0",
    '    side = 0',
    '    for each cell (r, c), row by row:',
    '        if grid[r][c] == 1:',
    '            up = dp[r - 1][c], or 0 off the grid',
    '            left = dp[r][c - 1], or 0 off the grid',
    '            diag = dp[r - 1][c - 1], or 0 off the grid',
    '            dp[r][c] = 1 + min(up, left, diag)',
    '            side = max(side, dp[r][c])',
    '    return side * side',
  ],
  legend: [
    ['new', T('a 1 of the grid, not reached yet', 'единица сетки, ещё не дошли')],
    ['out', T('a 0 of the grid', 'ноль сетки')],
    ['fr', T('side of the biggest square ending here', 'сторона самого большого квадрата с углом здесь')],
    ['cur', T('this step', 'этот шаг')],
    ['alt', T('the smallest neighbour, read from', 'наименьший сосед, берём отсюда')],
    ['done', T('the biggest square', 'самый большой квадрат')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const side = Number(last?.vars.find(([k]) => k === 'side')?.[1]);
    if (last === undefined) return { ok: false, msg: 'no steps' };
    if (side * side !== WANT) return { ok: false, msg: `area ${side * side}, brute force ${WANT}` };
    const sq = last.view.square;
    if (!sq || sq[2] !== side) return { ok: false, msg: 'no square drawn' };
    for (let a = sq[0]; a < sq[0] + side; a++) for (let b = sq[1]; b < sq[1] + side; b++) if (!one(a, b)) return { ok: false, msg: `drawn square has a 0 at ${at(a, b)}` };
    return { ok: true };
  },
};

export default walkthrough;
