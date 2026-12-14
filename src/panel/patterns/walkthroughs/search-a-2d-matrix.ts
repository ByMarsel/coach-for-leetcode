// 74. Search a 2D Matrix, on our own example: the rows read one after another are one sorted list, so binary search runs
// over indices 0..rows · cols − 1 and turns each mid into a row and a column. One mid lands on the start of the next row.
import { T, array, cell, show, stackedPointers, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const MATRIX = [
  [2, 4, 7, 9],
  [12, 15, 18, 20],
  [23, 26, 30, 34],
];
const TARGET = 26;
const ROWS = MATRIX.length;
const COLS = MATRIX[0]?.length ?? 0;
const FLAT = MATRIX.flat();

type Ptr = [number | null, string];
type View = { states: CellState[]; ptrs: Ptr[]; mid: number | null };

const valueAt = (k: number): number => MATRIX[Math.floor(k / COLS)]?.[k % COLS] ?? NaN;
const numbersRu = (n: number): string => `${n} ${n === 1 ? 'число' : n >= 2 && n <= 4 ? 'числа' : 'чисел'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let cols: number | null = null;
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let value: number | null = null;
  let found = false;
  const vars = (): [string, string][] => [
    ['cols', show(cols)],
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
    ['value', show(value)],
  ];
  const inRange = (k: number): boolean => lo !== null && hi !== null && k >= lo && k <= hi;
  const view = (): View => ({
    states: FLAT.map((_, k): CellState => {
      if (found && k === mid) return 'done';
      if (lo !== null && hi !== null && !inRange(k)) return 'out';
      return k === mid ? 'cur' : 'fr';
    }),
    ptrs: [[lo, 'lo'], ...(mid !== null && (found || inRange(mid)) ? [[mid, 'mid'] as Ptr] : []), [hi, 'hi']],
    mid: mid !== null && (found || inRange(mid)) ? mid : null,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  cols = COLS;
  push(1, `${COLS} numbers in a row: cols = ${cols}`, `В строке ${COLS} числа: cols = ${cols}`);
  lo = 0;
  push(2, 'lo starts at the first cell, 0', 'lo — первая клетка, 0');
  hi = ROWS * COLS - 1;
  push(3, `${ROWS} rows × ${COLS} = ${ROWS * COLS} cells: hi = ${hi}`, `${ROWS} строки × ${COLS} = ${ROWS * COLS} клеток: hi = ${hi}`);
  while (lo <= hi) {
    const n = hi - lo + 1;
    if (n === 1) push(4, `${lo} <= ${hi}: one number left`, `${lo} <= ${hi}: осталось одно число`);
    else push(4, `${lo} <= ${hi}: ${n} numbers left`, `${lo} <= ${hi}: осталось ${numbersRu(n)}`);
    mid = Math.floor((lo + hi) / 2);
    push(5, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const r = Math.floor(mid / COLS);
    const c = mid % COLS;
    value = valueAt(mid);
    const startsRow = c === 0 && r > 0;
    push(
      6,
      `${mid} / ${COLS} = ${r}, ${mid} mod ${COLS} = ${c}: row ${r}, column ${c}${startsRow ? ', the start of the next row' : ''}. value = ${value}`,
      `${mid} / ${COLS} = ${r}, ${mid} mod ${COLS} = ${c}: строка ${r}, столбец ${c}${startsRow ? ' — начало следующей строки' : ''}. value = ${value}`,
    );
    if (value === TARGET) {
      push(7, `${value} = ${TARGET}: found it`, `${value} = ${TARGET}: нашли`);
      found = true;
      push(8, `${TARGET} is in the matrix at row ${r}, column ${c}: return true`, `${TARGET} есть в матрице, в строке ${r}, столбце ${c}: возвращаем true`);
      return f;
    }
    push(7, `${value}, not ${TARGET}`, `${value}, а не ${TARGET}`);
    if (value < TARGET) {
      push(9, `${value} < ${TARGET}: look further on`, `${value} < ${TARGET}: ищем дальше`);
      lo = mid + 1;
      push(10, `Drop ${value} and everything before it: lo = ${lo}`, `Отбрасываем ${value} и всё, что раньше: lo = ${lo}`);
    } else {
      push(9, `${value} is not less than ${TARGET}`, `${value} не меньше ${TARGET}`);
      hi = mid - 1;
      push(12, `So ${value} > ${TARGET}: drop it and everything after it, hi = ${hi}`, `Значит, ${value} > ${TARGET}: отбрасываем его и всё, что дальше, hi = ${hi}`);
    }
  }
  push(13, `lo passed hi: ${TARGET} is not in the matrix, return false`, `lo обогнал hi: ${TARGET} в матрице нет, возвращаем false`);
  return f;
}

// The matrix under the flat list: same colours, so the cell mid points to shows in both.
const GRID_Y = 132;
const GW = 44;
const GH = 30;
const GGAP = 6;
const GX = (360 - (COLS * GW + (COLS - 1) * GGAP)) / 2;

const walkthrough: Walkthrough<View> = {
  slug: 'search-a-2d-matrix',
  pattern: 'binary-search',
  titleRu: 'Поиск в двумерной матрице',
  hook: T('One binary search over all cells, each mid turned into a row and a column: O(log(m · n)).', 'Один бинарный поиск по всем клеткам, mid переводим в строку и столбец: O(log(m · n)).'),
  retold: T(
    `You get a matrix where each row is sorted and each row starts with a number bigger than the last number of the row above. Say whether a target number is in it, in O(log(rows · cols)) time. Our example: the 3 × 4 matrix with rows ${MATRIX.map((r) => `[${r.join(', ')}]`).join(', ')} and ${TARGET} — the answer is true.`,
    `Дана матрица: каждая строка отсортирована, и каждая начинается с числа больше последнего числа строки выше. Нужно сказать, есть ли в ней искомое число, за O(log(строки · столбцы)). Наш пример: матрица 3 × 4 со строками ${MATRIX.map((r) => `[${r.join(', ')}]`).join(', ')} и ${TARGET} — ответ true.`,
  ),
  example: T(
    `Rows ${MATRIX.map((r) => `[${r.join(', ')}]`).join(', ')}, find ${TARGET}. On top, the same numbers read row after row as one list of ${ROWS * COLS}.`,
    `Строки ${MATRIX.map((r) => `[${r.join(', ')}]`).join(', ')}, ищем ${TARGET}. Сверху те же числа, прочитанные строка за строкой как один список из ${ROWS * COLS}.`,
  ),
  why: {
    en: [
      'Each row is sorted and starts above the end of the row before it, so the rows read one after another form one sorted list of rows · cols numbers.',
      'Binary search runs over that list’s indices without building it: index k is row floor(k / cols), column k mod cols. Here mid = 8 lands on 23, the first number of row 2.',
      'One search over all cells takes about log(rows · cols) steps, the same as finding the row first and then searching inside it.',
    ],
    ru: [
      'Каждая строка отсортирована и начинается выше конца предыдущей, поэтому строки, прочитанные одна за другой, — это один отсортированный список из строки · столбцы чисел.',
      'Бинарный поиск идёт по индексам этого списка, не собирая его: индекс k — это строка floor(k / cols), столбец k mod cols. Здесь mid = 8 попадает на 23 — первое число строки 2.',
      'Один поиск по всем клеткам занимает около log(строки · столбцы) шагов, столько же, сколько найти сначала строку, а потом искать внутри неё.',
    ],
  },
  complexity: T(
    'Time O(log(m · n)) for m rows and n columns: every step halves the range of cells. Memory O(1): the matrix is never copied into a list.',
    'Время O(log(m · n)) для m строк и n столбцов: каждый шаг делит диапазон клеток пополам. Память O(1): матрица в список не копируется.',
  ),
  code: [
    'function searchMatrix(matrix, target):',
    '    cols = len(matrix[0])',
    '    lo = 0',
    '    hi = len(matrix) * cols - 1',
    '    while lo <= hi:',
    '        mid = floor((lo + hi) / 2)',
    '        value = matrix[floor(mid / cols)][mid mod cols]',
    '        if value == target:',
    '            return true',
    '        if value < target:',
    '            lo = mid + 1',
    '        else:',
    '            hi = mid - 1',
    '    return false',
  ],
  legend: [
    ['fr', T('still in the range', 'ещё в диапазоне')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('thrown away', 'отброшено')],
    ['done', T('found', 'найдено')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: FLAT, states: view.states, y: 24, w: 24, gap: 4, h: 32 });
    let s = a.svg + stackedPointers(view.ptrs.flatMap(([i, n]: Ptr): [number, string][] => (i === null || i < 0 || i >= FLAT.length ? [] : [[a.X(i) + a.w / 2, n]])), 62).svg;
    for (let c = 0; c < COLS; c++) s += text(GX + c * (GW + GGAP) + GW / 2, GRID_Y - 10, c, 'ts');
    for (let r = 0; r < ROWS; r++) {
      const y = GRID_Y + r * (GH + GGAP);
      s += text(GX - 12, y + GH / 2, r, 'ts', 'end');
      for (let c = 0; c < COLS; c++) {
        const k = r * COLS + c;
        s += cell(GX + c * (GW + GGAP), y, GW, GH, view.states[k] ?? 'new', FLAT[k]);
      }
    }
    if (view.mid !== null) {
      const r = Math.floor(view.mid / COLS);
      const c = view.mid % COLS;
      s += text(8, GRID_Y + ROWS * (GH + GGAP) + 10, lang === 'ru' ? `mid = ${view.mid} → строка ${r}, столбец ${c}` : `mid = ${view.mid} → row ${r}, column ${c}`, 'ts', 'start');
    }
    return svg(GRID_Y + ROWS * (GH + GGAP) + 22, s, `${ROWS} × ${COLS}, ${TARGET}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const want = FLAT.includes(TARGET);
    const got = last?.line === 8 ? true : last?.line === 13 ? false : undefined;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${String(got)}, a scan of every cell says ${want}` };
  },
};

export default walkthrough;
