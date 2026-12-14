// 120. Triangle, on our own triangle of four rows, solved from the bottom up: each cell keeps the cheapest way down
// from it, its own number plus the cheaper of the two cells under it. The cheap 1 near the top hides dear cells below.
import { T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const TRI = [[2], [4, 1], [3, 8, 9], [1, 6, 7, 2]];
const ROWS = TRI.length;
const val = (r: number, c: number): number => TRI[r]?.[c] ?? 0;
const at = (r: number, c: number): string => `(${r}, ${c})`;
const tri = (t: readonly number[][]): string => t.map((r) => `[${r.join(', ')}]`).join(', ');

// Brute force: every way down, one of two cells below at each row.
const walk = (r: number, c: number): number => (r === ROWS - 1 ? val(r, c) : val(r, c) + Math.min(walk(r + 1, c), walk(r + 1, c + 1)));
const WANT = walk(0, 0);
// Going down to the cheaper of the two cells below at every row, for the contrast.
const GREEDY = ((): number[] => {
  const cells = [val(0, 0)];
  for (let r = 0, c = 0; r < ROWS - 1; r++) {
    if (val(r + 1, c + 1) < val(r + 1, c)) c++;
    cells.push(val(r + 1, c));
  }
  return cells;
})();
const sum = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0);

type View = {
  best: number[][];
  // Rows from this one down hold their final cheapest sums.
  ready: number;
  cur: [number, number] | null;
  left: EdgeKind | null;
  right: EdgeKind | null;
  path: [number, number][];
};
type Look = { left?: EdgeKind | null; right?: EdgeKind | null; path?: [number, number][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let best: number[][] | null = null;
  let ready = ROWS;
  let r: number | null = null;
  let c: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  const fmt = (): string => (best ? `[${best.map((line) => `[${line.join(', ')}]`).join(', ')}]` : show(null));
  const get = (a: number, b: number): number => best?.[a]?.[b] ?? 0;
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['best', fmt()], ['r', show(r)], ['c', show(c)], ['left', show(left)], ['right', show(right)]],
      cap: T(en, ru),
      view: {
        best: (best ?? TRI).map((x) => [...x]),
        ready,
        cur: look.path ? null : r !== null && c !== null ? [r, c] : null,
        left: look.left ?? null,
        right: look.right ?? null,
        path: look.path ?? [],
      },
    });
  };

  best = TRI.map((line) => [...line]);
  ready = ROWS - 1;
  push(
    1,
    `best starts as a copy of the triangle. The bottom row is already right: from a cell there the way down is the cell alone`,
    `best — копия треугольника. Нижняя строка уже верна: из её клетки путь вниз — это сама клетка`,
  );
  for (let i = ROWS - 2; i >= 0; i--) {
    r = i;
    c = null;
    push(
      2,
      `Row ${i}: every cell of row ${i + 1} below already holds its cheapest way down`,
      `Строка ${i}: в каждой клетке строки ${i + 1} под ней уже самый дешёвый путь вниз`,
    );
    for (let j = 0; j <= i; j++) {
      c = j;
      left = get(i + 1, j);
      push(4, `${at(i, j)} = ${val(i, j)}: down to the left, left = best[${i + 1}][${j}] = ${left}`, `${at(i, j)} = ${val(i, j)}: вниз влево, left = best[${i + 1}][${j}] = ${left}`, {
        left: 'alt',
      });
      right = get(i + 1, j + 1);
      push(5, `Down to the right: right = best[${i + 1}][${j + 1}] = ${right}`, `Вниз вправо: right = best[${i + 1}][${j + 1}] = ${right}`, { right: 'alt' });
      const v = val(i, j) + Math.min(left, right);
      const row = best[i];
      if (row) row[j] = v;
      const formula = `best[${i}][${j}] = ${val(i, j)} + min(${left}, ${right}) = ${v}`;
      // A cell cheaper than its neighbour on the left that still ends up dearer: what lies below it decides.
      const trap = j > 0 && val(i, j) < val(i, j - 1) && v > get(i, j - 1);
      const goLeft = left <= right;
      push(
        6,
        trap
          ? `${formula}: the cheap ${val(i, j)} has only dear cells below it, so it is worse than ${at(i, j - 1)} with ${get(i, j - 1)}`
          : `${formula}: go down to the ${goLeft ? 'left' : 'right'}`,
        trap
          ? `${formula}: под дешёвой ${val(i, j)} только дорогие клетки, поэтому она хуже ${at(i, j - 1)} с ${get(i, j - 1)}`
          : `${formula}: идём вниз ${goLeft ? 'влево' : 'вправо'}`,
        { left: goLeft ? 'alt' : 'out', right: goLeft ? 'out' : 'alt' },
      );
    }
    ready = i;
  }
  // The pseudocode returns only the sum; the path is traced down for the picture.
  const path: [number, number][] = [[0, 0]];
  for (let a = 0, b = 0; a < ROWS - 1; a++) {
    if (get(a + 1, b + 1) < get(a + 1, b)) b++;
    path.push([a + 1, b]);
  }
  const cells = path.map(([a, b]) => val(a, b)).join(' → ');
  push(
    7,
    `Answer: best[0][0] = ${get(0, 0)}, the path ${cells}. Going down to the cheaper cell at each row gives ${GREEDY.join(' → ')} = ${sum(GREEDY)}`,
    `Ответ: best[0][0] = ${get(0, 0)}, путь ${cells}. Если на каждой строке спускаться в клетку подешевле, выйдет ${GREEDY.join(' → ')} = ${sum(GREEDY)}`,
    { path },
  );
  return f;
}

// The drawing: the triangle on the left, best on the right; arrows into the current cell of best from the two cells
// under it, the dearer one dark once min has chosen.
const CW = 30;
const CH = 28;
const GAP = 6;
const STEP_Y = 40;
const WIDE = ROWS * CW + (ROWS - 1) * GAP;
const LX = 22;
const RX = LX + WIDE + 40;
const GY = 30;
const X = (x0: number, r: number, c: number): number => x0 + ((ROWS - 1 - r) * (CW + GAP)) / 2 + c * (CW + GAP);
const Y = (r: number): number => GY + r * STEP_Y;

function render(view: View, lang: 'en' | 'ru'): string {
  const { cur } = view;
  const isCur = (r: number, c: number): boolean => cur !== null && cur[0] === r && cur[1] === c;
  const onPath = (r: number, c: number): boolean => view.path.some(([a, b]) => a === r && b === c);
  const isRead = (r: number, c: number): boolean =>
    cur !== null && r === cur[0] + 1 && ((view.left === 'alt' && c === cur[1]) || (view.right === 'alt' && c === cur[1] + 1));
  let s = text(LX + WIDE / 2, GY - 16, lang === 'ru' ? 'треугольник' : 'triangle', 'th');
  s += text(RX + WIDE / 2, GY - 16, 'best', 'th');
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c <= r; c++) {
      s += cell(X(LX, r, c), Y(r), CW, CH, isCur(r, c) ? 'cur' : onPath(r, c) ? 'done' : 'new', val(r, c));
      const state: CellState = isCur(r, c) ? 'cur' : onPath(r, c) ? 'done' : isRead(r, c) ? 'alt' : r >= view.ready ? 'fr' : 'new';
      s += cell(X(RX, r, c), Y(r), CW, CH, state, view.best[r]?.[c]);
    }
  if (cur !== null) {
    const [r, c] = cur;
    const toX = X(RX, r, c) + CW / 2;
    const toY = Y(r) + CH;
    if (view.left) s += edge(X(RX, r + 1, c) + CW / 2, Y(r + 1), toX - 4, toY, view.left, { arrow: true });
    if (view.right) s += edge(X(RX, r + 1, c + 1) + CW / 2, Y(r + 1), toX + 4, toY, view.right, { arrow: true });
  }
  return svg(Y(ROWS - 1) + CH + 8, s, tri(TRI));
}

const walkthrough: Walkthrough<View> = {
  slug: 'triangle',
  pattern: 'dp',
  titleRu: 'Минимальный путь в треугольнике',
  hook: T('Go up from the bottom row: each cell adds the cheaper of the two best sums under it, O(n²).', 'Идём снизу вверх: каждая клетка прибавляет меньшую из двух лучших сумм под ней — O(n²).'),
  label: T('From the bottom up', 'Снизу вверх'),
  retold: T(
    `Numbers are stacked in a triangle: one in the first row, two in the second, and so on. Walk from the top to the bottom row; from a cell you may step to either of the two cells right under it. Find the smallest sum of the numbers on such a walk. Our example: ${tri(TRI)}, the answer is ${WANT}.`,
    `Числа сложены треугольником: одно в первой строке, два во второй и так далее. Нужно пройти от вершины до нижней строки; из клетки можно шагнуть в любую из двух клеток прямо под ней. Найти наименьшую сумму чисел на таком пути. Наш пример: ${tri(TRI)}, ответ ${WANT}.`,
  ),
  example: T(
    `a triangle of ${ROWS} rows. The 1 in row 1 looks like the better start, but everything under it is dear: from the bottom up it ends with 12 against 8 for the 4 next to it.`,
    `треугольник из ${ROWS} строк. Единица в строке 1 кажется лучшим началом, но всё под ней дорогое: снизу вверх у неё выходит 12, а у четвёрки рядом — 8.`,
  ),
  why: {
    en: [
      'From a cell, the cheapest way down is its own number plus the cheaper of the cheapest ways down from the two cells under it. Going row by row from the bottom, those two are always ready.',
      'Every cell of the bottom row is a finished walk on its own, so the copy of the triangle already holds the right values there, and nothing else needs a base case.',
      'Choosing the cheaper cell on the way down looks only one row ahead: here it takes the 1 and pays 17. Each cell of best has already seen every walk below it.',
    ],
    ru: [
      'Из клетки самый дешёвый путь вниз — её число плюс меньший из самых дешёвых путей из двух клеток под ней. Если идти по строкам снизу, эти две всегда уже готовы.',
      'Каждая клетка нижней строки — уже законченный путь, поэтому в копии треугольника там сразу верные значения, и других базовых случаев не нужно.',
      'Выбирать на спуске клетку подешевле — значит смотреть только на строку вперёд: здесь так берут 1 и платят 17. Каждая клетка best уже учла все пути под собой.',
    ],
  },
  complexity: T(
    'Time O(n²) for n rows: each of the about n²/2 cells is one min and one addition. Memory O(n²) for the copy; a row reads only the row under it, so one array of n numbers is enough.',
    'Время O(n²) для n строк: каждая из примерно n²/2 клеток — один min и одно сложение. Память O(n²) на копию; строка читает только строку под собой, так что хватит одного массива из n чисел.',
  ),
  code: [
    'function minimumTotal(tri):',
    '    best = copy of tri',
    '    for r from len(tri) - 2 down to 0:',
    '        for c from 0 to r:',
    '            left = best[r + 1][c]',
    '            right = best[r + 1][c + 1]',
    '            best[r][c] = tri[r][c] + min(left, right)',
    '    return best[0][0]',
  ],
  legend: [
    ['new', T('a number of the triangle', 'число треугольника')],
    ['fr', T('cheapest way down from this cell', 'самый дешёвый путь вниз из клетки')],
    ['cur', T('this step', 'этот шаг')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('the cheapest walk', 'самый дешёвый путь')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'best')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no best in the last step' };
    const got = (JSON.parse(shown) as number[][])[0]?.[0];
    if (got !== WANT) return { ok: false, msg: `best ${got}, brute force ${WANT}` };
    const { path } = last.view;
    const total = path.reduce((a, [r, c]) => a + val(r, c), 0);
    const steps = path.length === ROWS && path.every(([r, c], k) => r === k && (k === 0 ? c === 0 : c - (path[k - 1]?.[1] ?? 0) <= 1 && c >= (path[k - 1]?.[1] ?? 0)));
    if (!steps || total !== WANT) return { ok: false, msg: `drawn walk sums to ${total}` };
    return { ok: true };
  },
};

export default walkthrough;
