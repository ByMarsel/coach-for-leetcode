// 62. Unique Paths, on our own 3 × 4 grid: the top row and the left column get 1 first, since a single straight line
// of moves reaches each of their cells, then every inner cell adds the paths that come in from above and from the left.
import { W, T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const M = 3;
const N = 4;
const at = (r: number, c: number): string => `(${r}, ${c})`;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const pathsEn = (n: number): string => `${n} ${n === 1 ? 'path' : 'paths'}`;
const pathsRu = (n: number): string => `${n} ${ruPlural(n, 'путь', 'пути', 'путей')}`;

// Brute force: walk every path, one move right or down at a time.
const walk = (r: number, c: number): number =>
  r === M - 1 && c === N - 1 ? 1 : (r + 1 < M ? walk(r + 1, c) : 0) + (c + 1 < N ? walk(r, c + 1) : 0);
const WANT = walk(0, 0);

type View = { dp: (number | null)[][]; cur: [number, number] | null; above: boolean; beside: boolean; answer: boolean };
type Look = { above?: boolean; beside?: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const dp: (number | null)[][] = Array.from({ length: M }, () => Array.from({ length: N }, (): number | null => null));
  let r: number | null = null;
  let c: number | null = null;
  let up: number | null = null;
  let left: number | null = null;
  let cur: [number, number] | null = null;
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
      view: { dp: dp.map((x) => [...x]), cur, above: look.above ?? false, beside: look.beside ?? false, answer },
    });
  };

  push(1, `An empty table: ${M} rows, ${N} columns, one cell per square of the grid`, `Пустая таблица: ${M} строки, ${N} столбца, по клетке на каждую клетку сетки`);
  for (let j = 0; j < N; j++) {
    c = j;
    cur = [0, j];
    put(0, j, 1);
    push(
      3,
      j === 0 ? 'The start (0, 0): standing still is one path, dp[0][0] = 1' : `Top row: only moves right reach ${at(0, j)}, dp[0][${j}] = 1`,
      j === 0 ? 'Старт (0, 0): стоять на месте — один путь, dp[0][0] = 1' : `Верхняя строка: в ${at(0, j)} приходят только шагами вправо, dp[0][${j}] = 1`,
    );
  }
  for (let i = 1; i < M; i++) {
    r = i;
    c = null;
    cur = null;
    push(4, `Row ${i}: row ${i - 1} above it is complete`, `Строка ${i}: строка ${i - 1} над ней уже готова`);
    c = 0;
    cur = [i, 0];
    put(i, 0, 1);
    push(5, `Left column: only moves down reach ${at(i, 0)}, dp[${i}][0] = 1`, `Левый столбец: в ${at(i, 0)} приходят только шагами вниз, dp[${i}][0] = 1`);
    for (let j = 1; j < N; j++) {
      c = j;
      cur = [i, j];
      up = get(i - 1, j);
      push(
        7,
        `${at(i, j)}: paths whose last move is down come from ${at(i - 1, j)}, up = ${up}`,
        `${at(i, j)}: пути, где последний шаг вниз, приходят из ${at(i - 1, j)}, up = ${up}`,
        { above: true },
      );
      left = get(i, j - 1);
      push(
        8,
        `Paths whose last move is right come from ${at(i, j - 1)}, left = ${left}`,
        `Пути, где последний шаг вправо, приходят из ${at(i, j - 1)}, left = ${left}`,
        { beside: true },
      );
      put(i, j, up + left);
      const sum = `dp[${i}][${j}] = ${up} + ${left} = ${up + left}`;
      push(
        9,
        `${sum}: no path ends with both moves, so the two groups just add up`,
        `${sum}: ни один путь не кончается обоими шагами сразу, поэтому группы просто складываются`,
        { above: true, beside: true },
      );
    }
  }
  cur = [M - 1, N - 1];
  answer = true;
  const ans = get(M - 1, N - 1);
  push(
    10,
    `Answer: dp[${M - 1}][${N - 1}] = ${pathsEn(ans)}. Every path makes ${M - 1} moves down and ${N - 1} right; choosing which ${M - 1} of the ${M + N - 2} go down also gives ${ans}`,
    `Ответ: dp[${M - 1}][${N - 1}] = ${ans}, всего ${pathsRu(ans)}. Каждый путь — ${M - 1} шага вниз и ${N - 1} вправо; выбрать, какие ${M - 1} из ${M + N - 2} идут вниз, тоже можно ${ans} способами`,
  );
  return f;
}

// The drawing, as on the card: the table, with arrows into the current cell from the cells it reads.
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
    cur !== null && ((view.above && r === cur[0] - 1 && c === cur[1]) || (view.beside && r === cur[0] && c === cur[1] - 1));
  let s = '';
  for (let c = 0; c < N; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
  for (let r = 0; r < M; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
  for (let r = 0; r < M; r++)
    for (let c = 0; c < N; c++) {
      const v = view.dp[r]?.[c] ?? null;
      const state: CellState = isCur(r, c) ? (view.answer ? 'done' : 'cur') : isRead(r, c) ? 'alt' : v === null ? 'new' : 'fr';
      s += cell(X(c), Y(r), CW, CH, state, v);
    }
  if (cur !== null) {
    const [r, c] = cur;
    if (view.above) s += edge(X(c) + CW / 2, Y(r) - GAP + 2, X(c) + CW / 2, Y(r) - 1, 'alt', { arrow: true });
    if (view.beside) s += edge(X(c) - GAP + 2, Y(r) + CH / 2, X(c) - 1, Y(r) + CH / 2, 'alt', { arrow: true });
  }
  return svg(Y(M) - GAP + 10, s, `${M} × ${N}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'unique-paths',
  pattern: 'dp',
  titleRu: 'Уникальные пути',
  hook: T('Each cell sums the paths into the cell above and the cell to the left; the edges hold 1: O(m × n).', 'Каждая клетка — сумма путей в клетку сверху и в клетку слева, края равны 1; всего O(m × n).'),
  retold: T(
    `A robot stands in the top-left corner of a grid with m rows and n columns and has to reach the bottom-right corner. It can only step right or down. Count the different routes it can take. Our example: a ${M} × ${N} grid, ${pathsEn(WANT)}.`,
    `Робот стоит в левом верхнем углу сетки из m строк и n столбцов и должен дойти до правого нижнего угла. Шагать можно только вправо или вниз. Посчитать, сколько у него разных маршрутов. Наш пример: сетка ${M} × ${N}, ${pathsRu(WANT)}.`,
  ),
  example: T(
    `a ${M} × ${N} grid. Watch the last cell: ${4} paths arrive from above and ${6} from the left, and they add up to the answer.`,
    `сетка ${M} × ${N}. Смотрите на последнюю клетку: сверху приходят 4 пути, слева 6, вместе они и дают ответ.`,
  ),
  why: {
    en: [
      'Every path into (r, c) makes its last move either down from (r - 1, c) or right from (r, c - 1). No path does both, so the paths into a cell are exactly the paths into those two cells, added up.',
      'A cell of the top row or the left column has only one way in, a straight line from the start, so it holds 1. These cells start the table.',
      'Row by row, left to right, both cells a cell reads are filled before it, so every cell is computed once from finished numbers.',
    ],
    ru: [
      'Любой путь в (r, c) делает последний шаг либо вниз из (r - 1, c), либо вправо из (r, c - 1). Обоими сразу не кончается ни один путь, поэтому пути в клетку — это ровно пути в эти две клетки, сложенные вместе.',
      'В клетку верхней строки или левого столбца ведёт только прямая линия от старта, поэтому в ней 1. С этих клеток таблица и начинается.',
      'По строкам слева направо обе клетки, которые читает клетка, заполнены раньше неё, поэтому каждая клетка считается один раз из готовых чисел.',
    ],
  },
  complexity: T(
    'Time O(m × n): each cell is one addition. Memory O(m × n) for the table; a cell reads only its own row and the row above, so one row of n cells is enough.',
    'Время O(m × n): каждая клетка — одно сложение. Память O(m × n) на таблицу; клетка читает только свою строку и строку над ней, так что хватит одной строки из n клеток.',
  ),
  code: [
    'function uniquePaths(m, n):',
    '    dp = table of m rows and n columns',
    '    for c from 0 to n - 1:',
    '        dp[0][c] = 1  // the top row: only moves right',
    '    for r from 1 to m - 1:',
    '        dp[r][0] = 1  // the left column: only moves down',
    '        for c from 1 to n - 1:',
    '            up = dp[r - 1][c]',
    '            left = dp[r][c - 1]',
    '            dp[r][c] = up + left',
    '    return dp[m - 1][n - 1]',
  ],
  legend: [
    ['new', T('empty', 'пусто')],
    ['fr', T('paths into this cell', 'путей в эту клетку')],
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
