// 51. N-Queens without recursion (MAR-290), on the same 5 × 5 board as the recursive walkthrough. The list of queens is
// a stack of columns, one per row: a row takes the first free column from c on and pushes it; a row with none left, or
// a full board, pops the queen above, which moves on one column. Unlike the recursive run, no part of the search is
// folded away: every turn of the loop is a step of its own. The first turns go line by line; after that a turn shows
// the line that changes the stack, and its caption says what the search on line 8 found.
import { T, show, svg, text } from '../../core.ts';
import type { AltRun, ContentLang, Frame, Text } from '../../core.ts';
import { at, attackOf, bruteForce, drawBoard, miniBoard } from '../queens-board.ts';
import type { Board } from '../queens-board.ts';

const N = 5;
// How many turns of the loop go line by line: row 0 and row 1, as in the recursive run, which steps into safe there.
const DETAILED = 2;

type View = { board: Board; results: number[][] };

const list = (q: readonly number[]): string => show([...q]);
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((q) => list(q)).join(', ')}]` : show(null));
const toBoard = (q: readonly number[]): string => `[${q.map((c) => `"${'.'.repeat(c)}Q${'.'.repeat(N - 1 - c)}"`).join(', ')}]`;
const join = (ts: readonly Text[]): Text => T(ts.map((t) => t.en).join('; '), ts.map((t) => t.ru).join('; '));

// The first column from `from` on that no queen above attacks, and why each column before it is taken.
const search = (queens: readonly number[], from: number): { c: number | null; taken: number[]; why: Text } => {
  const taken: number[] = [];
  const why: Text[] = [];
  for (let k = from; k < N; k++) {
    const t = attackOf(queens, k);
    if (t === null) return { c: k, taken, why: join(why) };
    taken.push(k);
    why.push(t);
  }
  return { c: null, taken, why: join(why) };
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const saved: number[][] = [];
  let results: number[][] | null = null;
  let queens: number[] | null = null;
  let r: number | null = null;
  let c: number | null = null;
  let board: Board = { queens: [], last: 'fr', row: null, attacked: [] };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['results', showResults(results)],
        ['queens', show(queens)],
        ['c', show(c)],
        ['r', show(r)],
      ],
      cap: T(en, ru),
      view: {
        board: { ...board, queens: [...board.queens], attacked: [...board.attacked], passed: [...(board.passed ?? [])] },
        results: saved.map((q) => [...q]),
      },
    });
  };
  // The row being filled: the columns it left behind before `from`, and the ones the search found attacked.
  const looking = (q: readonly number[], from: number, taken: readonly number[]): Board => ({
    queens: [...q],
    last: 'fr',
    row: q.length,
    attacked: [...taken],
    passed: Array.from({ length: from }, (_, k) => k),
  });

  push(0, `Put ${N} queens on a ${N} × ${N} board so that no two attack each other, in every possible way`, `Ставим ${N} ферзей на доску ${N} × ${N} так, чтобы никто никого не бил, всеми способами`);
  results = saved;
  push(1, 'No arrangements found yet', 'Расстановок пока нет');
  queens = [];
  push(2, 'The stack of queens is empty: queens[r] will hold the column of the queen in row r', 'Стек ферзей пуст: в queens[r] будет столбец ферзя строки r');
  c = 0;
  push(3, 'Row 0 starts looking from column 0', 'Строка 0 начинает поиск со столбца 0');

  const q: number[] = [];
  let from = 0;
  let turn = 0;
  let deadEnds = 0;
  for (;;) {
    const detailed = turn++ < DETAILED;
    const row = q.length;
    queens = [...q];
    r = row;
    c = from;
    board = looking(q, from, []);
    if (detailed) {
      push(5, `r = len(queens) = ${row}: the next queen goes to row ${row}`, `r = len(queens) = ${row}: следующий ферзь встаёт в строку ${row}`);
      if (row < N) push(6, `${row} < ${N}: row ${row} still needs a queen`, `${row} < ${N}: строке ${row} ещё нужен ферзь`);
    }
    if (row === N) {
      saved.push([...q]);
      board = { queens: [...q], last: 'done', row: null, attacked: [] };
      push(
        13,
        `r = ${N}: every row holds a queen, ${list(q)}, and none attacks another. Save a copy: arrangement ${saved.length}`,
        `r = ${N}: во всех строках стоит ферзь, ${list(q)}, и никто никого не бьёт. Сохраняем копию: расстановка № ${saved.length}`,
      );
      const top = q.pop() ?? 0;
      from = top + 1;
      queens = [...q];
      r = row;
      c = from;
      board = looking(q, from, []);
      push(
        15,
        `Back up: pop the queen at ${at(row - 1, top)}; row ${row - 1} goes on from column ${from}`,
        `Поднимаемся: снимаем ферзя с ${at(row - 1, top)}; строка ${row - 1} продолжает со столбца ${from}`,
      );
      continue;
    }
    const found = search(q, from);
    if (found.c !== null) {
      const col = found.c;
      c = col;
      board = looking(q, from, found.taken);
      const skipped =
        from >= col
          ? T(`column ${col} is free`, `столбец ${col} свободен`)
          : T(`attacked — ${found.why.en}; column ${col} is free`, `под боем — ${found.why.ru}; столбец ${col} свободен`);
      const head = T(
        row === 0 && from === 0 ? `Row 0: no queen above, ${skipped.en}` : `Row ${row} from column ${from}: ${skipped.en}`,
        row === 0 && from === 0 ? `Строка 0: выше ферзей нет, ${skipped.ru}` : `Строка ${row} со столбца ${from}: ${skipped.ru}`,
      );
      if (detailed) {
        push(7, `${head.en}: c = ${col}`, `${head.ru}: c = ${col}`);
        push(8, `c = ${col} is a column, not none`, `c = ${col} — столбец, а не none`);
      }
      q.push(col);
      queens = [...q];
      board = { queens: [...q], last: 'cur', row, attacked: found.taken, passed: Array.from({ length: from }, (_, k) => k) };
      push(
        9,
        detailed ? `Push ${col}: a queen at ${at(row, col)}` : `${head.en}. Push ${col}: a queen at ${at(row, col)}`,
        detailed ? `Кладём ${col}: ферзь в ${at(row, col)}` : `${head.ru}. Кладём ${col}: ферзь в ${at(row, col)}`,
      );
      from = 0;
      if (detailed) {
        c = 0;
        push(10, `Row ${row + 1} will look from column 0`, `Строка ${row + 1} будет искать со столбца 0`);
      }
      continue;
    }
    // Row `row` has no free column from `from` on: a dead end, or row 0 has tried them all.
    deadEnds++;
    c = null;
    board = looking(q, from, found.taken);
    const none = T(
      from >= N ? `Row ${row} has no column left past ${N - 1}` : `Row ${row} from column ${from}: attacked — ${found.why.en}`,
      from >= N ? `У строки ${row} не осталось столбцов после ${N - 1}` : `Строка ${row} со столбца ${from}: под боем — ${found.why.ru}`,
    );
    if (!q.length) {
      push(14, `${none.en}. The stack is empty: every arrangement is found`, `${none.ru}. Стек пуст: все расстановки найдены`);
      break;
    }
    const top = q.pop() ?? 0;
    from = top + 1;
    queens = [...q];
    r = row;
    c = from;
    board = looking(q, from, []);
    push(
      15,
      `${none.en}, c = none. Back up: pop the queen at ${at(row - 1, top)}; row ${row - 1} goes on from column ${from}`,
      `${none.ru}, c = none. Поднимаемся: снимаем ферзя с ${at(row - 1, top)}; строка ${row - 1} продолжает со столбца ${from}`,
    );
  }
  queens = [];
  r = null;
  c = null;
  board = { queens: [], last: 'fr', row: null, attacked: [] };
  push(
    16,
    `Draw each of the ${saved.length} arrangements as rows of dots with a Q and return the boards. ${deadEnds - 1} times a row ran out of columns and the stack went back up`,
    `Рисуем каждую из ${saved.length} расстановок строками из точек с Q и возвращаем доски. ${deadEnds - 1} раз у строки кончались столбцы и стек поднимался`,
  );
  return f;
}

const S = 28;
const X0 = 24;
const Y0 = 24;
const RX = 190;
const MINI = 6;

function render(view: View, lang: ContentLang): string {
  let s = drawBoard(N, view.board, X0, Y0, S);
  s += text(RX, 14, lang === 'ru' ? 'результаты' : 'results', 'th', 'start');
  if (!view.results.length) s += text(RX, 40, '—', 'ts', 'start');
  view.results.forEach((q, k) => (s += miniBoard(N, q, RX + (k % 5) * 34, 30 + Math.floor(k / 5) * 38, MINI)));
  return svg(Y0 + N * (S + 2) + 8, s, `${N} queens on a ${N} × ${N} board, a stack of columns`);
}

// The boards drawn from the last step's results, as solveNQueens returns them.
const answer = (fs: Frame<View>[]): string => `[${(fs.at(-1)?.view.results ?? []).map(toBoard).join(', ')}]`;

const alt: AltRun<View> = {
  example: T(
    `n = ${N}, the same board. Watch the stack: a row with no free column pops the queen above, and that queen moves one column right.`,
    `n = ${N}, та же доска. Следите за стеком: строка без свободного столбца снимает ферзя выше, и он сдвигается на столбец вправо.`,
  ),
  why: {
    en: [
      'The stack holds one column per row, so it is the board itself: pushing a column places a queen in the next row, popping one takes it off, and nothing else needs undoing.',
      'A row looks only from c on, the column after the one its queen left, so no row tries a column twice for the same queens above, and every arrangement is reached once, in the order the recursion finds them.',
      'The loop stops when row 0 runs out of columns with the stack empty: every first queen has been tried with everything below it.',
    ],
    ru: [
      'В стеке по одному столбцу на строку, поэтому он и есть доска: положить столбец — поставить ферзя в следующую строку, снять — убрать его, и больше ничего отменять не нужно.',
      'Строка ищет только с c, со столбца после того, с которого ушёл её ферзь, поэтому ни одна строка не пробует столбец дважды при тех же ферзях выше, и каждая расстановка встречается один раз, в том же порядке, что и в рекурсии.',
      'Цикл останавливается, когда у строки 0 кончились столбцы и стек пуст: каждый первый ферзь перепробован со всем, что под ним.',
    ],
  },
  complexity: T(
    'Time O(n!) at most, as with recursion: the same columns are tried in the same order, and each try looks at up to n queens above. Memory O(n) besides the answer: one stack of up to n columns instead of n calls, each with its own list.',
    'Время не больше O(n!), как и с рекурсией: пробуются те же столбцы в том же порядке, а каждая проба смотрит до n ферзей сверху. Память O(n) помимо ответа: один стек до n столбцов вместо n вызовов, у каждого из которых свой список.',
  ),
  code: [
    'function solveNQueens(n):',
    '    results = []',
    '    queens = []  // stack: queens[r] = column in row r',
    '    c = 0  // the column row len(queens) looks from',
    '    while true:',
    '        r = len(queens)  // the row to fill',
    '        if r < n:',
    '            c = first column ≥ c no queen above attacks',
    '            if c is not none:',
    '                queens.push(c)  // a queen at (r, c)',
    '                c = 0  // row r + 1 looks from column 0',
    '                continue',
    '        else:',
    '            results.add(copy of queens)  // a full board',
    '        if queens is empty: break  // row 0 tried all',
    '        c = queens.pop() + 1  // back up: it moves on',
    '    return [board of q for q in results]  // Q at q[r]',
  ],
  legend: [
    ['new', T('free cell', 'свободная клетка')],
    ['fr', T('queen on the stack', 'ферзь в стеке')],
    ['cur', T('queen just pushed', 'только что положенный ферзь')],
    ['alt', T('attacked cell of this row', 'клетка этой строки под боем')],
    ['out', T('column this row has already tried', 'столбец, который эта строка уже пробовала')],
    ['done', T('full board, saved', 'полная доска, сохранена')],
  ],
  frames,
  render,
  answer,
  check(fs) {
    const got = fs.at(-1)?.view.results ?? [];
    const want = bruteForce(N);
    const key = (all: readonly number[][]): string => all.map((q) => q.join('')).sort().join('|');
    return got.length === want.length && key(got) === key(want) ? { ok: true } : { ok: false, msg: `results ${JSON.stringify(got)}` };
  },
};

export default alt;
