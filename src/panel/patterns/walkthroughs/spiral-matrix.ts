// 54. Spiral Matrix, on our own 3 × 5 matrix: four boundaries close in after each side. Our matrix is wider than it is
// tall, so the last ring is a single row, and the check in the middle of the loop keeps it from being read twice.
import { T, array, cell, pointer, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

// Numbered along the spiral, so the answer counts up from 1 to 15.
const M = [
  [1, 2, 3, 4, 5],
  [12, 13, 14, 15, 6],
  [11, 10, 9, 8, 7],
];
const ROWS = M.length;
const COLS = M[0]?.length ?? 0;
const val = (r: number, c: number): number => M[r]?.[c] ?? 0;
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
const matrix = M.map((r) => list(r)).join(', ');

type View = {
  read: [number, number][];
  just: boolean;
  top: number;
  bottom: number;
  left: number;
  right: number;
  // Cells the bottom row would add a second time if the loop went on past the check.
  twice: [number, number][];
  finished: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let out: number[] | null = null;
  let top: number | null = null;
  let bottom: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  const read: [number, number][] = [];
  let twice: [number, number][] = [];
  let finished = false;
  const vars = (): [string, string][] => [
    ['out', show(out)],
    ['top', show(top)],
    ['bottom', show(bottom)],
    ['left', show(left)],
    ['right', show(right)],
  ];
  const push = (line: number, en: string, ru: string, just = false): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        read: read.map(([r, c]) => [r, c]),
        just,
        top: top ?? -1,
        bottom: bottom ?? -1,
        left: left ?? -1,
        right: right ?? -1,
        twice: twice.map(([r, c]) => [r, c]),
        finished,
      },
    });
  };
  const add = (line: number, r: number, c: number, en: string, ru: string): void => {
    read.push([r, c]);
    out?.push(val(r, c));
    push(line, `${en}: m[${r}][${c}] = ${val(r, c)} goes to out`, `${ru}: m[${r}][${c}] = ${val(r, c)} идёт в out`, true);
  };
  const empty = (line: number, from: number, to: number, what: string, whatRu: string): void =>
    push(line, `${what} from ${from} to ${to}: the range is empty, nothing to add`, `${whatRu} с ${from} по ${to}: диапазон пуст, добавлять нечего`);

  out = [];
  push(1, 'Start with an empty out', 'Начинаем с пустого out');
  top = 0;
  bottom = ROWS - 1;
  push(2, `The rows still to read: ${top} to ${bottom}`, `Строки, которые ещё читать: с ${top} по ${bottom}`);
  left = 0;
  right = COLS - 1;
  push(3, `The columns still to read: ${left} to ${right}`, `Столбцы, которые ещё читать: с ${left} по ${right}`);
  for (;;) {
    push(
      4,
      `top ${top} ≤ bottom ${bottom} and left ${left} ≤ right ${right}: a ring of unread cells is left`,
      `top ${top} ≤ bottom ${bottom} и left ${left} ≤ right ${right}: осталось кольцо непрочитанных клеток`,
    );
    for (let c = left; c <= right; c++) add(5, top, c, `Top row ${top}, left to right`, `Верхняя строка ${top}, слева направо`);
    top++;
    push(6, `Row ${top - 1} is read: top moves down to ${top}`, `Строка ${top - 1} прочитана: top сдвигается вниз, на ${top}`);
    if (top > bottom) empty(7, top, bottom, 'r', 'r');
    for (let r = top; r <= bottom; r++) add(7, r, right, `Right column ${right}, top to bottom`, `Правый столбец ${right}, сверху вниз`);
    right--;
    push(8, `Column ${right + 1} is read: right moves left to ${right}`, `Столбец ${right + 1} прочитан: right сдвигается влево, на ${right}`);
    if (top > bottom || left > right) {
      // Without the check the bottom row would be row `bottom` again, read from `right` back to `left`.
      for (let c = right; c >= left; c--) twice.push([bottom, c]);
      const again = twice.map(([r, c]) => val(r, c));
      push(
        9,
        top > bottom
          ? `top ${top} > bottom ${bottom}: the last ring was one row, and it is read. Without this check the bottom row would be row ${bottom} again and add ${again.join(' and ')} a second time`
          : `left ${left} > right ${right}: the last ring was one column, and it is read: stop`,
        top > bottom
          ? `top ${top} > bottom ${bottom}: последнее кольцо было одной строкой, и она прочитана. Без этой проверки нижней строкой снова стала бы строка ${bottom}, и ${again.join(' и ')} попали бы в out второй раз`
          : `left ${left} > right ${right}: последнее кольцо было одним столбцом, и он прочитан: стоп`,
      );
      twice = [];
      break;
    }
    push(
      9,
      `top ${top} ≤ bottom ${bottom} and left ${left} ≤ right ${right}: the ring has a bottom row and a left column, go on`,
      `top ${top} ≤ bottom ${bottom} и left ${left} ≤ right ${right}: у кольца есть нижняя строка и левый столбец, идём дальше`,
    );
    for (let c = right; c >= left; c--) add(10, bottom, c, `Bottom row ${bottom}, right to left`, `Нижняя строка ${bottom}, справа налево`);
    bottom--;
    push(11, `Row ${bottom + 1} is read: bottom moves up to ${bottom}`, `Строка ${bottom + 1} прочитана: bottom сдвигается вверх, на ${bottom}`);
    for (let r = bottom; r >= top; r--) add(12, r, left, `Left column ${left}, bottom to top`, `Левый столбец ${left}, снизу вверх`);
    left++;
    push(13, `Column ${left - 1} is read: left moves right to ${left}`, `Столбец ${left - 1} прочитан: left сдвигается вправо, на ${left}`);
    if (!(top <= bottom && left <= right)) {
      push(4, 'The boundaries crossed: every cell is read', 'Границы пересеклись: все клетки прочитаны');
      break;
    }
  }
  finished = true;
  push(14, `Return all ${out.length} values: ${list(out)}`, `Возвращаем все ${out.length} значений: ${list(out)}`);
  return f;
}

// The drawing: the matrix with its row and column numbers, the boundaries beside it, out below.
const CW = 36;
const CH = 28;
const GX_GAP = 8;
const GY_GAP = 10;
const GX = 36;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GX_GAP);
const Y = (r: number): number => GY + r * (CH + GY_GAP);
const GRID_RIGHT = X(COLS - 1) + CW;
const GRID_BOTTOM = Y(ROWS - 1) + CH;

// A triangle pointing left at a row, with the boundary names beside it.
const rowPointer = (y: number, label: string): string =>
  `<path class="ptr" d="M${GRID_RIGHT + 8} ${y} l9 -6 v12z"/>${text(GRID_RIGHT + 21, y, label, 'th sm', 'start')}`;

function render(view: View): string {
  const order = new Map(view.read.map(([r, c], k) => [`${r},${c}`, k]));
  const twice = new Set(view.twice.map(([r, c]) => `${r},${c}`));
  const last = view.read.length - 1;
  const stateOf = (k: number | undefined): CellState =>
    k === undefined ? 'new' : view.finished ? 'done' : view.just && k === last ? 'cur' : 'fr';
  let s = '';
  for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
  for (let r = 0; r < ROWS; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) s += cell(X(c), Y(r), CW, CH, twice.has(`${r},${c}`) ? 'alt' : stateOf(order.get(`${r},${c}`)), val(r, c));
  if (!view.finished) {
    const rows = new Map<number, string[]>();
    for (const [r, name] of [[view.top, 'top'], [view.bottom, 'bottom']] as const)
      if (r >= 0 && r < ROWS) rows.set(r, [...(rows.get(r) ?? []), name]);
    for (const [r, names] of rows) s += rowPointer(Y(r) + CH / 2, names.join(', '));
    const cols = new Map<number, string[]>();
    for (const [c, name] of [[view.left, 'left'], [view.right, 'right']] as const)
      if (c >= 0 && c < COLS) cols.set(c, [...(cols.get(c) ?? []), name]);
    for (const [c, names] of cols) s += pointer(X(c) + CW / 2, GRID_BOTTOM + 4, names.join(', '));
  }
  const ry = GRID_BOTTOM + 48;
  s += text(8, ry, 'out', 'th', 'start');
  const res = array({
    values: Array.from({ length: ROWS * COLS }, (_, k) => {
      const at = view.read[k];
      return at ? val(...at) : null;
    }),
    states: Array.from({ length: ROWS * COLS }, (_, k) => (k < view.read.length ? stateOf(k) : 'new')),
    y: ry + 12,
    w: 20,
    gap: 3,
    h: 24,
    index: false,
  });
  return svg(ry + 44, s + res.svg, matrix);
}

// Brute force: walk with a direction that turns right at the edge or at a cell already read.
const spiral = (): number[] => {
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
  return want;
};

const walkthrough: Walkthrough<View> = {
  slug: 'spiral-matrix',
  pattern: 'matrix',
  titleRu: 'Обход матрицы по спирали',
  hook: T('Read the edges of a frame of four boundaries and move each one inwards after its side: O(rows × columns).', 'Читаем края рамки из четырёх границ и сдвигаем каждую внутрь после её стороны — O(строк × столбцов).'),
  retold: T(
    `You get a matrix of rows × columns numbers. Return all of them in spiral order: along the top row to the right, down the right column, back along the bottom row, up the left column, and then the same again on the ring inside, until every number is taken once. Our example: ${ROWS} × ${COLS}, ${matrix}. It is numbered along the spiral, so the answer counts up: ${list(spiral())}.`,
    `Дана матрица чисел, строки × столбцы. Нужно выписать все числа по спирали: по верхней строке вправо, вниз по правому столбцу, назад по нижней строке, вверх по левому столбцу, и дальше так же по кольцу внутри, пока каждое число не будет взято ровно один раз. Наш пример: ${ROWS} × ${COLS}, ${matrix}. Числа идут вдоль спирали, поэтому ответ считает подряд: ${list(spiral())}.`,
  ),
  example: T(
    `${ROWS} × ${COLS}, wider than tall: after the outer ring only one row is left, and the check in the middle of the loop stops it from being read a second time.`,
    `${ROWS} × ${COLS}, ширина больше высоты: после внешнего кольца остаётся одна строка, и проверка в середине цикла не даёт прочитать её второй раз.`,
  ),
  why: {
    en: [
      'The four boundaries always frame exactly the cells not read yet. Each side reads one edge of that frame and moves its boundary in by one, so no cell is read twice and none is skipped.',
      'After the top row and the right column the frame may already be empty: one row or one column was all that was left. The check before the bottom row catches this; without it the bottom row would be the same row again, read backwards.',
      'The loop ends when the boundaries cross: top passes bottom or left passes right. Then there is nothing between them.',
    ],
    ru: [
      'Четыре границы всегда обрамляют ровно непрочитанные клетки. Каждая сторона читает один край этой рамки и сдвигает свою границу внутрь на единицу, поэтому ни одна клетка не читается дважды и ни одна не пропускается.',
      'После верхней строки и правого столбца рамка может уже опустеть: оставалась одна строка или один столбец. Это ловит проверка перед нижней строкой; без неё нижней строкой стала бы та же строка, прочитанная задом наперёд.',
      'Цикл кончается, когда границы пересекаются: top проходит bottom или left проходит right. Тогда между ними ничего нет.',
    ],
  },
  complexity: T(
    'Time O(rows × columns): every cell is read once. Memory O(1) besides the answer itself: four boundaries.',
    'Время O(строки × столбцы): каждая клетка читается один раз. Память O(1), не считая самого ответа: четыре границы.',
  ),
  code: [
    'function spiralOrder(m):',
    '    out = []',
    '    top, bottom = 0, rows - 1',
    '    left, right = 0, cols - 1',
    '    while top <= bottom and left <= right:',
    '        for c from left to right: add m[top][c]',
    '        top = top + 1',
    '        for r from top to bottom: add m[r][right]',
    '        right = right - 1',
    '        if top > bottom or left > right: break',
    '        for c from right down to left: add m[bottom][c]',
    '        bottom = bottom - 1',
    '        for r from bottom down to top: add m[r][left]',
    '        left = left + 1',
    '    return out',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитано')],
    ['cur', T('just added', 'только что добавили')],
    ['fr', T('in out', 'в out')],
    ['alt', T('would be added twice without the check', 'без проверки попало бы дважды')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'out')?.[1];
    const want = list(spiral());
    return last?.line === 14 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
