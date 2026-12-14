// 63. Unique Paths II, on our own 3 × 4 grid with two rocks: a rock holds 0 paths, so every cell behind it gets its
// paths from one side only, and the top row stops being all ones right after the rock on it.
import { W, T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

// 1 is a rock.
const GRID = [
  [0, 0, 1, 0],
  [0, 0, 0, 0],
  [0, 1, 0, 0],
];
const M = GRID.length;
const N = GRID[0]?.length ?? 0;
const rock = (r: number, c: number): boolean => GRID[r]?.[c] === 1;
const at = (r: number, c: number): string => `(${r}, ${c})`;
const grid = (g: readonly number[][]): string => g.map((r) => `[${r.join(', ')}]`).join(', ');
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const pathsEn = (n: number): string => `${n} ${n === 1 ? 'path' : 'paths'}`;
const pathsRu = (n: number): string => `${n} ${ruPlural(n, 'путь', 'пути', 'путей')}`;

// Brute force: walk every path right and down that never steps on a rock.
const walk = (r: number, c: number): number =>
  r >= M || c >= N || rock(r, c) ? 0 : r === M - 1 && c === N - 1 ? 1 : walk(r + 1, c) + walk(r, c + 1);
const WANT = walk(0, 0);

type View = { dp: (number | null)[][]; cur: [number, number] | null; above: EdgeKind | null; beside: EdgeKind | null; answer: boolean };
type Look = { above?: EdgeKind | null; beside?: EdgeKind | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const dp: (number | null)[][] = GRID.map((line) => line.map((): number | null => null));
  let r: number | null = null;
  let c: number | null = null;
  let up: number | null = null;
  let left: number | null = null;
  let answer = false;
  const fmt = (): string => `[${dp.map((line) => `[${line.map((v) => (v === null ? '–' : v)).join(', ')}]`).join(', ')}]`;
  const get = (a: number, b: number): number => dp[a]?.[b] ?? 0;
  const put = (a: number, b: number, v: number): void => {
    const line = dp[a];
    if (line) line[b] = v;
  };
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['dp', fmt()], ['r', show(r)], ['c', show(c)], ['up', show(up)], ['left', show(left)]],
      cap: T(en, ru),
      view: {
        dp: dp.map((x) => [...x]),
        cur: answer ? [M - 1, N - 1] : r !== null && c !== null ? [r, c] : null,
        above: look.above ?? null,
        beside: look.beside ?? null,
        answer,
      },
    });
  };
  // Why a neighbour gives no paths: it is a rock, or nothing reaches it.
  const why0 = (a: number, b: number): [string, string] =>
    rock(a, b) ? [`, ${at(a, b)} is a rock`, `, ${at(a, b)} — камень`] : [`, no path reaches ${at(a, b)}`, `, в ${at(a, b)} не ведёт ни один путь`];

  push(1, `An empty table the size of the grid, ${M} × ${N}; the rocks are at (0, 2) and (2, 1)`, `Пустая таблица размером с сетку, ${M} × ${N}; камни в (0, 2) и (2, 1)`);
  for (let i = 0; i < M; i++) {
    r = i;
    c = null;
    push(2, i === 0 ? 'Row 0: the top edge' : `Row ${i}: row ${i - 1} above it is complete`, i === 0 ? 'Строка 0: верхний край' : `Строка ${i}: строка ${i - 1} над ней уже готова`);
    for (let j = 0; j < N; j++) {
      c = j;
      if (rock(i, j)) {
        push(4, `${at(i, j)}: grid[${i}][${j}] == 1, a rock`, `${at(i, j)}: grid[${i}][${j}] == 1, камень`);
        put(i, j, 0);
        push(5, `No path can end on a rock: dp[${i}][${j}] = 0, and cells after it get nothing through it`, `Ни один путь не кончается на камне: dp[${i}][${j}] = 0, и клетки за ним ничего через него не получат`);
        continue;
      }
      if (i === 0 && j === 0) {
        push(6, 'The start (0, 0), no rock on it', 'Старт (0, 0), камня нет');
        put(0, 0, 1);
        push(7, 'Standing on the start is one path: dp[0][0] = 1', 'Стоять на старте — один путь: dp[0][0] = 1');
        continue;
      }
      up = i > 0 ? get(i - 1, j) : 0;
      const upKind: EdgeKind | null = i > 0 ? (up > 0 ? 'alt' : 'out') : null;
      const [ue, ur] = i > 0 && up === 0 ? why0(i - 1, j) : ['', ''];
      push(
        9,
        i > 0 ? `${at(i, j)} from above: up = dp[${i - 1}][${j}] = ${up}${ue}` : `${at(i, j)}: r == 0, nothing above, up = 0`,
        i > 0 ? `${at(i, j)} сверху: up = dp[${i - 1}][${j}] = ${up}${ur}` : `${at(i, j)}: r == 0, сверху ничего нет, up = 0`,
        { above: upKind },
      );
      left = j > 0 ? get(i, j - 1) : 0;
      const leftKind: EdgeKind | null = j > 0 ? (left > 0 ? 'alt' : 'out') : null;
      const [le, lr] = j > 0 && left === 0 ? why0(i, j - 1) : ['', ''];
      push(
        10,
        j > 0 ? `From the left: left = dp[${i}][${j - 1}] = ${left}${le}` : 'c == 0, nothing to the left, left = 0',
        j > 0 ? `Слева: left = dp[${i}][${j - 1}] = ${left}${lr}` : 'c == 0, слева ничего нет, left = 0',
        { beside: leftKind },
      );
      const sum = up + left;
      put(i, j, sum);
      // Say where the paths came from when one side gave none.
      const side: [string, string] =
        sum === 0
          ? [': no path gets here', ': сюда не ведёт ни один путь']
          : up === 0 && j > 0 && i > 0
            ? [': all of them from the left', ': все слева']
            : left === 0 && i > 0 && j > 0
              ? [': all of them from above', ': все сверху']
              : ['', ''];
      push(11, `dp[${i}][${j}] = ${up} + ${left} = ${sum}${side[0]}`, `dp[${i}][${j}] = ${up} + ${left} = ${sum}${side[1]}`, { above: upKind, beside: leftKind });
    }
  }
  answer = true;
  const ans = get(M - 1, N - 1);
  push(12, `Answer: dp[${M - 1}][${N - 1}] = ${ans}, so ${pathsEn(ans)} go round both rocks`, `Ответ: dp[${M - 1}][${N - 1}] = ${ans}, всего ${pathsRu(ans)} в обход обоих камней`);
  return f;
}

// The drawing: the table over the grid, rocks dark; arrows into the current cell from the cells it reads,
// dark when that cell gives no paths.
const CW = 56;
const CH = 34;
const GAP = 16;
const GX = (W - (N * CW + (N - 1) * GAP)) / 2;
const GY = 26;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CH + GAP);

function render(view: View): string {
  const { cur } = view;
  const isCur = (r: number, c: number): boolean => cur !== null && cur[0] === r && cur[1] === c;
  const isRead = (r: number, c: number): boolean =>
    cur !== null && ((view.above === 'alt' && r === cur[0] - 1 && c === cur[1]) || (view.beside === 'alt' && r === cur[0] && c === cur[1] - 1));
  let s = '';
  for (let c = 0; c < N; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
  for (let r = 0; r < M; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
  for (let r = 0; r < M; r++)
    for (let c = 0; c < N; c++) {
      const v = view.dp[r]?.[c] ?? null;
      const state: CellState = isCur(r, c) ? (view.answer ? 'done' : 'cur') : isRead(r, c) ? 'alt' : rock(r, c) ? 'out' : v === null ? 'new' : 'fr';
      s += cell(X(c), Y(r), CW, CH, state, rock(r, c) && v === null ? '✕' : v);
    }
  if (cur !== null) {
    const [r, c] = cur;
    if (view.above) s += edge(X(c) + CW / 2, Y(r) - GAP + 2, X(c) + CW / 2, Y(r) - 1, view.above, { arrow: true });
    if (view.beside) s += edge(X(c) - GAP + 2, Y(r) + CH / 2, X(c) - 1, Y(r) + CH / 2, view.beside, { arrow: true });
  }
  return svg(Y(M) - GAP + 10, s, grid(GRID));
}

const walkthrough: Walkthrough<View> = {
  slug: 'unique-paths-ii',
  pattern: 'dp',
  titleRu: 'Уникальные пути II',
  hook: T('Each free cell sums the paths from above and from the left, and a rock holds 0: O(m × n).', 'Каждая свободная клетка складывает пути сверху и слева, а камень хранит 0, — O(m × n).'),
  retold: T(
    `A grid has free cells (0) and rocks (1). A robot starts in the top-left corner and steps only right or down, never onto a rock. Count the routes to the bottom-right corner. Our example: ${grid(GRID)}, ${pathsEn(WANT)}.`,
    `В сетке есть свободные клетки (0) и камни (1). Робот стартует в левом верхнем углу и шагает только вправо или вниз, на камни наступать нельзя. Посчитать маршруты до правого нижнего угла. Наш пример: ${grid(GRID)}, ${pathsRu(WANT)}.`,
  ),
  example: T(
    `a ${M} × ${N} grid with rocks at (0, 2) and (2, 1). Watch (0, 3): no rock there, yet 0 paths, because the rock before it cuts the top row. And (2, 2): its paths all come from above.`,
    `сетка ${M} × ${N} с камнями в (0, 2) и (2, 1). Смотрите на (0, 3): камня нет, а путей 0 — камень перед ней перерезал верхнюю строку. И на (2, 2): все её пути приходят сверху.`,
  ),
  why: {
    en: [
      'The paths into a free cell are the paths into the cell above plus the paths into the cell to the left, as without rocks: the last move comes from one of them.',
      'A rock holds 0, so it adds nothing to the cells after it. That alone removes every path through a rock; no path has to be checked.',
      'The edges are not all ones any more: along the top row only one straight line leads in, and after a rock it is cut, so (0, 3) gets 0.',
    ],
    ru: [
      'Пути в свободную клетку — это пути в клетку сверху плюс пути в клетку слева, как и без камней: последний шаг приходит из одной из них.',
      'В камне 0, поэтому он ничего не добавляет клеткам за ним. Одно это убирает все пути через камень, и ни один путь не нужно проверять отдельно.',
      'Края больше не сплошные единицы: в верхнюю строку ведёт только прямая линия, а после камня она обрывается, поэтому в (0, 3) — 0.',
    ],
  },
  complexity: T(
    'Time O(m × n): each cell is one check and one addition. Memory O(m × n) for the table, or one row of n cells, since a cell reads only its row and the row above.',
    'Время O(m × n): каждая клетка — одна проверка и одно сложение. Память O(m × n) на таблицу, или одна строка из n клеток: клетка читает только свою строку и строку над ней.',
  ),
  code: [
    'function uniquePathsWithObstacles(grid):',
    "    dp = table of the grid's size",
    '    for r from 0 to rows - 1:',
    '        for c from 0 to cols - 1:',
    '            if grid[r][c] == 1:',
    '                dp[r][c] = 0  // a rock: no path ends here',
    '            else if r == 0 and c == 0:',
    '                dp[r][c] = 1',
    '            else:',
    '                up = dp[r - 1][c] if r > 0 else 0',
    '                left = dp[r][c - 1] if c > 0 else 0',
    '                dp[r][c] = up + left',
    '    return dp[rows - 1][cols - 1]',
  ],
  legend: [
    ['new', T('empty', 'пусто')],
    ['fr', T('paths into this cell', 'путей в эту клетку')],
    ['out', T('rock', 'камень')],
    ['cur', T('this step', 'этот шаг')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'dp')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no dp in the last step' };
    const got = (JSON.parse(shown) as number[][]).at(-1)?.at(-1);
    if (got !== WANT) return { ok: false, msg: `dp ${got}, brute force ${WANT}` };
    if (last.view.dp.at(-1)?.at(-1) !== WANT || !last.view.answer) return { ok: false, msg: 'the answer is not drawn' };
    return { ok: true };
  },
};

export default walkthrough;
