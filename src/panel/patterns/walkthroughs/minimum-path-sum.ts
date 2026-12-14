// 64. Minimum Path Sum, on our own 3 × 4 grid of costs: each cell keeps the cheapest sum of a path that ends there,
// the cheaper of the cell above and the cell to the left plus its own cost. The cheap first step right is a trap.
import { W, T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const GRID = [
  [3, 1, 5, 1],
  [2, 6, 4, 2],
  [1, 1, 3, 2],
];
const M = GRID.length;
const N = GRID[0]?.length ?? 0;
const cost = (r: number, c: number): number => GRID[r]?.[c] ?? 0;
const at = (r: number, c: number): string => `(${r}, ${c})`;
const grid = (g: readonly number[][]): string => g.map((r) => `[${r.join(', ')}]`).join(', ');
const inf = (v: number): string => (v === Infinity ? '∞' : String(v));

// Brute force: the cheapest of all paths right and down.
const walk = (r: number, c: number): number =>
  r === M - 1 && c === N - 1 ? cost(r, c) : cost(r, c) + Math.min(r + 1 < M ? walk(r + 1, c) : Infinity, c + 1 < N ? walk(r, c + 1) : Infinity);
const WANT = walk(0, 0);
// Taking the cheaper next cell at every step, for the contrast.
const GREEDY = ((): { sum: number; cells: number[] } => {
  let r = 0;
  let c = 0;
  const cells = [cost(0, 0)];
  while (r < M - 1 || c < N - 1) {
    if (r === M - 1 || (c < N - 1 && cost(r, c + 1) <= cost(r + 1, c))) c++;
    else r++;
    cells.push(cost(r, c));
  }
  return { sum: cells.reduce((a, b) => a + b, 0), cells };
})();

type View = { dp: (number | null)[][]; cur: [number, number] | null; above: EdgeKind | null; beside: EdgeKind | null; path: [number, number][] };
type Look = { above?: EdgeKind | null; beside?: EdgeKind | null; path?: [number, number][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const dp: (number | null)[][] = GRID.map((line) => line.map((): number | null => null));
  let r: number | null = null;
  let c: number | null = null;
  let up: number | null = null;
  let left: number | null = null;
  const fmt = (): string => `[${dp.map((line) => `[${line.map((v) => (v === null ? '–' : v)).join(', ')}]`).join(', ')}]`;
  const get = (a: number, b: number): number => dp[a]?.[b] ?? 0;
  const put = (a: number, b: number, v: number): void => {
    const line = dp[a];
    if (line) line[b] = v;
  };
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['dp', fmt()], ['r', show(r)], ['c', show(c)], ['up', up === null ? show(up) : inf(up)], ['left', left === null ? show(left) : inf(left)]],
      cap: T(en, ru),
      view: {
        dp: dp.map((x) => [...x]),
        cur: look.path ? null : r !== null && c !== null ? [r, c] : null,
        above: look.above ?? null,
        beside: look.beside ?? null,
        path: look.path ?? [],
      },
    });
  };

  push(1, `An empty table the size of the grid; each cell shows its cost until it is filled`, `Пустая таблица размером с сетку; пока клетка не заполнена, в ней видна её цена`);
  for (let i = 0; i < M; i++) {
    r = i;
    c = null;
    push(2, i === 0 ? 'Row 0: the top edge' : `Row ${i}: row ${i - 1} above it is complete`, i === 0 ? 'Строка 0: верхний край' : `Строка ${i}: строка ${i - 1} над ней уже готова`);
    for (let j = 0; j < N; j++) {
      c = j;
      if (i === 0 && j === 0) {
        push(4, 'The start (0, 0): a path that ends here is the start alone', 'Старт (0, 0): путь, который здесь кончается, — сам старт');
        put(0, 0, cost(0, 0));
        push(5, `dp[0][0] = grid[0][0] = ${cost(0, 0)}`, `dp[0][0] = grid[0][0] = ${cost(0, 0)}`);
        continue;
      }
      up = i > 0 ? get(i - 1, j) : Infinity;
      push(
        7,
        i > 0 ? `${at(i, j)} from above: up = dp[${i - 1}][${j}] = ${up}` : `${at(i, j)}: r == 0, nothing above, up = ∞`,
        i > 0 ? `${at(i, j)} сверху: up = dp[${i - 1}][${j}] = ${up}` : `${at(i, j)}: r == 0, сверху ничего нет, up = ∞`,
        { above: i > 0 ? 'alt' : null },
      );
      left = j > 0 ? get(i, j - 1) : Infinity;
      push(
        8,
        j > 0 ? `From the left: left = dp[${i}][${j - 1}] = ${left}` : 'c == 0, nothing to the left, left = ∞',
        j > 0 ? `Слева: left = dp[${i}][${j - 1}] = ${left}` : 'c == 0, слева ничего нет, left = ∞',
        { beside: j > 0 ? 'alt' : null },
      );
      const low = Math.min(up, left);
      const v = low + cost(i, j);
      put(i, j, v);
      const formula = `dp[${i}][${j}] = min(${inf(up)}, ${inf(left)}) + ${cost(i, j)} = ${v}`;
      const both = i > 0 && j > 0;
      const fromUp = up <= left;
      push(
        9,
        both ? `${formula}: coming ${fromUp ? 'from above' : 'from the left'} is cheaper` : `${formula}: the only way in is ${i > 0 ? 'from above' : 'from the left'}`,
        both ? `${formula}: ${fromUp ? 'сверху' : 'слева'} дешевле` : `${formula}: войти можно только ${i > 0 ? 'сверху' : 'слева'}`,
        {
          above: i > 0 ? (fromUp ? 'alt' : 'out') : null,
          beside: j > 0 ? (fromUp && both ? 'out' : 'alt') : null,
        },
      );
    }
  }
  // The pseudocode returns only the sum; the path is traced back for the picture.
  const path: [number, number][] = [];
  for (let a = M - 1, b = N - 1; ; ) {
    path.unshift([a, b]);
    if (a === 0 && b === 0) break;
    if (b === 0 || (a > 0 && get(a - 1, b) <= get(a, b - 1))) a--;
    else b--;
  }
  const costs = path.map(([a, b]) => cost(a, b)).join(' → ');
  const ans = get(M - 1, N - 1);
  push(
    10,
    `Answer: dp[${M - 1}][${N - 1}] = ${ans}, the path ${costs}. Taking the cheaper next cell at every step goes ${GREEDY.cells.join(' → ')} = ${GREEDY.sum}`,
    `Ответ: dp[${M - 1}][${N - 1}] = ${ans}, путь ${costs}. Если на каждом шаге брать клетку подешевле, выйдет ${GREEDY.cells.join(' → ')} = ${GREEDY.sum}`,
    { path },
  );
  return f;
}

// The drawing: the table, an empty cell showing its cost as +cost; arrows into the current cell from the cells it
// reads, the dearer one dark once min has chosen.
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
  const onPath = (r: number, c: number): boolean => view.path.some(([a, b]) => a === r && b === c);
  let s = '';
  for (let c = 0; c < N; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
  for (let r = 0; r < M; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
  for (let r = 0; r < M; r++)
    for (let c = 0; c < N; c++) {
      const v = view.dp[r]?.[c] ?? null;
      const state: CellState = isCur(r, c) ? 'cur' : onPath(r, c) ? 'done' : isRead(r, c) ? 'alt' : v === null ? 'new' : 'fr';
      s += cell(X(c), Y(r), CW, CH, state, v === null ? `+${cost(r, c)}` : v);
    }
  if (cur !== null) {
    const [r, c] = cur;
    if (view.above) s += edge(X(c) + CW / 2, Y(r) - GAP + 2, X(c) + CW / 2, Y(r) - 1, view.above, { arrow: true });
    if (view.beside) s += edge(X(c) - GAP + 2, Y(r) + CH / 2, X(c) - 1, Y(r) + CH / 2, view.beside, { arrow: true });
  }
  return svg(Y(M) - GAP + 10, s, grid(GRID));
}

const walkthrough: Walkthrough<View> = {
  slug: 'minimum-path-sum',
  pattern: 'dp',
  titleRu: 'Путь с минимальной суммой',
  hook: T('Each cell costs itself plus the cheaper of the cells above and to the left: O(m × n).', 'Цена клетки — она сама плюс меньшая из цен клеток сверху и слева, O(m × n).'),
  retold: T(
    `A grid holds a cost in every cell. Go from the top-left corner to the bottom-right one, stepping only right or down, and pay for every cell you stand on, both corners included. Find the smallest total. Our example: ${grid(GRID)}, the answer is ${WANT}.`,
    `В каждой клетке сетки записана цена. Нужно пройти из левого верхнего угла в правый нижний, шагая только вправо или вниз, и заплатить за каждую клетку на пути, оба угла тоже. Найти наименьшую сумму. Наш пример: ${grid(GRID)}, ответ ${WANT}.`,
  ),
  example: T(
    `a ${M} × ${N} grid. The first step right costs only 1, but the cheapest path goes down the left column; the last cell takes 10 from the left over 12 from above.`,
    `сетка ${M} × ${N}. Первый шаг вправо стоит всего 1, но самый дешёвый путь идёт вниз по левому столбцу; последняя клетка берёт 10 слева, а не 12 сверху.`,
  ),
  why: {
    en: [
      'Every path into (r, c) arrives from (r - 1, c) or from (r, c - 1). The cheapest one is the cheapest way into the better of those two plus the cost of (r, c), so min of two finished cells is enough.',
      'A cell on the top row or the left column has one way in; the missing side counts as ∞, so min always takes the real one.',
      'Picking the cheaper next cell at each step is not enough: here the 1 to the right of the start leads to a total of 14, while the table finds 12 by going down first.',
    ],
    ru: [
      'Любой путь в (r, c) приходит из (r - 1, c) или из (r, c - 1). Самый дешёвый из них — самый дешёвый путь в лучшую из этих двух клеток плюс цена (r, c), поэтому хватает min из двух готовых клеток.',
      'В клетку верхней строки или левого столбца ведёт один вход; недостающая сторона считается ∞, поэтому min всегда берёт настоящую.',
      'Брать на каждом шаге клетку подешевле мало: здесь 1 справа от старта ведёт к сумме 14, а таблица находит 12, начиная шагом вниз.',
    ],
  },
  complexity: T(
    'Time O(m × n): each cell is one min and one addition. Memory O(m × n) for the table; a cell reads only its row and the row above, so one row of n cells is enough, or the grid itself can be overwritten.',
    'Время O(m × n): каждая клетка — один min и одно сложение. Память O(m × n) на таблицу; клетка читает только свою строку и строку над ней, так что хватит одной строки из n клеток, а можно писать прямо в сетку.',
  ),
  code: [
    'function minPathSum(grid):',
    "    dp = table of the grid's size",
    '    for r from 0 to rows - 1:',
    '        for c from 0 to cols - 1:',
    '            if r == 0 and c == 0:',
    '                dp[r][c] = grid[r][c]',
    '                continue',
    '            up = dp[r - 1][c] if r > 0 else infinity',
    '            left = dp[r][c - 1] if c > 0 else infinity',
    '            dp[r][c] = min(up, left) + grid[r][c]',
    '    return dp[rows - 1][cols - 1]',
  ],
  legend: [
    ['new', T('not filled yet: +its cost', 'ещё не заполнено: +цена')],
    ['fr', T('cheapest sum into this cell', 'самая дешёвая сумма до клетки')],
    ['cur', T('this step', 'этот шаг')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('the cheapest path', 'самый дешёвый путь')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'dp')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no dp in the last step' };
    const got = (JSON.parse(shown) as number[][]).at(-1)?.at(-1);
    if (got !== WANT) return { ok: false, msg: `dp ${got}, brute force ${WANT}` };
    const { path } = last.view;
    const sum = path.reduce((a, [r, c]) => a + cost(r, c), 0);
    const steps = path.every(([r, c], k) => {
      const prev = path[k - 1];
      return prev === undefined ? r === 0 && c === 0 : r + c === prev[0] + prev[1] + 1 && r >= prev[0] && c >= prev[1];
    });
    const ends = path.at(-1)?.join() === `${M - 1},${N - 1}`;
    if (!steps || !ends || sum !== WANT) return { ok: false, msg: `drawn path sums to ${sum}` };
    return { ok: true };
  },
};

export default walkthrough;
