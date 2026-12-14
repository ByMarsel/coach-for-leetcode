// 79. Word Search, on our own 3 × 2 board and the word TOTE. Unlike the card, which looks at a neighbour's letter before
// calling, every call here checks its own cell first, so a neighbour marked # turns itself away. That is how the path
// is kept from reading the same T twice. A step off the board is a call too, and it turns itself away the same way.
import { T, array, callStack, cell, svg, text } from '../core.ts';
import type { CellState, Frame, Text, Walkthrough } from '../core.ts';

export const BOARD = ['TE', 'OT', 'TO'];
export const WORD = 'TOTE';
const ROWS = BOARD.length;
const COLS = BOARD[0]?.length ?? 0;
// The four steps in the order of STEPS in the pseudocode: up, down, left, right.
export const DIRS: [number, number, Text][] = [
  [-1, 0, T('up', 'сверху')],
  [1, 0, T('down', 'снизу')],
  [0, -1, T('left', 'слева')],
  [0, 1, T('right', 'справа')],
];

type Cell = [number, number];
type View = { board: string[][]; states: CellState[][]; word: CellState[]; k: number | null; answer: boolean | null };

const at = ([r, c]: Cell): string => `(${r}, ${c})`;
const key = ([r, c]: Cell): string => `${r},${c}`;
const onBoard = ([r, c]: Cell): boolean => r >= 0 && r < ROWS && c >= 0 && c < COLS;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const board = BOARD.map((line) => [...line]);
  const calls: { cell: Cell; k: number; step: [number, number] | null; ok: boolean | null; turned: boolean }[] = [];
  const freed = new Set<string>();
  const found: Cell[] = [];
  let start: Cell | null = null;
  let answer: boolean | null = null;
  const top = (): (typeof calls)[number] | undefined => calls.at(-1);
  const vars = (): [string, string][] => {
    const t = top();
    return [
      ['board', `${ROWS} × ${COLS}`],
      ['word', `"${WORD}"`],
      ['cell', t ? at(t.cell) : start ? at(start) : '–'],
      ['k', t ? String(t.k) : '–'],
      ['step', t?.step ? `(${t.step[0]}, ${t.step[1]})` : '–'],
      ['ok', t?.ok === null || t?.ok === undefined ? '–' : String(t.ok)],
    ];
  };
  const view = (): View => {
    const states: CellState[][] = board.map((line, r) => line.map((ch, c): CellState => (ch === '#' ? 'fr' : freed.has(key([r, c])) ? 'out' : 'new')));
    const mark = ([r, c]: Cell, st: CellState): void => {
      const line = states[r];
      if (line && onBoard([r, c])) line[c] = st;
    };
    const t = top();
    if (t) mark(t.cell, t.turned ? 'alt' : 'cur');
    for (const x of found) mark(x, 'done');
    const k = t?.k ?? null;
    const word = [...WORD].map((_, j): CellState => {
      if (answer) return 'done';
      if (k === null || j > k) return 'new';
      if (j < k) return 'fr';
      return t?.turned ? 'alt' : 'cur';
    });
    return { board: board.map((line) => [...line]), states, word, k: answer ? null : k, answer };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
  };
  const setCell = ([r, c]: Cell, ch: string): void => {
    const line = board[r];
    if (line) line[c] = ch;
  };

  const search = (x: Cell, k: number): boolean => {
    const me = { cell: x, k, step: null as [number, number] | null, ok: null as boolean | null, turned: false };
    calls.push(me);
    const record = stack.enter('found', `board, word, ${at(x)}, ${k}`);
    const ch = board[x[0]]?.[x[1]] ?? '';
    const need = WORD[k] ?? '';
    const leave = (ret: boolean): boolean => {
      calls.pop();
      stack.leave();
      return ret;
    };
    if (!onBoard(x) || ch !== need) {
      me.turned = true;
      const orig = BOARD[x[0]]?.[x[1]] ?? '';
      push(
        10,
        !onBoard(x)
          ? `${at(x)} is off the board: no letter there`
          : ch === '#'
            ? orig === need
              ? `${at(x)} is #. Under the mark is ${orig}, just the letter word[${k}] needs, but the path already used this cell for word[${WORD.indexOf(orig)}]`
              : `${at(x)} is #, already on the path`
            : `${at(x)} holds ${ch}, but word[${k}] is ${need}`,
        !onBoard(x)
          ? `${at(x)} за краем доски: буквы там нет`
          : ch === '#'
            ? orig === need
              ? `В ${at(x)} стоит #. Под пометкой ${orig} — как раз нужная word[${k}] буква, но путь уже взял эту клетку для word[${WORD.indexOf(orig)}]`
              : `В ${at(x)} стоит #, она уже на пути`
            : `В ${at(x)} стоит ${ch}, а word[${k}] — это ${need}`,
      );
      record.ret = 'false';
      push(11, `Return false: word[${k}:] does not start at ${at(x)}`, `Возвращаем false: word[${k}:] не начинается в ${at(x)}`);
      return leave(false);
    }
    push(10, `${at(x)} holds ${ch} = word[${k}]: go on`, `В ${at(x)} стоит ${ch} = word[${k}]: идём дальше`);
    if (k === WORD.length - 1) {
      found.push(x);
      record.ret = 'true';
      push(12, `${ch} is the last letter of ${WORD}: the whole word is spelled, return true`, `${ch} — последняя буква ${WORD}: слово собрано целиком, возвращаем true`);
      return leave(true);
    }
    push(12, `${ch} is not the last letter: k = ${k} < ${WORD.length - 1}`, `${ch} — не последняя буква: k = ${k} < ${WORD.length - 1}`);
    setCell(x, '#');
    freed.delete(key(x));
    push(13, `Mark ${at(x)} with #: while it is on the path, no call can read its ${ch} again`, `Помечаем ${at(x)} знаком #: пока клетка на пути, её ${ch} больше никто не прочтёт`);
    me.ok = false;
    push(14, `ok = false until one step finds word[${k + 1}:]`, `ok = false, пока какой-нибудь шаг не найдёт word[${k + 1}:]`);
    let ok = false;
    for (const [j, [dr, dc, dir]] of DIRS.entries()) {
      const n: Cell = [x[0] + dr, x[1] + dc];
      me.step = [dr, dc];
      push(
        15,
        `${j === 0 ? 'First step' : 'Next step'}: ${dir.en}, (${dr}, ${dc}). cell + step = ${at(n)}`,
        `${j === 0 ? 'Первый шаг' : 'Следующий шаг'}: ${dir.ru}, (${dr}, ${dc}). cell + step = ${at(n)}`,
      );
      push(16, `Ask ${at(n)} for word[${k + 1}:], starting with ${WORD[k + 1]}`, `Спрашиваем ${at(n)} про word[${k + 1}:], начиная с ${WORD[k + 1]}`);
      const got = search(n, k + 1);
      stack.back(String(got));
      if (got) {
        found.unshift(x);
        push(16, `found(…, ${at(n)}, ${k + 1}) is true: the rest of the word starts at ${at(n)}`, `found(…, ${at(n)}, ${k + 1}) вернул true: остаток слова начинается в ${at(n)}`);
        ok = true;
        me.ok = true;
        push(17, 'ok = true', 'ok = true');
        push(18, 'No need to try the other steps: break', 'Остальные шаги пробовать незачем: break');
        break;
      }
      const deadEnd = onBoard(n) && board[n[0]]?.[n[1]] !== '#' && freed.has(key(n));
      const why = deadEnd ? T(`: ${at(n)} was a dead end`, `: ${at(n)} оказалась тупиком`) : T('', '');
      const last = j === DIRS.length - 1;
      push(
        16,
        `found(…, ${at(n)}, ${k + 1}) is false${why.en}${last ? ', and it was the last step: ok stays false' : ''}`,
        `found(…, ${at(n)}, ${k + 1}) вернул false${why.ru}${last ? ', и это был последний шаг: ok остаётся false' : ''}`,
      );
    }
    setCell(x, WORD[k] ?? '');
    if (!ok) freed.add(key(x));
    push(
      19,
      ok ? `Put ${WORD[k]} back in ${at(x)}: the board is left as it was` : `Dead end: put ${WORD[k]} back in ${at(x)}, so other paths may use it`,
      ok ? `Возвращаем ${WORD[k]} в ${at(x)}: доска остаётся прежней` : `Тупик: возвращаем ${WORD[k]} в ${at(x)}, чтобы её могли взять другие пути`,
    );
    record.ret = String(ok);
    push(20, `Return ok = ${ok}`, `Возвращаем ok = ${ok}`);
    return leave(ok);
  };

  const root = stack.enter('exist', `board, "${WORD}"`);
  push(2, `Can ${WORD} be read along a path of touching cells, each cell used once? STEPS are the moves up, down, left and right`, `Можно ли прочитать ${WORD} по пути из соседних клеток, беря каждую клетку один раз? STEPS — ходы вверх, вниз, влево и вправо`);
  start = [0, 0];
  push(3, 'Try every cell as the start of the word, from (0, 0)', 'Пробуем каждую клетку как начало слова, начиная с (0, 0)');
  push(4, `found(board, word, ${at(start)}, 0): does the word start here?`, `found(board, word, ${at(start)}, 0): начинается ли слово здесь?`);
  let ok = false;
  for (let r = 0; r < ROWS && !ok; r++)
    for (let c = 0; c < COLS && !ok; c++) {
      start = [r, c];
      ok = search(start, 0);
      stack.back(String(ok));
      if (!ok) push(4, `found(…, ${at(start)}, 0) is false: try the next cell`, `found(…, ${at(start)}, 0) вернул false: пробуем следующую клетку`);
    }
  if (!ok) {
    answer = false;
    root.ret = 'false';
    push(6, `No start works: return false`, `Ни одно начало не подошло: возвращаем false`);
    return f;
  }
  push(4, `found(…, ${at(start ?? [0, 0])}, 0) is true`, `found(…, ${at(start ?? [0, 0])}, 0) вернул true`);
  answer = true;
  root.ret = 'true';
  push(5, `Return true: ${WORD} runs along ${found.map(at).join(' → ')}`, `Возвращаем true: ${WORD} читается по ${found.map(at).join(' → ')}`);
  return f;
}

const CW = 40;
const GAP = 4;
const GX = 34;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CW + GAP);

function render(view: View, lang: 'en' | 'ru'): string {
  let s = '';
  for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 11, c, 'ts');
  for (let r = 0; r < ROWS; r++) s += text(GX - 11, Y(r) + CW / 2, r, 'ts');
  view.states.forEach((line, r) => line.forEach((st, c) => (s += cell(X(c), Y(r), CW, CW, st, view.board[r]?.[c]))));
  s += text(160, 18, lang === 'ru' ? 'слово' : 'word', 'th', 'start');
  s += array({ values: [...WORD], states: view.word, y: 52, w: 32, gap: 6, x0: 160, ptrs: [[view.k, 'k']] }).svg;
  if (view.answer !== null) s += text(160, 124, `exist = ${view.answer}`, 'th', 'start');
  return svg(Y(ROWS) + 4, s, `${WORD} on the board ${BOARD.join(' / ')}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'word-search',
  pattern: 'backtracking',
  titleRu: 'Поиск слова',
  hook: T('Backtrack from each cell, marking the path with # and restoring letters on return: O(m × n × 3ᴸ).', 'Перебор с возвратом из каждой клетки: путь помечаем #, на возврате букву восстанавливаем — O(m × n × 3ᴸ).'),
  retold: T(
    `You get a board of letters and a word. Say whether the word can be read along a path of cells, each next cell touching the one before it up, down, left or right, with no cell used twice. Our example: the board ${BOARD.join(' / ')} and the word ${WORD} → true.`,
    `Дана доска с буквами и слово. Нужно сказать, можно ли прочитать слово по пути из клеток, где каждая следующая клетка соседствует с предыдущей сверху, снизу, слева или справа, а ни одна клетка не берётся дважды. Наш пример: доска ${BOARD.join(' / ')} и слово ${WORD} → true.`,
  ),
  example: T(
    `the board ${BOARD.join(' / ')} (rows top to bottom) and ${WORD}. Watch (0, 0) when the path asks it for the second T: it holds T, but it is marked #, because the path started there.`,
    `доска ${BOARD.join(' / ')} (строки сверху вниз) и ${WORD}. Смотрите на (0, 0), когда путь просит у неё вторую T: там стоит T, но клетка помечена #, ведь путь начался в ней.`,
  ),
  why: {
    en: [
      'A call answers one question: can word[k:] be read starting at this cell? Its own letter must match, and then one neighbour must answer yes for word[k + 1:], so a true at the top means a real path.',
      'While a cell is on the path it holds #, which matches no letter, so a call that comes back to it turns itself away: no cell is read twice.',
      'Every call puts its letter back before it returns, so a dead end leaves the board as it found it and the cell is free for other paths.',
    ],
    ru: [
      'Вызов отвечает на один вопрос: можно ли прочитать word[k:], начиная с этой клетки? Его буква должна совпасть, а потом кто-то из соседей должен ответить «да» про word[k + 1:], поэтому true наверху означает настоящий путь.',
      'Пока клетка на пути, в ней стоит #, который не совпадает ни с одной буквой, поэтому вызов, вернувшийся в неё, сам себе отказывает: ни одна клетка не читается дважды.',
      'Каждый вызов возвращает свою букву на место перед возвратом, поэтому тупик оставляет доску такой, какой её застал, и клетка свободна для других путей.',
    ],
  },
  complexity: T(
    'Time O(m × n × 3ᴸ), where L is the length of the word: each of the m × n cells may start a path, and after the first step each cell has at most 3 neighbours that are not the one it came from. Memory O(L): the call stack is at most L deep, and the marks live on the board itself.',
    'Время O(m × n × 3ᴸ), где L — длина слова: путь может начаться в любой из m × n клеток, а после первого шага у клетки не больше 3 соседей, кроме той, откуда пришли. Память O(L): стек вызовов не глубже L, а пометки живут на самой доске.',
  ),
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/word-search.ts') },
  code: [
    'STEPS = [(-1, 0), (1, 0), (0, -1), (0, 1)]  // ↑ ↓ ← →',
    '',
    'function exist(board, word):',
    '    for each cell of board:',
    '        if found(board, word, cell, 0):',
    '            return true',
    '    return false',
    '',
    'function found(board, word, cell, k):',
    '    // can word[k:] be read starting at cell?',
    '    if cell is off the board or board[cell] != word[k]:',
    '        return false',
    '    if k == len(word) - 1: return true',
    "    board[cell] = '#'  // in use: no second visit",
    '    ok = false',
    '    for step in STEPS:',
    '        if found(board, word, cell + step, k + 1):',
    '            ok = true',
    '            break',
    '    board[cell] = word[k]  // free it for other paths',
    '    return ok',
  ],
  legend: [
    ['new', T('free cell', 'свободная клетка')],
    ['fr', T('on the path, marked #', 'на пути, помечена #')],
    ['cur', T("this call's cell, letter matches", 'клетка этого вызова, буква совпала')],
    ['alt', T('turned away: wrong letter or #', 'отказ: не та буква или #')],
    ['out', T('dead end, letter put back', 'тупик, буква возвращена')],
    ['done', T('the path found', 'найденный путь')],
  ],
  frames,
  render,
  check(fs) {
    // Brute force: every sequence of distinct cells, kept when neighbours touch and the letters spell the word.
    const cells: Cell[] = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push([r, c]);
    const paths = (len: number): Cell[][] =>
      len === 0 ? [[]] : paths(len - 1).flatMap((p) => cells.filter((x) => !p.some((y) => key(y) === key(x))).map((x) => [...p, x]));
    const touch = ([a, b]: Cell, [c, d]: Cell): boolean => Math.abs(a - c) + Math.abs(b - d) === 1;
    const want = paths(WORD.length).some(
      (p) => p.every(([r, c], j) => BOARD[r]?.[c] === WORD[j]) && p.every((x, j) => j === 0 || touch(p[j - 1] ?? x, x)),
    );
    const got = fs.at(-1)?.view.answer;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
