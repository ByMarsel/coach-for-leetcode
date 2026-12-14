// 52. N-Queens II, on our own 5 × 5 board, counting instead of drawing boards. A queen at (r, c) takes column c, the
// diagonal where r - c is the same and the one where r + c is the same; three sets make the check instant. The sets
// are passed down as new ones, so going back up needs no undo. place returns how many boards it completes, and each
// call adds up what its columns return. Rows 0 and 1 show each column check; the rest of the subtree under (0, 0) shows
// only the free columns; the subtrees under (0, 1) to (0, 4) take one step each, so the run stays short.
import { T, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Text, Walkthrough } from '../core.ts';
import { at, bruteForce, drawBoard } from './queens-board.ts';
import type { Board } from './queens-board.ts';

const N = 5;
type View = { board: Board; r: number | null; cols: number[]; diag: number[]; anti: number[]; count: number | null };

const and = (xs: readonly unknown[], word: string): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  // The call running this step.
  let r: number | null = null;
  let c: number | null = null;
  let cols: Set<number> | null = null;
  let diag: Set<number> | null = null;
  let anti: Set<number> | null = null;
  let count: number | null = null;
  let board: Board = { queens: [], last: 'fr', row: null, attacked: [] };
  let row: number | null = null;
  // What totalNQueens returns, drawn once the run is over.
  let answer: number | null = null;
  let seenDiag = false;
  let seenAnti = false;
  // How much of a call the run shows. 'full': every line, and each column check up to the first free one (row 0 and
  // the first call in row 1). 'step': only the free columns a queen goes to, the values that come back and the
  // return (the rest of the subtree under (0, 0)). 'skip': one step on its return line with what it counted (the
  // subtrees under (0, 1) to (0, 4)), so the run stays short.
  type Mode = 'full' | 'step' | 'skip';
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['r', show(r)],
        ['c', show(c)],
        ['cols', show(cols)],
        ['diag', show(diag)],
        ['anti', show(anti)],
        ['count', show(count)],
      ],
      cap: T(en, ru),
      view: {
        board: { ...board, queens: [...board.queens], attacked: [...board.attacked] },
        r: row,
        cols: [...(cols ?? [])],
        diag: [...(diag ?? [])],
        anti: [...(anti ?? [])],
        count: count ?? answer,
      },
      calls: stack.snapshot(),
    });
  };
  const args = (rr: number, a: Set<number>, b: Set<number>, e: Set<number>): string => `${N}, ${rr}, ${show(a)}, ${show(b)}, ${show(e)}`;

  // Why column k of row rr is taken, read off the three sets; null when it is free.
  const why = (rr: number, k: number, a: Set<number>, b: Set<number>, e: Set<number>): Text | null => {
    if (a.has(k)) return T(`${k}: in cols`, `${k}: есть в cols`);
    if (b.has(rr - k)) {
      const first = !seenDiag;
      seenDiag = true;
      return first
        ? T(
            `${k}: r - c = ${rr - k} is in diag, r - c stays the same along a ↘ diagonal`,
            `${k}: r - c = ${rr - k} есть в diag, вдоль диагонали ↘ r - c не меняется`,
          )
        : T(`${k}: r - c = ${rr - k} in diag`, `${k}: r - c = ${rr - k} есть в diag`);
    }
    if (e.has(rr + k)) {
      const first = !seenAnti;
      seenAnti = true;
      return first
        ? T(
            `${k}: r + c = ${rr + k} is in anti, r + c stays the same along a ↙ diagonal`,
            `${k}: r + c = ${rr + k} есть в anti, вдоль диагонали ↙ r + c не меняется`,
          )
        : T(`${k}: r + c = ${rr + k} in anti`, `${k}: r + c = ${rr + k} есть в anti`);
    }
    return null;
  };

  // Boards and dead ends below a call, counted without steps: what a skipped call finds.
  const tally = (rr: number, a: Set<number>, b: Set<number>, e: Set<number>): { boards: number; dead: number } => {
    if (rr === N) return { boards: 1, dead: 0 };
    const free = Array.from({ length: N }, (_, k) => k).filter((k) => !a.has(k) && !b.has(rr - k) && !e.has(rr + k));
    if (!free.length) return { boards: 0, dead: 1 };
    return free
      .map((k) => tally(rr + 1, new Set([...a, k]), new Set([...b, rr - k]), new Set([...e, rr + k])))
      .reduce((x, y) => ({ boards: x.boards + y.boards, dead: x.dead + y.dead }));
  };

  const place = (rr: number, a: Set<number>, b: Set<number>, e: Set<number>, queens: number[], mode: Mode): number => {
    const record = stack.enter('place', args(rr, a, b, e));
    const full = mode === 'full';
    if (mode === 'skip') {
      const { boards, dead } = tally(rr, a, b, e);
      r = rr;
      c = null;
      cols = a;
      diag = b;
      anti = e;
      count = boards;
      row = null;
      board = { queens, last: 'cur', row: null, attacked: [] };
      record.ret = String(boards);
      const q = at(rr - 1, queens.at(-1) ?? 0);
      push(
        11,
        `Its steps are skipped: below ${q} this call fills rows ${rr} to ${N - 1} the same way and finds ${boards} boards and ${dead} dead end${dead === 1 ? '' : 's'}. Return count = ${boards}`,
        `Его шаги пропущены: под ${q} этот вызов так же заполняет строки с ${rr} по ${N - 1} и находит досок: ${boards}, тупиков: ${dead}. Возвращаем count = ${boards}`,
      );
      stack.leave();
      return boards;
    }
    let found = 0;
    let started = false;
    const enter = (): void => {
      r = rr;
      c = null;
      cols = a;
      diag = b;
      anti = e;
      count = started ? found : null;
    };
    const leave = (): number => {
      stack.leave();
      return found;
    };
    enter();
    if (rr === N) {
      row = null;
      board = { queens, last: 'done', row: null, attacked: [] };
      record.ret = '1';
      found = 1;
      push(
        5,
        `r = ${N} = n: every row holds a queen, ${show(queens.map((q, k) => at(k, q)))}. One full board: return 1`,
        `r = ${N} = n: во всех строках стоит ферзь, ${show(queens.map((q, k) => at(k, q)))}. Одна полная доска: возвращаем 1`,
      );
      return leave();
    }
    row = rr;
    board = { queens, last: 'fr', row: rr, attacked: [] };
    if (full) push(5, `r = ${rr}, not ${N}: row ${rr} still needs a queen`, `r = ${rr}, а не ${N}: строке ${rr} ещё нужен ферзь`);
    started = true;
    count = 0;
    if (full) push(6, `count = 0: no boards found from row ${rr} yet`, `count = 0: досок от строки ${rr} пока нет`);
    if (full) push(7, `Try each column c of row ${rr}, from 0 to ${N - 1}`, `Пробуем каждый столбец c строки ${rr}, от 0 до ${N - 1}`);
    const reasons: Text[] = [];
    const attacked: number[] = [];
    const free: number[] = [];
    const reasonOf: (Text | null)[] = [];
    for (let k = 0; k < N; k++) {
      const t = why(rr, k, a, b, e);
      reasonOf.push(t);
      if (t) {
        reasons.push(t);
        attacked.push(k);
      } else free.push(k);
    }
    const taken = T(reasons.map((t) => t.en).join('; '), reasons.map((t) => t.ru).join('; '));
    const done = (): number => {
      enter();
      row = rr;
      record.ret = String(found);
      push(
        11,
        free.length ? `Row ${rr} has tried every column: return count = ${found}` : `Return count = 0`,
        free.length ? `Строка ${rr} перепробовала все столбцы: возвращаем count = ${found}` : `Возвращаем count = 0`,
      );
      return leave();
    };
    if (!free.length) {
      board = { queens, last: 'fr', row: rr, attacked };
      push(7, `Row ${rr} — ${taken.en}. No column passes the check, the loop calls nothing: this branch found 0 boards`, `Строка ${rr} — ${taken.ru}. Ни один столбец не проходит проверку, цикл ничего не вызывает: эта ветка нашла 0 досок`);
      return done();
    }
    // In a full call, each column up to the first free one is checked on its own step.
    let stepped = 0;
    if (full) {
      const seen: number[] = [];
      for (let k = 0; k < N; k++) {
        c = k;
        const t = reasonOf[k] ?? null;
        if (t) seen.push(k);
        board = { queens, last: 'fr', row: rr, attacked: [...seen] };
        push(
          8,
          t ? `c = ${t.en}: taken, try the next column` : `c = ${k}: ${k} ∉ cols, r - c = ${rr - k} ∉ diag, r + c = ${rr + k} ∉ anti, so ${at(rr, k)} is free`,
          t ? `c = ${t.ru}: занято, пробуем следующий столбец` : `c = ${k}: ${k} ∉ cols, r - c = ${rr - k} ∉ diag, r + c = ${rr + k} ∉ anti, значит, ${at(rr, k)} свободна`,
        );
        stepped = k + 1;
        if (!t) break;
      }
    }
    free.forEach((k, j) => {
      enter();
      c = k;
      row = rr;
      const next = [...queens, k];
      board = { queens: next, last: 'cur', row: rr, attacked: k < stepped ? attacked.filter((x) => x < k) : attacked };
      const a2 = new Set([...a, k]);
      const b2 = new Set([...b, rr - k]);
      const e2 = new Set([...e, rr + k]);
      const go = T(`Queen at ${at(rr, k)}: place(${args(rr + 1, a2, b2, e2)})`, `Ферзь в ${at(rr, k)}: place(${args(rr + 1, a2, b2, e2)})`);
      if (k < stepped) push(9, go.en, go.ru);
      else if (j === 0)
        push(
          9,
          attacked.length ? `Row ${rr} — ${taken.en}. Free: ${and(free, 'and')}. ${go.en}` : `Row ${rr}: the sets are empty, every column is free. ${go.en}`,
          attacked.length ? `Строка ${rr} — ${taken.ru}. Свободны: ${and(free, 'и')}. ${go.ru}` : `Строка ${rr}: множества пусты, свободен любой столбец. ${go.ru}`,
        );
      else
        push(
          9,
          `Back in row ${rr}, with this call's own sets. Next free column: ${k}. ${go.en}`,
          `Снова в строке ${rr}, со своими множествами этого вызова. Следующий свободный столбец: ${k}. ${go.ru}`,
        );
      // Row 0 shows its first column's subtree and skips the rest; below that first call everything is stepped.
      const sub: Mode = rr === 0 ? (j === 0 ? 'full' : 'skip') : 'step';
      const got = place(rr + 1, a2, b2, e2, next, sub);
      stack.back(String(got));
      const before = found;
      found += got;
      enter();
      c = k;
      row = rr;
      board = { queens: next, last: 'cur', row: rr, attacked };
      push(
        9,
        `place returned ${got}: count = ${before} + ${got} = ${found}`,
        `place вернул ${got}: count = ${before} + ${got} = ${found}`,
      );
    });
    return done();
  };

  const root = stack.enter('totalNQueens', String(N));
  push(0, `Count the ways to put ${N} queens on a ${N} × ${N} board so that no two attack each other`, `Считаем, сколькими способами можно поставить ${N} ферзей на доску ${N} × ${N} так, чтобы никто никого не бил`);
  push(1, 'Row 0, nothing taken yet: place(n, 0, {}, {}, {}) counts the boards', 'Строка 0, ничего не занято: place(n, 0, {}, {}, {}) считает доски');
  const total = place(0, new Set(), new Set(), new Set(), [], 'full');
  stack.back(String(total));
  r = null;
  c = null;
  cols = null;
  diag = null;
  anti = null;
  count = null;
  row = null;
  board = { queens: [], last: 'fr', row: null, attacked: [] };
  root.ret = String(total);
  answer = total;
  push(1, `place returned ${total}: every branch that reached r = ${N} added one. Return ${total}`, `place вернул ${total}: каждая ветка, дошедшая до r = ${N}, добавила единицу. Возвращаем ${total}`);
  return f;
}

const S = 28;
const X0 = 24;
const Y0 = 24;
const RX = 186;
const TX = 232;
const TW = 22;

function render(view: View, lang: 'en' | 'ru'): string {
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
  return svg(Y0 + N * (S + 2) + 8, s, `${N} queens on a ${N} × ${N} board`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'n-queens-ii',
  pattern: 'backtracking',
  titleRu: 'Задача о N ферзях II',
  hook: T('Backtrack row by row, checking the column and both diagonals in sets in O(1): O(n!) in all.', 'Ставим ферзя в каждую строку с возвратом, проверяя столбец и диагонали по множествам, — O(n!).'),
  label: T('Row by row', 'Строка за строкой'),
  retold: T(
    `Place n chess queens on an n × n board so that no two share a row, a column or a diagonal, and return how many ways there are. Only the number is needed, not the boards. Our example: n = ${N} has 10 ways.`,
    `Нужно поставить n шахматных ферзей на доску n × n так, чтобы никакие два не стояли в одной строке, столбце или на одной диагонали, и вернуть, сколько всего способов. Нужно только число, доски не нужны. Наш пример: при n = ${N} способов 10.`,
  ),
  example: T(
    `n = ${N}. Watch row 1 right after the queen at (0, 0): (1, 1) has r - c = 0, and 0 is already in diag, so it is on the same diagonal.`,
    `n = ${N}. Смотрите на строку 1 сразу после ферзя в (0, 0): у (1, 1) r - c = 0, а 0 уже есть в diag, значит, это та же диагональ.`,
  ),
  why: {
    en: [
      'Along a ↘ diagonal r and c grow together, so r - c stays the same; along a ↙ diagonal r + c does. A queen puts its column into cols, its r - c into diag and its r + c into anti, so one look into three sets tells whether a cell is attacked.',
      'Each call fills one row with a column no queen above attacks, so a call at r = n has a full valid board and returns 1; every other call returns the sum of what its columns returned, and a row with no free column returns 0 at once.',
      'Each call gets new sets with its queen added, so the caller’s sets stay as they were: going back up removes the queen without any undo.',
    ],
    ru: [
      'Вдоль диагонали ↘ r и c растут вместе, поэтому r - c не меняется; вдоль диагонали ↙ не меняется r + c. Ферзь кладёт свой столбец в cols, своё r - c в diag и своё r + c в anti, поэтому, бьют ли клетку, видно по трём множествам за один взгляд.',
      'Каждый вызов заполняет одну строку столбцом, который не бьёт никто сверху, поэтому вызов с r = n держит полную верную доску и возвращает 1; любой другой вызов возвращает сумму того, что вернули его столбцы, а строка без свободного столбца сразу возвращает 0.',
      'Каждый вызов получает новые множества со своим ферзём, а множества вызывающего остаются прежними: подъём убирает ферзя без всякой отмены.',
    ],
  },
  complexity: T(
    'Time O(n!) at most: row 0 has n columns to try, row 1 at most n − 1, and so on; each check is O(1) with the sets, though copying them costs O(n) per call. Memory O(n²): up to n calls deep, each with sets of up to n numbers.',
    'Время не больше O(n!): в строке 0 можно попробовать n столбцов, в строке 1 не больше n − 1 и так далее; каждая проверка по множествам — O(1), хотя их копия стоит O(n) на вызов. Память O(n²): глубина до n вызовов, у каждого множества до n чисел.',
  ),
  code: [
    'function totalNQueens(n):',
    '    return place(n, 0, {}, {}, {})',
    '',
    'function place(n, r, cols, diag, anti):',
    '    // queens above: c in cols, r-c in diag, r+c in anti',
    '    if r == n: return 1  // a full board',
    '    count = 0',
    '    for c from 0 to n - 1:',
    '        if c ∉ cols and r - c ∉ diag and r + c ∉ anti:',
    '            count = count + place(n, r + 1, cols + c,',
    '                    diag + (r - c), anti + (r + c))',
    '    return count',
  ],
  legend: [
    ['new', T('free cell', 'свободная клетка')],
    ['fr', T('queen above', 'ферзь выше')],
    ['cur', T('queen just placed', 'только что поставленный ферзь')],
    ['alt', T('taken: column or diagonal in a set', 'занято: столбец или диагональ в множестве')],
    ['done', T('full board: one more way', 'полная доска: ещё один способ')],
  ],
  // A stack of columns and three sets undone on the way back, without recursion (MAR-290): loaded only when the reader
  // switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/n-queens-ii.ts') },
  frames,
  render,
  check(fs) {
    // What totalNQueens returned, on the last step's call stack.
    const got = fs.at(-1)?.calls?.stack[0]?.ret;
    const want = bruteForce(N).length;
    return got === String(want) ? { ok: true } : { ok: false, msg: `count ${got}, brute force ${want}` };
  },
};

export default walkthrough;
