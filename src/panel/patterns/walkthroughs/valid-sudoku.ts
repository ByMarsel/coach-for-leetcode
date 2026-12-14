// 36. Valid Sudoku, on our own board: every row, column and 3 × 3 box keeps a set of the digits seen in it,
// and each digit is looked up in its three sets before it is added. The repeat in our board hides in a box.
import { T, W, esc, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

// Our board, row by row; '.' is an empty cell. 17 digits, the last one repeats a 7 in the bottom-right box only.
export const BOARD = ['5...3...7', '.6.1.....', '..9....8.', '4....2...', '....8....', '.3....6..', '...5..7..', '.2...9...', '.......7.'];
const AT = (r: number, c: number): string => BOARD[r]?.[c] ?? '.';
const FILLED: [number, number, string][] = [];
for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (AT(r, c) !== '.') FILLED.push([r, c, AT(r, c)]);

const boxOf = (r: number, c: number): number => Math.floor(r / 3) * 3 + Math.floor(c / 3);

// The parts of the board the current digit is checked against, drawn as frames.
type Zone = 'row' | 'col' | 'box';

type View = {
  // 81 cells, row by row.
  states: CellState[];
  r: number | null;
  c: number | null;
  zones: Zone[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const rows: Set<string>[] = [];
  const cols: Set<string>[] = [];
  const boxes: Set<string>[] = [];
  let r: number | null = null;
  let c: number | null = null;
  let d: string | null = null;
  let b: number | null = null;
  let made = false;
  // Cells already added to the sets, and the earlier copy of a repeated digit.
  const added = new Set<number>();
  let repeat: number | null = null;
  let zones: Zone[] = [];
  const set = (s: Set<string>[], i: number | null): string => (made && i !== null ? show(s[i]) : '–');
  const vars = (): [string, string][] => [
    ['r', show(r)],
    ['c', show(c)],
    ['d', show(d)],
    ['b', show(b)],
    ['rows[r]', set(rows, r)],
    ['cols[c]', set(cols, c)],
    ['boxes[b]', set(boxes, b)],
  ];
  const view = (): View => ({
    states: Array.from({ length: 81 }, (_, k): CellState => {
      if (k === repeat) return 'alt';
      if (r !== null && c !== null && k === r * 9 + c && !added.has(k)) return 'cur';
      return added.has(k) ? 'fr' : 'new';
    }),
    r,
    c,
    zones,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  for (let i = 0; i < 9; i++) {
    rows.push(new Set());
    cols.push(new Set());
    boxes.push(new Set());
  }
  made = true;
  push(
    1,
    'Nine empty sets for the rows, nine for the columns and nine for the boxes',
    'По девять пустых множеств: для строк, для столбцов и для квадратов',
  );
  for (const [k, [cr, cc, cd]] of FILLED.entries()) {
    r = cr;
    c = cc;
    d = cd;
    zones = [];
    if (k === 0)
      push(
        2,
        `Empty cells are skipped. The first digit: d = ${d}, row ${r}, column ${c}`,
        `Пустые клетки пропускаем. Первая цифра: d = ${d}, строка ${r}, столбец ${c}`,
      );
    else push(2, `Next digit: d = ${d}, row ${r}, column ${c}`, `Следующая цифра: d = ${d}, строка ${r}, столбец ${c}`);
    const r3 = Math.floor(r / 3);
    const c3 = Math.floor(c / 3);
    b = boxOf(r, c);
    zones = ['box'];
    if (k === 0)
      push(
        3,
        `Its box: r / 3 and c / 3 rounded down are ${r3} and ${c3}, so b = ${r3} × 3 + ${c3} = ${b}`,
        `Её квадрат: r / 3 и c / 3 с округлением вниз — ${r3} и ${c3}, значит b = ${r3} × 3 + ${c3} = ${b}`,
      );
    else push(3, `Its box: b = ${r3} × 3 + ${c3} = ${b}`, `Её квадрат: b = ${r3} × 3 + ${c3} = ${b}`);
    zones = ['row', 'col'];
    if (rows[r]?.has(d) || cols[c]?.has(d)) {
      const where = rows[r]?.has(d) ? `row ${r}` : `column ${c}`;
      const whereRu = rows[r]?.has(d) ? `строке ${r}` : `столбце ${c}`;
      push(4, `${d} is already in ${where}`, `${d} уже есть в ${whereRu}`);
      push(5, `Two ${d}s in one row or column: return false`, `Две цифры ${d} в одной строке или столбце: возвращаем false`);
      return f;
    }
    push(4, `No ${d} in row ${r} or column ${c} yet`, `Цифры ${d} ещё нет ни в строке ${r}, ни в столбце ${c}`);
    zones = ['box'];
    if (boxes[b]?.has(d)) {
      const first = FILLED.find(([fr, fc, fd]) => fd === d && boxOf(fr, fc) === b && added.has(fr * 9 + fc));
      if (!first) throw new Error(`no earlier ${d} in box ${b}`);
      repeat = first[0] * 9 + first[1];
      push(
        6,
        `${d} is already in box ${b}: row ${first[0]}, column ${first[1]}`,
        `${d} уже есть в квадрате ${b}: строка ${first[0]}, столбец ${first[1]}`,
      );
      push(
        7,
        `Two ${d}s in one box, though their rows and columns differ: return false`,
        `Две цифры ${d} в одном квадрате, хотя строки и столбцы у них разные: возвращаем false`,
      );
      return f;
    }
    push(6, `No ${d} in box ${b} either`, `В квадрате ${b} цифры ${d} тоже нет`);
    rows[r]?.add(d);
    cols[c]?.add(d);
    boxes[b]?.add(d);
    added.add(r * 9 + c);
    zones = [];
    push(8, `Remember ${d} for row ${r}, column ${c} and box ${b}`, `Запоминаем ${d} для строки ${r}, столбца ${c} и квадрата ${b}`);
  }
  r = null;
  c = null;
  zones = [];
  push(9, 'Every digit is checked and none repeats: return true', 'Все цифры проверены, повторов нет: возвращаем true');
  return f;
}

// The drawing: the board with its row and column numbers, a little more room between the 3 × 3 boxes and a line in it.
// The cells, then the frames of the zones being checked, then the digits, so a frame never covers a digit.
const CELL = 28;
const GAP = 3;
const BOX_GAP = 8;
const SIZE = 9 * CELL + 6 * GAP + 2 * BOX_GAP;
const X0 = (W - SIZE) / 2;
const Y0 = 22;
const at = (k: number): number => k * (CELL + GAP) + Math.floor(k / 3) * (BOX_GAP - GAP);
const X = (c: number): number => X0 + at(c);
const Y = (r: number): number => Y0 + at(r);

function render(v: View): string {
  let s = '';
  for (let k = 0; k < 9; k++) {
    s += text(X(k) + CELL / 2, Y0 - 12, k, 'ts');
    s += text(X0 - 12, Y(k) + CELL / 2, k, 'ts');
  }
  for (const k of [3, 6]) {
    const m = X0 + at(k) - BOX_GAP / 2;
    s += `<line class="ed-new" x1="${m}" y1="${Y0 - 3}" x2="${m}" y2="${Y0 + SIZE + 3}"/>`;
    const n = Y0 + at(k) - BOX_GAP / 2;
    s += `<line class="ed-new" x1="${X0 - 3}" y1="${n}" x2="${X0 + SIZE + 3}" y2="${n}"/>`;
  }
  v.states.forEach((st, k) => {
    s += `<g class="st-${st}"><rect x="${X(k % 9)}" y="${Y(Math.floor(k / 9))}" width="${CELL}" height="${CELL}" rx="4"/></g>`;
  });
  // A frame just outside the cells it holds.
  const frame = (x1: number, y1: number, x2: number, y2: number): string =>
    `<rect class="ed-cur" fill="none" x="${x1 - 1.5}" y="${y1 - 1.5}" width="${x2 - x1 + 3}" height="${y2 - y1 + 3}" rx="5"/>`;
  if (v.r !== null && v.c !== null) {
    const { r, c } = v;
    for (const z of v.zones) {
      if (z === 'row') s += frame(X(0), Y(r), X(8) + CELL, Y(r) + CELL);
      if (z === 'col') s += frame(X(c), Y(0), X(c) + CELL, Y(8) + CELL);
      if (z === 'box') {
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        s += frame(X(bc), Y(br), X(bc + 2) + CELL, Y(br + 2) + CELL);
      }
    }
  }
  v.states.forEach((st, k) => {
    const d = AT(Math.floor(k / 9), k % 9);
    if (d === '.') return;
    s += `<g class="st-${st}"><text x="${X(k % 9) + CELL / 2}" y="${Y(Math.floor(k / 9)) + CELL / 2}" text-anchor="middle" dominant-baseline="central">${esc(d)}</text></g>`;
  });
  return svg(Y0 + SIZE + 6, s, BOARD.join(' '));
}

const walkthrough: Walkthrough<View> = {
  slug: 'valid-sudoku',
  pattern: 'hash-map',
  titleRu: 'Проверка судоку',
  hook: T('One pass with a set per row, column and 3 × 3 box; a digit already there is a repeat: O(1).', 'Один проход с множеством на каждую строку, столбец и квадрат 3 × 3; цифра уже там — повтор, O(1).'),
  label: T('Three sets', 'Три множества'),
  retold: T(
    `You get a 9 × 9 sudoku board, partly filled. Check that it breaks no rule: a digit may not repeat in a row, in a column or in any of the nine 3 × 3 boxes. You do not have to solve it. Our board has ${FILLED.length} digits, and the answer is false: two 7s share the bottom-right box, though their rows and columns differ.`,
    `Дана доска судоку 9 × 9, заполненная не до конца. Нужно проверить, что правила не нарушены: цифра не повторяется ни в строке, ни в столбце, ни в одном из девяти квадратов 3 × 3. Решать судоку не нужно. На нашей доске ${FILLED.length} цифр, ответ false: две семёрки стоят в правом нижнем квадрате, хотя строки и столбцы у них разные.`,
  ),
  example: T(
    `our board of ${FILLED.length} digits. The frame shows what the current digit is checked against: its row and column, then its box.`,
    `наша доска из ${FILLED.length} цифр. Рамка показывает, с чем сверяем текущую цифру: со строкой и столбцом, потом с квадратом.`,
  ),
  why: {
    en: [
      'Each row, column and box keeps a set of the digits already in it. A set answers "is this digit here?" at once, so a digit is checked against all three without looking over the board again.',
      'The box comes from the row and the column: r / 3 and c / 3 rounded down give the box row and the box column, 0 to 2, and (r / 3) × 3 + c / 3 numbers the boxes 0 to 8, row by row.',
      'One pass is enough: a repeat is caught when its second copy comes up, because the first one is already in the set. Empty cells take no part.',
    ],
    ru: [
      'У каждой строки, столбца и квадрата есть множество цифр, которые в нём уже стоят. Множество сразу отвечает «есть тут такая цифра?», поэтому цифра сверяется со всеми тремя без нового просмотра доски.',
      'Квадрат получается из строки и столбца: r / 3 и c / 3 с округлением вниз дают ряд и колонку квадратов, от 0 до 2, а (r / 3) × 3 + c / 3 нумерует квадраты от 0 до 8 по рядам.',
      'Хватает одного прохода: повтор ловится, когда встречается вторая копия, потому что первая уже лежит в множестве. Пустые клетки не участвуют.',
    ],
  },
  complexity: T(
    'Time O(1): the board is always 81 cells, and each digit is looked up in three sets once; for an n × n board it would be O(n²). Memory O(1) for the same reason: 27 sets of at most 9 digits.',
    'Время O(1): на доске всегда 81 клетка, и каждая цифра один раз ищется в трёх множествах; для доски n × n было бы O(n²). Память O(1) по той же причине: 27 множеств, в каждом не больше 9 цифр.',
  ),
  code: [
    'function isValidSudoku(board):',
    '    rows, cols, boxes = 9 empty sets each',
    '    for each digit d at (r, c) on board:',
    '        b = (r / 3) * 3 + c / 3  // round down',
    '        if d in rows[r] or d in cols[c]:',
    '            return false',
    '        if d in boxes[b]:',
    '            return false',
    '        add d to rows[r], cols[c], boxes[b]',
    '    return true',
  ],
  legend: [
    ['new', T('not checked yet', 'ещё не проверены')],
    ['cur', T('current digit', 'текущая цифра')],
    ['fr', T('in the sets', 'уже в множествах')],
    ['alt', T('the same digit', 'такая же цифра')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 9 ? true : last.line === 5 || last.line === 7 ? false : null;
    // Brute force: any two filled cells with the same digit in one row, column or box.
    let want = true;
    for (const [i, [r1, c1, d1]] of FILLED.entries())
      for (const [r2, c2, d2] of FILLED.slice(i + 1)) if (d1 === d2 && (r1 === r2 || c1 === c2 || boxOf(r1, c1) === boxOf(r2, c2))) want = false;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
