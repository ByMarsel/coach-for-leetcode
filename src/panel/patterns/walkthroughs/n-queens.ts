// 51. N-Queens, on our own 5 × 5 board. A call fills one row: it tries each column no queen above attacks and hands a
// new, longer list to the next row, so going back up needs no undo. A row with no free column is a dead end. The first
// two rows step into safe to show how a column is checked; later rows show only the columns where safe holds.
import { T, callStack, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { at, attackOf, bruteForce, drawBoard, freeColumns, miniBoard } from './queens-board.ts';
import type { Board } from './queens-board.ts';

const N = 5;
type View = { board: Board; results: number[][] };

const list = (q: readonly number[]): string => show([...q]);
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((q) => list(q)).join(', ')}]` : show(null));
const and = (xs: readonly unknown[], word: string): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`);
// toBoard of the pseudocode: row r is dots with a Q in column queens[r].
const toBoard = (q: readonly number[]): string => `[${q.map((c) => `"${'.'.repeat(c)}Q${'.'.repeat(N - 1 - c)}"`).join(', ')}]`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const saved: number[][] = [];
  let results: number[][] | null = null;
  // The call running this step: its list of queens and the column it is trying; r and i live only in safe.
  let queens: number[] | null = null;
  let c: number | null = null;
  let r: number | null = null;
  let i: number | null = null;
  let board: Board = { queens: [], last: 'fr', row: null, attacked: [] };
  let deadEnds = 0;
  // The first two calls of place (rows 0 and 1) step into safe for each column up to the first free one;
  // after that a step shows only the free column it places a queen in.
  let placeCalls = 0;
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['queens', show(queens)],
        ['c', show(c)],
        ['r', show(r)],
        ['i', show(i)],
        ['results', showResults(results)],
      ],
      cap: T(en, ru),
      view: { board: { ...board, queens: [...board.queens], attacked: [...board.attacked] }, results: saved.map((q) => [...q]) },
      calls: stack.snapshot(),
    });
  };

  // safe(queens, col), every line of it: is column col of the next row free?
  const safe = (q: number[], col: number, attacked: number[]): boolean => {
    const record = stack.enter('safe', `${list(q)}, ${col}`);
    const row = q.length;
    queens = q;
    c = col;
    r = row;
    i = null;
    board = { queens: q, last: 'fr', row, attacked };
    const done = (ok: boolean): boolean => {
      stack.leave();
      r = null;
      i = null;
      return ok;
    };
    push(15, `r = len(queens) = ${row}: the next queen goes to row ${row}`, `r = len(queens) = ${row}: следующий ферзь встаёт в строку ${row}`);
    if (row === 0) push(16, 'No queen above: the loop does not run', 'Выше ферзей нет: цикл не выполняется');
    for (const [k, qc] of q.entries()) {
      i = k;
      push(16, `i = ${k}: the queen of row ${k} stands at ${at(k, qc)}`, `i = ${k}: ферзь строки ${k} стоит в ${at(k, qc)}`);
      const same = qc === col;
      const diag = Math.abs(qc - col) === row - k;
      push(
        17,
        same
          ? `queens[${k}] = ${qc} = c: the same column`
          : diag
            ? `|queens[${k}] - c| = |${qc} - ${col}| = ${row} - ${k}: the columns differ as much as the rows, so ${at(row, col)} is on its diagonal`
            : `queens[${k}] = ${qc} ≠ ${col}, and |${qc} - ${col}| = ${Math.abs(qc - col)} ≠ ${row} - ${k}: no attack`,
        same
          ? `queens[${k}] = ${qc} = c: тот же столбец`
          : diag
            ? `|queens[${k}] - c| = |${qc} - ${col}| = ${row} - ${k}: столбцы различаются на столько же, на сколько строки, поэтому ${at(row, col)} на его диагонали`
            : `queens[${k}] = ${qc} ≠ ${col}, и |${qc} - ${col}| = ${Math.abs(qc - col)} ≠ ${row} - ${k}: удара нет`,
      );
      if (same || diag) {
        record.ret = 'false';
        push(18, `Return false: the queen at ${at(k, qc)} attacks ${at(row, col)}`, `Возвращаем false: ферзь в ${at(k, qc)} бьёт ${at(row, col)}`);
        return done(false);
      }
    }
    record.ret = 'true';
    push(19, `No queen above attacks ${at(row, col)}: return true`, `Никто сверху не бьёт ${at(row, col)}: возвращаем true`);
    return done(true);
  };

  const place = (q: number[]): void => {
    const record = stack.enter('place', `${N}, ${list(q)}, results`);
    const full = ++placeCalls <= 2;
    queens = q;
    c = null;
    const row = q.length;
    if (row === N) {
      board = { queens: q, last: 'done', row: null, attacked: [] };
      push(7, `All ${N} rows hold a queen: ${list(q)}, and none attacks another`, `Во всех ${N} строках стоит ферзь: ${list(q)}, и никто никого не бьёт`);
      saved.push([...q]);
      record.saved = true;
      push(8, `Save it: arrangement ${saved.length} of the board`, `Сохраняем: расстановка № ${saved.length}`);
      if (saved.length === 1)
        push(9, 'Go back up: the list stays in results, and the rows above try their next columns', 'Поднимаемся: список остаётся в results, а строки выше пробуют следующие столбцы');
      stack.leave();
      return;
    }
    const attacked = Array.from({ length: N }, (_, k) => k).filter((k) => attackOf(q, k) !== null);
    const why = attacked.map((k) => attackOf(q, k) ?? T('', ''));
    const reasons = T(why.map((t) => t.en).join('; '), why.map((t) => t.ru).join('; '));
    const free = freeColumns(q, N);
    if (full) {
      board = { queens: q, last: 'fr', row, attacked: [] };
      push(7, `len(queens) = ${row}, not ${N}: row ${row} still needs a queen`, `len(queens) = ${row}, а не ${N}: строке ${row} ещё нужен ферзь`);
      push(10, `Try each column c of row ${row}, from 0 to ${N - 1}`, `Пробуем каждый столбец c строки ${row}, от 0 до ${N - 1}`);
    }
    if (!free.length) {
      deadEnds++;
      board = { queens: q, last: 'fr', row, attacked };
      const first = deadEnds === 1;
      push(
        10,
        `Row ${row}, attacked — ${reasons.en}. safe is false for every c, so the loop places nothing: ${first ? `${list(q)} leads nowhere, so ` : ''}back up`,
        `Строка ${row}, под боем — ${reasons.ru}. safe ложно для каждого c, цикл никого не ставит: ${first ? `${list(q)} никуда не ведёт, поэтому ` : ''}поднимаемся`,
      );
      stack.leave();
      return;
    }
    // In a full call, the columns up to the first free one are checked step by step inside safe.
    let stepped = 0;
    if (full) {
      const seen: number[] = [];
      for (let col = 0; col < N; col++) {
        queens = q;
        c = col;
        board = { queens: q, last: 'fr', row, attacked: [...seen] };
        push(11, `Is ${at(row, col)} free? Ask safe(${list(q)}, ${col})`, `Свободна ли ${at(row, col)}? Спрашиваем safe(${list(q)}, ${col})`);
        const ok = safe(q, col, [...seen]);
        stack.back(String(ok));
        queens = q;
        c = col;
        if (!ok) seen.push(col);
        board = { queens: q, last: 'fr', row, attacked: [...seen] };
        push(
          11,
          ok ? `safe is true: ${at(row, col)} is free` : `safe is false: try the next column`,
          ok ? `safe вернул true: ${at(row, col)} свободна` : `safe вернул false: пробуем следующий столбец`,
        );
        stepped = col + 1;
        if (ok) break;
      }
    }
    free.forEach((col, j) => {
      queens = q;
      c = col;
      const next = [...q, col];
      board = { queens: next, last: 'cur', row, attacked: col < stepped ? attacked.filter((k) => k < col) : attacked };
      const go = T(`Queen at ${at(row, col)}: place(n, ${list(next)}, results)`, `Ферзь в ${at(row, col)}: place(n, ${list(next)}, results)`);
      if (col < stepped) push(12, go.en, go.ru);
      else if (j === 0)
        push(
          12,
          row === 0
            ? `Row 0: no queen above, every column is safe. ${go.en}`
            : `Row ${row}, attacked — ${reasons.en}. safe is true for ${and(free, 'and')}. ${go.en}`,
          row === 0
            ? `Строка 0: выше ферзей нет, безопасен любой столбец. ${go.ru}`
            : `Строка ${row}, под боем — ${reasons.ru}. safe истинно для ${and(free, 'и')}. ${go.ru}`,
        );
      else
        push(
          12,
          `Back in row ${row}: the queen at ${at(row, free[j - 1] ?? 0)} is gone with the list it was in. Next column where safe is true: ${col}. ${go.en}`,
          `Снова в строке ${row}: ферзь в ${at(row, free[j - 1] ?? 0)} ушёл вместе со своим списком. Следующий столбец, где safe истинно: ${col}. ${go.ru}`,
        );
      place(next);
    });
    stack.leave();
  };

  const root = stack.enter('solveNQueens', String(N));
  push(0, `Put ${N} queens on a ${N} × ${N} board so that no two attack each other, in every possible way`, `Ставим ${N} ферзей на доску ${N} × ${N} так, чтобы никто никого не бил, всеми способами`);
  results = saved;
  push(1, 'No arrangements found yet', 'Расстановок пока нет');
  board = { queens: [], last: 'fr', row: null, attacked: [] };
  push(2, 'Start with an empty board: place(n, [], results) fills row 0', 'Начинаем с пустой доски: place(n, [], results) заполняет строку 0');
  place([]);
  queens = null;
  c = null;
  board = { queens: [], last: 'fr', row: null, attacked: [] };
  root.ret = `[${saved.map(toBoard).join(', ')}]`;
  push(
    3,
    `toBoard draws each of the ${saved.length} arrangements as rows of dots with a Q; return the boards. ${deadEnds} branches ended in a row with no safe column`,
    `toBoard рисует каждую из ${saved.length} расстановок строками из точек с Q; возвращаем доски. ${deadEnds} ветки упёрлись в строку без безопасного столбца`,
  );
  return f;
}

const S = 28;
const X0 = 24;
const Y0 = 24;
const RX = 190;
const MINI = 6;

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawBoard(N, view.board, X0, Y0, S);
  s += text(RX, 14, lang === 'ru' ? 'результаты' : 'results', 'th', 'start');
  if (!view.results.length) s += text(RX, 40, '—', 'ts', 'start');
  view.results.forEach((q, k) => (s += miniBoard(N, q, RX + (k % 5) * 34, 30 + Math.floor(k / 5) * 38, MINI)));
  return svg(Y0 + N * (S + 2) + 8, s, `${N} queens on a ${N} × ${N} board`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'n-queens',
  pattern: 'backtracking',
  titleRu: 'Задача о N ферзях',
  hook: T('Place one queen per row only where none above attacks it, and backtrack on dead rows: O(n!).', 'Ставим по ферзю в строку только на неатакованные клетки и откатываемся в тупике — O(n!).'),
  label: T('Row by row', 'Строка за строкой'),
  retold: T(
    `Place n chess queens on an n × n board so that no two share a row, a column or a diagonal. Return every such board, drawn with Q for a queen and a dot for an empty cell. Our example: n = ${N} has 10 boards.`,
    `Нужно поставить n шахматных ферзей на доску n × n так, чтобы никакие два не стояли в одной строке, столбце или на одной диагонали. Вернуть все такие доски, нарисованные Q на месте ферзя и точкой на пустой клетке. Наш пример: при n = ${N} таких досок 10.`,
  ),
  example: T(
    `n = ${N}. Watch [0, 4, 1]: every column of row 3 is attacked, so the branch dies there and row 2 has nothing else to try.`,
    `n = ${N}. Смотрите на [0, 4, 1]: в строке 3 все столбцы под боем, ветка там обрывается, а строке 2 больше нечего пробовать.`,
  ),
  why: {
    en: [
      'Each row holds exactly one queen, so a call only chooses a column for the next row, and two queens can never share a row.',
      'A queen goes only where no queen above attacks it, so every full board is valid, and a branch dies as soon as a row has no free column instead of after all n queens are placed.',
      'The call gets a new list, queens + [c], so when it returns the caller still has its own list: going back up undoes the queen by itself.',
    ],
    ru: [
      'В каждой строке ровно один ферзь, поэтому вызов выбирает только столбец для следующей строки, и два ферзя не окажутся в одной строке.',
      'Ферзь встаёт только туда, где его не бьёт никто сверху, поэтому каждая полная доска верна, а ветка обрывается, как только в строке нет свободного столбца, а не после расстановки всех n ферзей.',
      'Вызов получает новый список, queens + [c], поэтому, когда он возвращается, у вызывающего остаётся свой список: подъём сам отменяет ферзя.',
    ],
  },
  complexity: T(
    'Time O(n!) at most: row 0 has n columns to try, row 1 at most n − 1, and so on, and each check looks at up to n queens above; cut branches make it much less in practice. Memory O(n²) besides the answer: up to n calls deep, each with its list of up to n queens.',
    'Время не больше O(n!): в строке 0 можно попробовать n столбцов, в строке 1 не больше n − 1 и так далее, а каждая проверка смотрит до n ферзей сверху; отрезанные ветки на деле дают гораздо меньше. Память O(n²) помимо ответа: глубина до n вызовов, у каждого свой список до n ферзей.',
  ),
  code: [
    'function solveNQueens(n):',
    '    results = []',
    '    place(n, [], results)',
    '    return [toBoard(n, queens) for queens in results]',
    '',
    'function place(n, queens, results):',
    '    // queens[r]: the column of the queen in row r',
    '    if len(queens) == n:',
    '        results.add(queens)',
    '        return',
    '    for c from 0 to n - 1:',
    '        if safe(queens, c):',
    '            place(n, queens + [c], results)  // new list',
    '',
    'function safe(queens, c):  // c free for the next queen?',
    '    r = len(queens)  // the row of the next queen',
    '    for i from 0 to r - 1:  // queen i: (i, queens[i])',
    '        if queens[i] == c or abs(queens[i] - c) == r - i:',
    '            return false  // same column or diagonal',
    '    return true',
    '',
    'function toBoard(n, queens):  // row r: Q at queens[r]',
    '    return ["." * c + "Q" + "." * (n-1-c) for c in queens]',
  ],
  legend: [
    ['new', T('free cell', 'свободная клетка')],
    ['fr', T('queen above, in the list', 'ферзь выше, в списке')],
    ['cur', T('queen just placed', 'только что поставленный ферзь')],
    ['alt', T('attacked cell of this row', 'клетка этой строки под боем')],
    ['done', T('full board, saved', 'полная доска, сохранена')],
  ],
  // A stack of columns, one per row, without recursion (MAR-290): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/n-queens.ts') },
  frames,
  render,
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    const want = bruteForce(N);
    const key = (all: readonly number[][]): string => all.map((q) => q.join('')).sort().join('|');
    return got.length === want.length && key(got) === key(want) ? { ok: true } : { ok: false, msg: `results ${shown}` };
  },
};

export default walkthrough;
