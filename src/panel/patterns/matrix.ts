import { T, svg, text, cell, pointer, array, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import rotate from './matrix-rotate.ts';

const GRID = [
  [2, 7, 4, 9],
  [6, 0, 5, 3],
  [8, 11, 1, 10],
];
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const CW = 40;
const CH = 28;
const GX_GAP = 16;
const GY_GAP = 12;
const GX = 44;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GX_GAP);
const Y = (r: number): number => GY + r * (CH + GY_GAP);
const GRID_RIGHT = X(COLS - 1) + CW;
const GRID_BOTTOM = Y(ROWS - 1) + CH;
const val = (r: number, c: number): number => GRID[r]?.[c] ?? 0;

type View = {
  read: [number, number][];
  just: boolean;
  top: number | null;
  bottom: number | null;
  left: number | null;
  right: number | null;
  finished: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let result: number[] | null = null;
  let top: number | null = null;
  let bottom: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  const read: [number, number][] = [];
  let finished = false;
  const vars = (): [string, string][] => [
    ['result', show(result)],
    ['top', show(top)],
    ['bottom', show(bottom)],
    ['left', show(left)],
    ['right', show(right)],
  ];
  const push = (line: number, en: string, ru: string, just = false): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { read: read.map(([r, c]) => [r, c]), just, top, bottom, left, right, finished } });
  };
  const add = (line: number, r: number, c: number, en: string, ru: string): void => {
    read.push([r, c]);
    result?.push(val(r, c));
    push(line, `${en}: add m[${r}][${c}] = ${val(r, c)}`, `${ru}: добавляем m[${r}][${c}] = ${val(r, c)}`, true);
  };

  result = [];
  push(1, 'Start with an empty result', 'Начинаем с пустого результата');
  top = 0;
  bottom = ROWS - 1;
  left = 0;
  right = COLS - 1;
  push(
    2,
    `The boundaries start at the edges: rows ${top} to ${bottom}, columns ${left} to ${right}`,
    `Границы стоят по краям: строки с ${top} по ${bottom}, столбцы с ${left} по ${right}`,
  );
  while (top <= bottom && left <= right) {
    push(
      3,
      `top ${top} ≤ bottom ${bottom} and left ${left} ≤ right ${right}: unread cells remain`,
      `top ${top} ≤ bottom ${bottom} и left ${left} ≤ right ${right}: непрочитанные клетки остались`,
    );
    for (let c = left; c <= right; c++) add(4, top, c, `Top row ${top}`, `Верхняя строка ${top}`);
    top++;
    push(5, `Row ${top - 1} is read: top moves down to ${top}`, `Строка ${top - 1} прочитана: top сдвигается вниз, на ${top}`);
    if (top > bottom)
      push(
        6,
        `top ${top} is below bottom ${bottom}: the right column has nothing left`,
        `top ${top} ниже bottom ${bottom}: в правом столбце ничего не осталось`,
      );
    for (let r = top; r <= bottom; r++) add(6, r, right, `Right column ${right}`, `Правый столбец ${right}`);
    right--;
    push(7, `Column ${right + 1} is read: right moves left to ${right}`, `Столбец ${right + 1} прочитан: right сдвигается влево, на ${right}`);
    if (!(top <= bottom && left <= right)) {
      push(
        8,
        top > bottom
          ? `top ${top} > bottom ${bottom}: no rows left, so no bottom row and no left column`
          : `left ${left} > right ${right}: no columns left, so no bottom row and no left column`,
        top > bottom
          ? `top ${top} > bottom ${bottom}: строк не осталось, нижней строки и левого столбца нет`
          : `left ${left} > right ${right}: столбцов не осталось, нижней строки и левого столбца нет`,
      );
      continue;
    }
    push(8, 'Rows and columns are still left: go back along the bottom and up the left', 'Строки и столбцы ещё остались: идём назад по низу и вверх по левому краю');
    for (let c = right; c >= left; c--) add(9, bottom, c, `Bottom row ${bottom}, right to left`, `Нижняя строка ${bottom}, справа налево`);
    bottom--;
    push(10, `Row ${bottom + 1} is read: bottom moves up to ${bottom}`, `Строка ${bottom + 1} прочитана: bottom сдвигается вверх, на ${bottom}`);
    for (let r = bottom; r >= top; r--) add(11, r, left, `Left column ${left}, bottom to top`, `Левый столбец ${left}, снизу вверх`);
    left++;
    push(12, `Column ${left - 1} is read: left moves right to ${left}`, `Столбец ${left - 1} прочитан: left сдвигается вправо, на ${left}`);
  }
  push(
    3,
    top > bottom ? `top ${top} > bottom ${bottom}: the boundaries crossed, every cell is read` : `left ${left} > right ${right}: the boundaries crossed, every cell is read`,
    top > bottom ? `top ${top} > bottom ${bottom}: границы сошлись, все клетки прочитаны` : `left ${left} > right ${right}: границы сошлись, все клетки прочитаны`,
  );
  finished = true;
  push(13, `Return all ${result.length} values in spiral order`, `Возвращаем все ${result.length} значений в порядке спирали`);
  return f;
}

// A triangle pointing left at a row, with the boundary names beside it.
const rowPointer = (y: number, label: string): string =>
  `<path class="ptr" d="M${GRID_RIGHT + 8} ${y} l9 -6 v12z"/>${text(GRID_RIGHT + 21, y, label, 'th sm', 'start')}`;

const pattern: Pattern<View> = {
  id: 'matrix',
  group: 'arrays',
  order: 10,
  name: T('Matrix traversal', 'Обход матрицы'),
  short: T('Walking and rotating a grid', 'Обход и поворот таблицы'),
  label: T('Spiral', 'Спираль'),
  variants: [rotate],
  example: T(
    `write out the ${ROWS} × ${COLS} matrix [${GRID.map((r) => show(r)).join(', ')}] in a spiral: clockwise from the top-left corner towards the centre. Answer: 2, 7, 4, 9, 3, 10, 1, 11, 8, 6, 0, 5.`,
    `выписать числа матрицы ${ROWS} × ${COLS} [${GRID.map((r) => show(r)).join(', ')}] по спирали: по часовой стрелке от левого верхнего угла к центру. Ответ: 2, 7, 4, 9, 3, 10, 1, 11, 8, 6, 0, 5.`,
  ),
  recognise: T(
    'a 2D grid walked in an unusual order (spiral, diagonals, layers), turned or flipped, or changed in place with O(1) extra memory: rotate, set zeroes, Game of Life, a Sudoku check.',
    'двумерная сетка, которую обходят в необычном порядке (спираль, диагонали, слои), поворачивают или отражают, или меняют на месте с O(1) доп. памяти: поворот, обнуление строк, «Жизнь», проверка судоку.',
  ),
  idea: T(
    'Treat the grid as row and column coordinates and find the formula for where a cell goes. Then walking or rotating it is one pass over the cells by that formula, with no extra copies of the grid.',
    'Считаем таблицу набором координат «строка, столбец» и находим формулу, куда переходит клетка. Тогда обход или поворот — это проход по клеткам по формуле, без лишних копий таблицы.',
  ),
  how: {
    en: [
      'Write down what changes with each step: which index moves and which stays fixed.',
      'Keep the part still to do as simple bounds: four boundaries for a spiral, a layer number for rings.',
      'After each side or pass, shrink the bounds, and check they have not crossed before the next one.',
      'Test a 1 × n and an n × 1 matrix: off-by-one errors show up there first.',
    ],
    ru: [
      'Запиши, что меняется на каждом шаге: какой индекс движется, а какой стоит на месте.',
      'Описывай оставшуюся часть простыми границами: четыре границы для спирали, номер слоя для колец.',
      'После каждой стороны или прохода сужай границы и проверяй, что они не пересеклись, прежде чем идти дальше.',
      'Проверь матрицу 1 × n и n × 1: ошибки на единицу вылезают именно там.',
    ],
  },
  code: [
    'function spiral(m):',
    '    result = []',
    '    top, bottom, left, right = edges of m',
    '    while top <= bottom and left <= right:',
    '        add top row, left to right',
    '        top = top + 1',
    '        add right column, top to bottom',
    '        right = right - 1',
    '        if top <= bottom and left <= right:',
    '            add bottom row, right to left',
    '            bottom = bottom - 1',
    '            add left column, bottom to top',
    '            left = left + 1',
    '    return result',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитано')],
    ['cur', T('just added', 'только что добавили')],
    ['fr', T('in the result', 'в результате')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    const order = new Map(view.read.map(([r, c], k) => [`${r},${c}`, k]));
    const last = view.read.length - 1;
    const stateOf = (k: number | undefined): CellState =>
      k === undefined ? 'new' : view.finished ? 'done' : view.just && k === last ? 'cur' : 'fr';
    let s = '';
    for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
    for (let r = 0; r < ROWS; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) s += cell(X(c), Y(r), CW, CH, stateOf(order.get(`${r},${c}`)), val(r, c));
    if (!view.finished) {
      const rows = new Map<number, string[]>();
      for (const [r, name] of [[view.top, 'top'], [view.bottom, 'bottom']] as const)
        if (r !== null && r >= 0 && r < ROWS) rows.set(r, [...(rows.get(r) ?? []), name]);
      for (const [r, names] of rows) s += rowPointer(Y(r) + CH / 2, names.join(', '));
      const cols = new Map<number, string[]>();
      for (const [c, name] of [[view.left, 'left'], [view.right, 'right']] as const)
        if (c !== null && c >= 0 && c < COLS) cols.set(c, [...(cols.get(c) ?? []), name]);
      for (const [c, names] of cols) s += pointer(X(c) + CW / 2, GRID_BOTTOM + 4, names.join(', '));
    }
    const ry = GRID_BOTTOM + 48;
    s += text(8, ry, lang === 'ru' ? 'результат' : 'result', 'th', 'start');
    const res = array({
      values: Array.from({ length: ROWS * COLS }, (_, k) => {
        const at = view.read[k];
        return at ? val(...at) : null;
      }),
      states: Array.from({ length: ROWS * COLS }, (_, k) => (k < view.read.length ? stateOf(k) : 'new')),
      y: ry + 12,
      w: 24,
      gap: 4,
      h: 26,
      index: false,
    });
    return svg(ry + 44, s + res.svg);
  },
  uses: [
    {
      name: T('Images in memory', 'Картинки в памяти'),
      text: T(
        'An uncompressed image is usually stored as one long line of pixels, row after row. The pixel in row y and column x sits at y × width + x.',
        'Несжатую картинку обычно хранят одной длинной строкой пикселей, ряд за рядом. Пиксель в ряду y и столбце x лежит на месте y × ширина + x.',
      ),
    },
    {
      name: T('NumPy', 'NumPy'),
      text: T(
        'NumPy keeps a table as one line of numbers plus two steps: how far to jump to the next row and to the next column. Transposing just swaps the steps; no data is copied.',
        'NumPy хранит таблицу как один ряд чисел плюс два шага: на сколько прыгать к следующей строке и к следующему столбцу. Транспонирование просто меняет шаги местами, данные не копируются.',
      ),
    },
    {
      name: T('Rotating photos', 'Поворот фотографий'),
      text: T(
        'jpegtran turns a JPEG by 90° without losing quality: it transposes and flips the blocks the picture is made of instead of compressing it again.',
        'jpegtran поворачивает JPEG на 90° без потери качества: транспонирует и отражает блоки, из которых состоит картинка, а не сжимает её заново.',
      ),
    },
  ],
  thumb() {
    const st = (r: number, c: number): CellState => (r === 0 || (c === 3 && r === 1) ? 'fr' : r === 2 && c === 3 ? 'cur' : 'new');
    let s = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s += cell(1 + c * 12, 2 + r * 10, 10, 8, st(r, c));
    return `<svg viewBox="0 0 48 32">${s}</svg>`;
  },
  check(fs) {
    // Walk with a direction that turns right at the edge or at a visited cell.
    const seen = new Set<string>();
    const want: number[] = [];
    let [r, c, dr, dc] = [0, 0, 0, 1];
    for (let k = 0; k < ROWS * COLS; k++) {
      want.push(val(r, c));
      seen.add(`${r},${c}`);
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || seen.has(`${nr},${nc}`)) [dr, dc] = [dc, -dr];
      r += dr;
      c += dc;
    }
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'result')?.[1];
    return last?.line === 13 && got === show(want) ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${show(want)}` };
  },
};

export default pattern;
