// 52. N-Queens II without recursion (MAR-290), on the same 5 × 5 board as the recursive walkthrough. The queens are a
// stack of columns, one per row, and cols, diag and anti are three sets shared by the whole loop: a push adds the queen's
// c, r - c and r + c to them, and a pop has to take them out again, the undo the recursion got for free by passing new
// sets down. No subtree is skipped as in the recursive run: every turn of the loop is a step of its own. Rows 0 and 1
// and the first time the stack goes back up are shown line by line; after that a turn is one step on the last line of
// what it does (the marks of a push, the c + 1 of a pop), and its caption says what the search on lines 9-10 found.
import { T, cell, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame, Text } from '../../core.ts';
import { at, bruteForce, drawBoard } from '../queens-board.ts';
import type { Board } from '../queens-board.ts';

const N = 5;
const DETAILED = 2;

type View = { board: Board; r: number | null; cols: number[]; diag: number[]; anti: number[]; count: number | null };

// Why column k of row r is taken, read off the three sets; null when it is free.
const why = (r: number, k: number, cols: ReadonlySet<number>, diag: ReadonlySet<number>, anti: ReadonlySet<number>): Text | null => {
  if (cols.has(k)) return T(`${k}: in cols`, `${k}: есть в cols`);
  if (diag.has(r - k)) return T(`${k}: r - c = ${r - k} in diag`, `${k}: r - c = ${r - k} есть в diag`);
  if (anti.has(r + k)) return T(`${k}: r + c = ${r + k} in anti`, `${k}: r + c = ${r + k} есть в anti`);
  return null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const q: number[] = [];
  const colSet = new Set<number>();
  const diagSet = new Set<number>();
  const antiSet = new Set<number>();
  let count: number | null = null;
  let queens: number[] | null = null;
  let cols: Set<number> | null = null;
  let diag: Set<number> | null = null;
  let anti: Set<number> | null = null;
  let r: number | null = null;
  let c: number | null = null;
  let board: Board = { queens: [], last: 'fr', row: null, attacked: [] };
  // The row the sets are read for in the drawing.
  let row: number | null = null;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['count', show(count)],
        ['queens', show(queens)],
        ['cols', show(cols)],
        ['diag', show(diag)],
        ['anti', show(anti)],
        ['c', show(c)],
        ['r', show(r)],
      ],
      cap: T(en, ru),
      view: {
        board: { ...board, queens: [...board.queens], attacked: [...board.attacked], passed: [...(board.passed ?? [])] },
        r: row,
        cols: [...colSet],
        diag: [...diagSet],
        anti: [...antiSet],
        count,
      },
    });
  };
  const sync = (): void => {
    queens = [...q];
    cols = new Set(colSet);
    diag = new Set(diagSet);
    anti = new Set(antiSet);
  };
  const passedTo = (from: number): number[] => Array.from({ length: from }, (_, k) => k);

  push(0, `Count the ways to put ${N} queens on a ${N} × ${N} board so that no two attack each other`, `Считаем, сколькими способами можно поставить ${N} ферзей на доску ${N} × ${N} так, чтобы никто никого не бил`);
  count = 0;
  push(1, 'No boards counted yet', 'Досок пока не насчитано');
  queens = [];
  push(2, 'The stack of queens is empty: queens[r] will hold the column of the queen in row r', 'Стек ферзей пуст: в queens[r] будет столбец ферзя строки r');
  sync();
  push(3, 'Three empty sets: a queen will put its c into cols, its r - c into diag and its r + c into anti', 'Три пустых множества: ферзь положит свой c в cols, своё r - c в diag и своё r + c в anti');
  c = 0;
  push(4, 'Row 0 starts looking from column 0', 'Строка 0 начинает поиск со столбца 0');

  let from = 0;
  let turn = 0;
  let backs = 0;
  let deadEnds = 0;
  // Pops the queen above; the first time line by line, then one step on the line that takes it out of the sets.
  const backUp = (head: Text): void => {
    const detailed = backs++ === 0;
    if (detailed) push(17, `${head.en}. The stack is not empty: back up`, `${head.ru}. Стек не пуст: поднимаемся`);
    const top = q.pop() ?? 0;
    const pr = q.length;
    queens = [...q];
    c = top;
    r = pr;
    if (detailed) {
      board = { queens: [...q, top], last: 'cur', row: pr, attacked: [] };
      push(18, `Pop c = ${top}, the queen at ${at(pr, top)}; r = ${pr}`, `Снимаем c = ${top}, ферзя с ${at(pr, top)}; r = ${pr}`);
    }
    colSet.delete(top);
    diagSet.delete(pr - top);
    antiSet.delete(pr + top);
    sync();
    row = pr;
    from = top + 1;
    board = { queens: [...q], last: 'fr', row: pr, attacked: [], passed: passedTo(from) };
    const undo = T(
      `take ${top} out of cols, ${pr - top} out of diag and ${pr + top} out of anti`,
      `убираем ${top} из cols, ${pr - top} из diag и ${pr + top} из anti`,
    );
    if (detailed) {
      push(
        19,
        `The sets are shared, so the queen's marks must go too: ${undo.en}`,
        `Множества общие, поэтому отметки ферзя тоже нужно снять: ${undo.ru}`,
      );
      c = from;
      push(20, `c = ${top} + 1 = ${from}: row ${pr} goes on from the next column`, `c = ${top} + 1 = ${from}: строка ${pr} продолжает со следующего столбца`);
      return;
    }
    // One step for the whole back-up, on its last line, so c already shows the column the row goes on from.
    c = from;
    push(
      20,
      `${head.en}. Back up: pop the queen at ${at(pr, top)} and ${undo.en}; row ${pr} goes on from column ${from}`,
      `${head.ru}. Поднимаемся: снимаем ферзя с ${at(pr, top)} и ${undo.ru}; строка ${pr} продолжает со столбца ${from}`,
    );
  };

  for (;;) {
    const detailed = turn++ < DETAILED;
    const rr = q.length;
    sync();
    r = rr;
    c = from;
    row = rr < N ? rr : null;
    board = { queens: [...q], last: 'fr', row, attacked: [], passed: passedTo(from) };
    if (detailed) {
      push(6, `r = len(queens) = ${rr}: the next queen goes to row ${rr}`, `r = len(queens) = ${rr}: следующий ферзь встаёт в строку ${rr}`);
      push(7, `${rr} < ${N}: row ${rr} still needs a queen`, `${rr} < ${N}: строке ${rr} ещё нужен ферзь`);
    }
    if (rr === N) {
      count = (count ?? 0) + 1;
      board = { queens: [...q], last: 'done', row: null, attacked: [] };
      push(
        16,
        `r = ${N}: every row holds a queen, ${show(q.map((x, k) => at(k, x)))}. One full board: count = ${count}`,
        `r = ${N}: во всех строках стоит ферзь, ${show(q.map((x, k) => at(k, x)))}. Одна полная доска: count = ${count}`,
      );
      backUp(T(`Board ${count} is counted`, `Доска № ${count} посчитана`));
      continue;
    }
    const taken: number[] = [];
    const reasons: Text[] = [];
    let col: number | null = null;
    for (let k = from; k < N; k++) {
      const t = why(rr, k, colSet, diagSet, antiSet);
      if (t === null) {
        col = k;
        break;
      }
      taken.push(k);
      reasons.push(t);
    }
    const wh = T(reasons.map((t) => t.en).join('; '), reasons.map((t) => t.ru).join('; '));
    board = { queens: [...q], last: 'fr', row: rr, attacked: taken, passed: passedTo(from) };
    if (col !== null) {
      const k = col;
      const free = T(
        `${k} ∉ cols, r - c = ${rr - k} ∉ diag, r + c = ${rr + k} ∉ anti`,
        `${k} ∉ cols, r - c = ${rr - k} ∉ diag, r + c = ${rr + k} ∉ anti`,
      );
      const head = T(
        taken.length ? `Row ${rr} from column ${from}: taken — ${wh.en}; column ${free.en}` : `Row ${rr} from column ${from}: column ${free.en}`,
        taken.length ? `Строка ${rr} со столбца ${from}: занято — ${wh.ru}; столбец ${free.ru}` : `Строка ${rr} со столбца ${from}: столбец ${free.ru}`,
      );
      c = k;
      if (detailed) {
        push(8, `${head.en}: c = ${k}`, `${head.ru}: c = ${k}`);
        push(10, `c = ${k} is a column, not none`, `c = ${k} — столбец, а не none`);
      }
      q.push(k);
      queens = [...q];
      board = { queens: [...q], last: 'cur', row: rr, attacked: taken, passed: passedTo(from) };
      if (detailed) push(11, `Push ${k}: a queen at ${at(rr, k)}`, `Кладём ${k}: ферзь в ${at(rr, k)}`);
      colSet.add(k);
      diagSet.add(rr - k);
      antiSet.add(rr + k);
      sync();
      const mark = T(`${k} into cols, ${rr - k} into diag, ${rr + k} into anti`, `${k} в cols, ${rr - k} в diag, ${rr + k} в anti`);
      push(
        12,
        detailed ? `Mark what the queen attacks: ${mark.en}` : `${head.en}. Push ${k}: a queen at ${at(rr, k)}; ${mark.en}`,
        detailed ? `Отмечаем, что бьёт ферзь: ${mark.ru}` : `${head.ru}. Кладём ${k}: ферзь в ${at(rr, k)}; ${mark.ru}`,
      );
      from = 0;
      if (detailed) {
        c = 0;
        push(13, `Row ${rr + 1} will look from column 0`, `Строка ${rr + 1} будет искать со столбца 0`);
      }
      continue;
    }
    deadEnds++;
    c = null;
    const head = T(
      from >= N ? `Row ${rr} has no column left past ${N - 1}, c = none` : `Row ${rr} from column ${from}: taken — ${wh.en}; c = none`,
      from >= N ? `У строки ${rr} не осталось столбцов после ${N - 1}, c = none` : `Строка ${rr} со столбца ${from}: занято — ${wh.ru}; c = none`,
    );
    if (!q.length) {
      push(17, `${head.en}. The stack is empty: every board is counted`, `${head.ru}. Стек пуст: все доски посчитаны`);
      break;
    }
    backUp(head);
  }
  queens = [];
  r = null;
  c = null;
  row = null;
  sync();
  board = { queens: [], last: 'fr', row: null, attacked: [] };
  push(
    21,
    `Return count = ${count}: every push that reached r = ${N} added one. ${deadEnds - 1} times a row ran out of columns and the stack went back up`,
    `Возвращаем count = ${count}: каждый раз, когда стек дорастал до r = ${N}, добавлялась единица. ${deadEnds - 1} раз у строки кончались столбцы и стек поднимался`,
  );
  return f;
}

const S = 28;
const X0 = 24;
const Y0 = 24;
const RX = 186;
const TX = 232;
const TW = 22;

function render(view: View, lang: ContentLang): string {
  let s = drawBoard(N, view.board, X0, Y0, S);
  if (view.r !== null) {
    const r = view.r;
    s += text(RX, 12, lang === 'ru' ? `строка ${r}` : `row ${r}`, 'th', 'start');
    const rows: [string, (c: number) => number, number[]][] = [
      ['c', (c) => c, view.cols],
      ['r - c', (c) => r - c, view.diag],
      ['r + c', (c) => r + c, view.anti],
    ];
    rows.forEach(([name, value, set], k) => {
      const y = 24 + k * 30;
      s += text(RX, y + 12, name, 'ts', 'start');
      for (let c = 0; c < N; c++) {
        const v = value(c);
        const st: CellState = set.includes(v) ? 'alt' : 'new';
        s += cell(TX + c * (TW + 4), y, TW, 24, st, v);
      }
    });
  }
  if (view.count !== null) s += text(RX, 158, `count = ${view.count}`, 'th', 'start');
  return svg(Y0 + N * (S + 2) + 8, s, `${N} queens on a ${N} × ${N} board, a stack and three sets`);
}

const alt: AltRun<View> = {
  example: T(
    `n = ${N}, the same board. Watch the sets when the stack goes back up: the queen that leaves takes its c, r - c and r + c with it.`,
    `n = ${N}, та же доска. Следите за множествами, когда стек поднимается: уходящий ферзь забирает с собой свои c, r - c и r + c.`,
  ),
  why: {
    en: [
      'Along a ↘ diagonal r - c stays the same and along a ↙ one r + c does, so the three sets tell at once whether a cell is attacked, as in the recursive run.',
      'The sets belong to the whole loop, not to a call, so they must always hold exactly the queens on the stack: a push adds the queen\'s three marks and a pop takes them out before the row moves on.',
      'A row looks only from c on, past the column its queen left, so every arrangement is reached once; each time the stack holds n queens, count grows by one.',
    ],
    ru: [
      'Вдоль диагонали ↘ не меняется r - c, вдоль ↙ — r + c, поэтому три множества сразу говорят, бьют ли клетку, как и в рекурсивном разборе.',
      'Множества принадлежат всему циклу, а не вызову, поэтому в них всегда должны быть ровно ферзи из стека: при добавлении ферзь кладёт три отметки, а при снятии их убирают, прежде чем строка пойдёт дальше.',
      'Строка ищет только с c, после столбца, с которого ушёл её ферзь, поэтому каждая расстановка встречается один раз; всякий раз, когда в стеке n ферзей, count растёт на единицу.',
    ],
  },
  complexity: T(
    'Time O(n!) at most, as with recursion, and no set is copied: a push or a pop changes each set by one number in O(1). Memory O(n): one stack and three sets of up to n numbers, instead of n calls with sets of their own.',
    'Время не больше O(n!), как и с рекурсией, и множества не копируются: добавление или снятие ферзя меняет каждое множество на одно число за O(1). Память O(n): один стек и три множества до n чисел вместо n вызовов со своими множествами.',
  ),
  code: [
    'function totalNQueens(n):',
    '    count = 0',
    '    queens = []  // stack: queens[r] = column in row r',
    '    cols, diag, anti = {}, {}, {}  // c, r-c, r+c taken',
    '    c = 0  // the column row len(queens) looks from',
    '    while true:',
    '        r = len(queens)  // the row to fill',
    '        if r < n:',
    '            c = first column ≥ c with c ∉ cols,',
    '                    r - c ∉ diag and r + c ∉ anti',
    '            if c is not none:',
    '                queens.push(c)  // a queen at (r, c)',
    '                cols += c, diag += r - c, anti += r + c',
    '                c = 0  // row r + 1 looks from column 0',
    '                continue',
    '        else:',
    '            count = count + 1  // a full board',
    '        if queens is empty: break  // row 0 tried all',
    '        c = queens.pop(), r = len(queens)  // back up',
    '        cols -= c, diag -= r - c, anti -= r + c',
    '        c = c + 1  // that queen moves on',
    '    return count',
  ],
  legend: [
    ['new', T('free cell', 'свободная клетка')],
    ['fr', T('queen on the stack', 'ферзь в стеке')],
    ['cur', T('queen just pushed or popped', 'только что положенный или снятый ферзь')],
    ['alt', T('taken: column or diagonal in a set', 'занято: столбец или диагональ в множестве')],
    ['out', T('column this row has already tried', 'столбец, который эта строка уже пробовала')],
    ['done', T('full board: one more way', 'полная доска: ещё один способ')],
  ],
  frames,
  render,
  answer: (fs) => String(fs.at(-1)?.view.count),
  check(fs) {
    const got = fs.at(-1)?.view.count;
    const want = bruteForce(N).length;
    return got === want ? { ok: true } : { ok: false, msg: `count ${got}, brute force ${want}` };
  },
};

export default alt;
