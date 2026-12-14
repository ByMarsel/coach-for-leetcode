// 73. Set Matrix Zeroes, on our own 4 × 4 matrix: row 0 and column 0 hold the marks of which rows and columns to clear,
// so no extra memory is needed, and two flags remember whether they had a zero of their own. In our matrix row 0 gets a
// mark but had no zero itself: the flag is what keeps its other numbers.
import { T, W, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const START = [
  [5, 2, 7, 1],
  [3, 0, 4, 6],
  [0, 8, 9, 2],
  [7, 1, 3, 5],
];
const ROWS = START.length;
const COLS = START[0]?.length ?? 0;
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
const matrix = (m: readonly number[][]): string => m.map((r) => list(r)).join(', ');

// Brute force: a cell becomes 0 if its row or its column had a zero at the start.
const WANT = START.map((row, r) => row.map((v, c) => (row.includes(0) || START.some((x) => x[c] === 0) ? 0 : v)));

type Cell = [number, number];
// The part of the matrix a step looks at, drawn as a frame: row 0, column 0, or the two marks of a cell.
type Zone = 'row0' | 'col0' | 'marks' | null;
type View = {
  m: number[][];
  cur: Cell | null;
  zone: Zone;
  // Marks written by the first pass, and cells the second pass or the flags set to 0.
  marks: string[];
  zeroed: string[];
  finished: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const m = START.map((r) => [...r]);
  let rowZero: boolean | null = null;
  let colZero: boolean | null = null;
  let r: number | null = null;
  let c: number | null = null;
  let zone: Zone = null;
  const marks: string[] = [];
  const zeroed: string[] = [];
  let finished = false;
  const get = (a: number, b: number): number => m[a]?.[b] ?? 0;
  const set0 = (a: number, b: number): void => {
    const row = m[a];
    if (row) row[b] = 0;
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['rowZero', show(rowZero)],
        ['colZero', show(colZero)],
        ['r', show(r)],
        ['c', show(c)],
      ],
      cap: T(en, ru),
      view: {
        m: m.map((x) => [...x]),
        cur: r !== null && c !== null ? [r, c] : null,
        zone,
        marks: [...marks],
        zeroed: [...zeroed],
        finished,
      },
    });
  };

  const row0 = m[0] ?? [];
  rowZero = row0.includes(0);
  zone = 'row0';
  push(
    1,
    `Row 0 is ${list(row0)}: ${rowZero ? 'it has a zero' : 'no zero'}, rowZero = ${rowZero}. Row 0 and column 0 are about to hold the marks, so first remember whether they need clearing themselves`,
    `Строка 0 — ${list(row0)}: ${rowZero ? 'ноль есть' : 'нуля нет'}, rowZero = ${rowZero}. В строку 0 и столбец 0 сейчас пойдут пометки, поэтому сначала запоминаем, надо ли обнулять их самих`,
  );
  const col0 = m.map((x) => x[0] ?? 0);
  colZero = col0.includes(0);
  const zr = col0.indexOf(0);
  zone = 'col0';
  push(
    2,
    colZero ? `Column 0 is ${list(col0)}: m[${zr}][0] is 0, colZero = true` : `Column 0 is ${list(col0)}: no zero, colZero = false`,
    colZero ? `Столбец 0 — ${list(col0)}: m[${zr}][0] равно 0, colZero = true` : `Столбец 0 — ${list(col0)}: нуля нет, colZero = false`,
  );
  zone = null;
  push(
    3,
    'First pass, over the cells off row 0 and column 0: a zero marks its row in column 0 and its column in row 0',
    'Первый проход, по клеткам вне строки 0 и столбца 0: ноль помечает свою строку в столбце 0 и свой столбец в строке 0',
  );
  for (r = 1; r < ROWS; r++)
    for (c = 1; c < COLS; c++) {
      const v = get(r, c);
      if (v !== 0) {
        push(4, `m[${r}][${c}] = ${v}: not a zero`, `m[${r}][${c}] = ${v}: не ноль`);
        continue;
      }
      push(4, `m[${r}][${c}] = 0: a zero`, `m[${r}][${c}] = 0: ноль`);
      set0(r, 0);
      set0(0, c);
      marks.push(`${r},0`, `0,${c}`);
      zone = 'marks';
      push(
        5,
        `Mark row ${r} in m[${r}][0] and column ${c} in m[0][${c}]: both become 0. Their old numbers are lost, but those cells get cleared anyway`,
        `Помечаем строку ${r} в m[${r}][0] и столбец ${c} в m[0][${c}]: обе клетки становятся 0. Их прежние числа пропали, но эти клетки всё равно обнулятся`,
      );
      zone = null;
    }
  r = null;
  c = null;
  push(
    6,
    'Second pass over the same cells: a cell becomes 0 if the mark of its row or of its column is 0',
    'Второй проход по тем же клеткам: клетка становится 0, если пометка её строки или её столбца равна 0',
  );
  for (r = 1; r < ROWS; r++)
    for (c = 1; c < COLS; c++) {
      const byRow = get(r, 0);
      const byCol = get(0, c);
      zone = 'marks';
      if (byRow !== 0 && byCol !== 0) {
        push(
          7,
          `m[${r}][0] = ${byRow} and m[0][${c}] = ${byCol}: neither is 0, ${get(r, c)} stays`,
          `m[${r}][0] = ${byRow} и m[0][${c}] = ${byCol}: ни одна не 0, ${get(r, c)} остаётся`,
        );
        continue;
      }
      const why =
        byRow === 0
          ? marks.includes(`${r},0`)
            ? T(`m[${r}][0] = 0: row ${r} is marked`, `m[${r}][0] = 0: строка ${r} помечена`)
            : T(
                `m[${r}][0] = 0: a zero from the start, and it marks row ${r} as well`,
                `m[${r}][0] = 0: это ноль с самого начала, и он тоже помечает строку ${r}`,
              )
          : T(`m[0][${c}] = 0: column ${c} is marked`, `m[0][${c}] = 0: столбец ${c} помечен`);
      push(7, why.en, why.ru);
      set0(r, c);
      zeroed.push(`${r},${c}`);
      zone = null;
      push(8, `m[${r}][${c}] = 0`, `m[${r}][${c}] = 0`);
    }
  r = null;
  c = null;
  zone = 'row0';
  const now0 = list(m[0] ?? []);
  if (rowZero) {
    for (let k = 0; k < COLS; k++) {
      set0(0, k);
      zeroed.push(`0,${k}`);
    }
    push(9, 'rowZero is true: row 0 had a zero of its own', 'rowZero = true: в строке 0 был свой ноль');
    push(10, 'Row 0 becomes all zeros', 'Вся строка 0 становится нулями');
  } else {
    // m[0][0] belongs to column 0 as well, and colZero decides it next; the rest of row 0 is decided here.
    const kept = (m[0] ?? []).slice(1).filter((v) => v !== 0);
    push(
      9,
      `rowZero is false: row 0 is now ${now0}, but its 0 is only the mark of a column, not a zero of its own. So ${kept.join(' and ')} stay; checking row 0 for a zero now would clear them by mistake`,
      `rowZero = false: строка 0 сейчас ${now0}, но её 0 — только пометка столбца, а не свой ноль. Поэтому ${kept.join(' и ')} остаются; если искать ноль в строке 0 сейчас, они обнулились бы по ошибке`,
    );
  }
  zone = 'col0';
  if (colZero) {
    push(11, `colZero is true: column 0 had a zero of its own, m[${zr}][0]`, `colZero = true: в столбце 0 был свой ноль, m[${zr}][0]`);
    for (let k = 0; k < ROWS; k++) {
      set0(k, 0);
      zeroed.push(`${k},0`);
    }
    push(12, 'Column 0 becomes all zeros', 'Весь столбец 0 становится нулями');
  } else push(11, 'colZero is false: column 0 keeps its numbers', 'colZero = false: столбец 0 остаётся как есть');
  zone = null;
  finished = true;
  push(13, `Return ${matrix(m)}`, `Возвращаем ${matrix(m)}`);
  return f;
}

// The drawing: the matrix with its row and column numbers, and a frame around the part the step looks at.
const CW = 44;
const CH = 32;
const GAP = 8;
const X0 = (W - (COLS * CW + (COLS - 1) * GAP)) / 2;
const Y0 = 24;
const X = (c: number): number => X0 + c * (CW + GAP);
const Y = (r: number): number => Y0 + r * (CH + GAP);

const frame = (x1: number, y1: number, x2: number, y2: number): string =>
  `<rect class="ed-cur" fill="none" x="${x1 - 3}" y="${y1 - 3}" width="${x2 - x1 + 6}" height="${y2 - y1 + 6}" rx="7"/>`;

function render(view: View): string {
  const key = (r: number, c: number): string => `${r},${c}`;
  const state = (r: number, c: number): CellState => {
    if (view.cur && view.cur[0] === r && view.cur[1] === c) return 'cur';
    if (view.zeroed.includes(key(r, c))) return 'fr';
    if (view.marks.includes(key(r, c))) return view.finished ? 'fr' : 'alt';
    return view.finished ? 'done' : 'new';
  };
  let s = '';
  for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, Y0 - 12, c, 'ts');
  for (let r = 0; r < ROWS; r++) s += text(X0 - 12, Y(r) + CH / 2, r, 'ts');
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) s += cell(X(c), Y(r), CW, CH, state(r, c), view.m[r]?.[c]);
  if (view.zone === 'row0') s += frame(X(0), Y(0), X(COLS - 1) + CW, Y(0) + CH);
  if (view.zone === 'col0') s += frame(X(0), Y(0), X(0) + CW, Y(ROWS - 1) + CH);
  if (view.zone === 'marks' && view.cur) {
    const [r, c] = view.cur;
    s += frame(X(0), Y(r), X(0) + CW, Y(r) + CH);
    s += frame(X(c), Y(0), X(c) + CW, Y(0) + CH);
  }
  return svg(Y(ROWS - 1) + CH + 10, s, matrix(START));
}

const walkthrough: Walkthrough<View> = {
  slug: 'set-matrix-zeroes',
  pattern: 'matrix',
  titleRu: 'Обнуление матрицы',
  hook: T('Row 0 and column 0 hold the marks, two flags keep their own zeros: O(rows × columns), O(1) memory.', 'Пометки храним в строке 0 и столбце 0, а два флага помнят их нули: O(строки × столбцы).'),
  label: T('Marks on the edges', 'Пометки по краям'),
  retold: T(
    `You get a matrix of numbers. Wherever there is a 0, make its whole row and its whole column 0. Change the matrix in place, and the rows and columns to clear are the ones that had a zero at the start, not ones that got zeros along the way. Our example: ${matrix(START)} → ${matrix(WANT)}.`,
    `Дана матрица чисел. Везде, где стоит 0, нужно обнулить всю его строку и весь его столбец. Менять матрицу на месте, а обнулять строки и столбцы, в которых ноль был с самого начала, а не те, где нули появились по ходу. Наш пример: ${matrix(START)} → ${matrix(WANT)}.`,
  ),
  example: T(
    `${matrix(START)}. Row 0 gets the mark of column 1 but had no zero of its own, so its 7 and 1 must stay.`,
    `${matrix(START)}. В строку 0 попадает пометка столбца 1, но своего нуля в ней не было, поэтому 7 и 1 должны остаться.`,
  ),
  why: {
    en: [
      'Clearing at once would spread: a fresh 0 would look like a zero from the start and clear more rows and columns. So the first pass only marks, and the second one clears.',
      'The marks need a place for every row and every column: column 0 has a cell in each row and row 0 a cell in each column, so the matrix keeps its own marks without extra memory.',
      'A mark written into row 0 looks the same as a zero row 0 had itself, and m[0][0] would serve both row 0 and column 0. The two flags, taken before any mark is written, tell them apart, and row 0 and column 0 are cleared last, after their marks are read.',
    ],
    ru: [
      'Если обнулять сразу, нули расползутся: свежий 0 выглядит как исходный и обнулит лишние строки и столбцы. Поэтому первый проход только помечает, а второй обнуляет.',
      'Пометкам нужно место для каждой строки и каждого столбца: в столбце 0 есть клетка в каждой строке, а в строке 0 — в каждом столбце, так что матрица хранит свои пометки без доп. памяти.',
      'Пометка в строке 0 выглядит так же, как её собственный ноль, а m[0][0] пришлось бы служить и строке 0, и столбцу 0. Два флага, снятые до первой пометки, их различают, а строку 0 и столбец 0 обнуляем в конце, когда их пометки уже прочитаны.',
    ],
  },
  complexity: T(
    'Time O(rows × columns): two passes over the cells, plus row 0 and column 0 twice. Memory O(1): the marks live in the matrix itself, beside two flags.',
    'Время O(строки × столбцы): два прохода по клеткам, плюс дважды строка 0 и столбец 0. Память O(1): пометки живут в самой матрице, и ещё два флага.',
  ),
  code: [
    'function setZeroes(m):',
    '    rowZero = row 0 has a 0',
    '    colZero = column 0 has a 0',
    '    for each (r, c) with r >= 1 and c >= 1:',
    '        if m[r][c] == 0:',
    '            m[r][0] = 0; m[0][c] = 0  // the marks',
    '    for each (r, c) with r >= 1 and c >= 1:',
    '        if m[r][0] == 0 or m[0][c] == 0:',
    '            m[r][c] = 0',
    '    if rowZero:',
    '        set row 0 to 0',
    '    if colZero:',
    '        set column 0 to 0',
    '    return m',
  ],
  legend: [
    ['new', T('not changed', 'не менялось')],
    ['cur', T('the cell checked now', 'клетку проверяем сейчас')],
    ['alt', T('a mark: 0 in row 0 or column 0', 'пометка: 0 в строке 0 или столбце 0')],
    ['fr', T('set to 0', 'обнулили')],
    ['done', T('kept its number', 'число осталось')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.m;
    return last?.line === 13 && JSON.stringify(got) === JSON.stringify(WANT)
      ? { ok: true }
      : { ok: false, msg: `got ${JSON.stringify(got)}, brute force ${JSON.stringify(WANT)}` };
  },
};

export default walkthrough;
