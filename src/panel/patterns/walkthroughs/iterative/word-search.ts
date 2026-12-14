// 79. Word Search without recursion (MAR-289), on the same 3 × 2 board and word TOTE as the recursive walkthrough. The
// path itself is the stack: each entry is a cell and the next of the four steps to try from it. Taking the last entry
// off and putting it back with the step after is one turn of the recursion's loop; an entry with all four steps tried is
// a dead end, taken off for good, and its letter goes back on the board.
import { T, array, cell, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { BOARD, DIRS, WORD } from '../word-search.ts';

const ROWS = BOARD.length;
const COLS = BOARD[0]?.length ?? 0;
const ARROWS = ['↑', '↓', '←', '→'];
// The steps by name, in the order of STEPS.
const NAMES = [T('up', 'вверх'), T('down', 'вниз'), T('left', 'влево'), T('right', 'вправо')];

type Cell = [number, number];
// An entry of the path: its cell and the next step to try from it (4: all tried).
type Entry = { cell: Cell; s: number };
type View = {
  board: string[][];
  states: CellState[][];
  word: CellState[];
  path: { cell: Cell; s: number; letter: string }[];
  // The path's entry this step works on, by index, if any.
  top: number | null;
  k: number | null;
  answer: boolean | null;
};

const at = ([r, c]: Cell): string => `(${r}, ${c})`;
const key = ([r, c]: Cell): string => `${r},${c}`;
const onBoard = ([r, c]: Cell): boolean => r >= 0 && r < ROWS && c >= 0 && c < COLS;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const board = BOARD.map((line) => [...line]);
  const freed = new Set<string>();
  let path: Entry[] | null = null;
  let start: Cell | null = null;
  let cur: Entry | null = null;
  let nxt: Cell | null = null;
  // The cell nxt points at turned out wrong (letter or #), or right.
  let fits: boolean | null = null;
  let top: number | null = null;
  let answer: boolean | null = null;
  const vars = (): [string, string][] => [
    ['board', `${ROWS} × ${COLS}`],
    ['word', `"${WORD}"`],
    ['cell', start ? at(start) : '–'],
    ['path', path ? `[${path.map((e) => `(${at(e.cell)}, ${e.s})`).join(', ')}]` : '–'],
    ['cur', cur ? at(cur.cell) : '–'],
    ['s', cur ? String(cur.s) : '–'],
    ['nxt', nxt ? at(nxt) : '–'],
  ];
  const view = (): View => {
    const p = path ?? [];
    const states: CellState[][] = board.map((line, r) => line.map((ch, c): CellState => (ch === '#' ? 'fr' : freed.has(key([r, c])) ? 'out' : 'new')));
    const mark = ([r, c]: Cell, st: CellState): void => {
      const line = states[r];
      if (line && onBoard([r, c])) line[c] = st;
    };
    if (answer) for (const e of p) mark(e.cell, 'done');
    else {
      const t = top === null ? undefined : p[top];
      if (t) mark(t.cell, 'cur');
      // A dead end just taken off: still marked # until its letter goes back.
      else if (cur && board[cur.cell[0]]?.[cur.cell[1]] === '#') mark(cur.cell, 'cur');
      if (nxt && fits !== null) mark(nxt, fits ? 'cur' : 'alt');
    }
    const k = answer || !path ? null : p.length;
    const word = [...WORD].map((_, j): CellState => {
      if (answer) return 'done';
      if (k === null || j > k) return 'new';
      if (j < k) return 'fr';
      return fits === false ? 'alt' : fits ? 'cur' : 'new';
    });
    return {
      board: board.map((line) => [...line]),
      states,
      word,
      path: p.map((e) => ({ cell: [...e.cell] as Cell, s: e.s, letter: BOARD[e.cell[0]]?.[e.cell[1]] ?? '' })),
      top,
      k,
      answer,
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };
  const setCell = ([r, c]: Cell, ch: string): void => {
    const line = board[r];
    if (line) line[c] = ch;
  };

  push(
    2,
    `Can ${WORD} be read along a path of touching cells, each cell used once? STEPS are the moves up, down, left and right`,
    `Можно ли прочитать ${WORD} по пути из соседних клеток, беря каждую клетку один раз? STEPS — ходы вверх, вниз, влево и вправо`,
  );
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      start = [r, c];
      const ch = BOARD[r]?.[c] ?? '';
      if (r === 0 && c === 0) push(3, 'Try every cell as the start of the word, from (0, 0)', 'Пробуем каждую клетку как начало слова, начиная с (0, 0)');
      if (ch !== WORD[0]) {
        push(4, `${at(start)} holds ${ch}, not ${WORD[0]}: next cell`, `В ${at(start)} стоит ${ch}, а не ${WORD[0]}: следующая клетка`);
        continue;
      }
      push(4, `${at(start)} holds ${ch} = word[0]: the word may start here`, `В ${at(start)} стоит ${ch} = word[0]: слово может начаться здесь`);
      setCell(start, '#');
      push(5, `Mark ${at(start)} with #: while it is on the path, no step can read its ${ch} again`, `Помечаем ${at(start)} знаком #: пока клетка на пути, её ${ch} больше никто не прочтёт`);
      path = [{ cell: start, s: 0 }];
      top = 0;
      push(
        6,
        `The path is the stack: ${at(start)} with s = 0, the first step to try from it`,
        `Путь — это и есть стек: ${at(start)} с s = 0, первым шагом, который из неё пробовать`,
      );
      let first = true;
      while (path.length) {
        top = null;
        cur = null;
        nxt = null;
        fits = null;
        if (path.length === WORD.length) {
          top = null;
          answer = true;
          push(8, `The path has ${path.length} cells, one per letter of ${WORD}: the whole word is read`, `В пути ${path.length} клетки, по одной на букву ${WORD}: слово прочитано целиком`);
          // The board goes back as it was: every cell of the path gets its letter instead of #.
          for (const [k, e] of path.entries()) {
            setCell(e.cell, WORD[k] ?? '');
            push(
              10,
              k === 0
                ? `Before returning, put the letters back: ${WORD[k]} in ${at(e.cell)}, so the board is left as it was found`
                : `${WORD[k]} back in ${at(e.cell)}`,
              k === 0
                ? `Перед ответом кладём буквы на место: ${WORD[k]} в ${at(e.cell)}, чтобы доска осталась такой, какой была`
                : `${WORD[k]} обратно в ${at(e.cell)}`,
            );
          }
          push(
            11,
            `Return true: ${WORD} runs along ${path.map((e) => at(e.cell)).join(' → ')}`,
            `Возвращаем true: ${WORD} читается по ${path.map((e) => at(e.cell)).join(' → ')}`,
          );
          return f;
        }
        if (first)
          push(
            8,
            `The path has ${path.length} of ${WORD.length} letters: go on`,
            `В пути ${path.length} из ${WORD.length} букв: продолжаем`,
          );
        const e = path.pop();
        if (!e) break;
        cur = { cell: e.cell, s: e.s };
        const letter = BOARD[e.cell[0]]?.[e.cell[1]] ?? '';
        if (e.s === DIRS.length) {
          push(
            13,
            `Take ${at(e.cell)} off: s = 4, every step from it is tried. A dead end`,
            `Снимаем ${at(e.cell)}: s = 4, все шаги из неё испробованы. Тупик`,
          );
          setCell(e.cell, WORD[path.length] ?? '');
          freed.add(key(e.cell));
          push(
            14,
            `Put ${letter} back in ${at(e.cell)}: it is word[${path.length}] and free for other paths. Back to ${at(path.at(-1)?.cell ?? e.cell)}`,
            `Возвращаем ${letter} в ${at(e.cell)}: это word[${path.length}], клетка свободна для других путей. Назад к ${at(path.at(-1)?.cell ?? e.cell)}`,
          );
          continue;
        }
        if (first)
          push(
            12,
            `Take the last entry off: ${at(e.cell)}, the step to try is s = ${e.s}`,
            `Снимаем последнюю запись: ${at(e.cell)}, пробовать шаг s = ${e.s}`,
          );
        path.push({ cell: e.cell, s: e.s + 1 });
        top = path.length - 1;
        if (first)
          push(
            16,
            `Put it back with s = ${e.s + 1}: when the path comes back to ${at(e.cell)}, it goes on with the next step`,
            `Кладём обратно с s = ${e.s + 1}: когда путь вернётся к ${at(e.cell)}, он продолжит со следующего шага`,
          );
        first = false;
        const [dr, dc] = DIRS[e.s] ?? [0, 0];
        const dir = NAMES[e.s] ?? T('', '');
        const n: Cell = [e.cell[0] + dr, e.cell[1] + dc];
        nxt = n;
        push(
          17,
          `From ${at(e.cell)} step ${ARROWS[e.s]} ${dir.en} (s = ${e.s}): nxt = ${at(n)}. ${at(e.cell)} stays on the path with s = ${e.s + 1}`,
          `Из ${at(e.cell)} шаг ${ARROWS[e.s]} ${dir.ru} (s = ${e.s}): nxt = ${at(n)}. ${at(e.cell)} остаётся на пути с s = ${e.s + 1}`,
        );
        const k = path.length;
        const need = WORD[k] ?? '';
        const ch = board[n[0]]?.[n[1]] ?? '';
        fits = onBoard(n) && ch === need;
        if (!fits) {
          const orig = BOARD[n[0]]?.[n[1]] ?? '';
          push(
            onBoard(n) ? 19 : 18,
            !onBoard(n)
              ? `${at(n)} is off the board: no letter there`
              : ch === '#'
                ? orig === need
                  ? `${at(n)} is #. Under the mark is ${orig}, just the letter word[${k}] needs, but the path already used this cell for word[${WORD.indexOf(orig)}]`
                  : `${at(n)} is #, already on the path`
                : `${at(n)} holds ${ch}, but word[${k}] is ${need}`,
            !onBoard(n)
              ? `${at(n)} за краем доски: буквы там нет`
              : ch === '#'
                ? orig === need
                  ? `В ${at(n)} стоит #. Под пометкой ${orig} — как раз нужная word[${k}] буква, но путь уже взял эту клетку для word[${WORD.indexOf(orig)}]`
                  : `В ${at(n)} стоит #, она уже на пути`
                : `В ${at(n)} стоит ${ch}, а word[${k}] — это ${need}`,
          );
          continue;
        }
        push(19, `${at(n)} holds ${ch} = word[${k}]: it goes on the path`, `В ${at(n)} стоит ${ch} = word[${k}]: она идёт в путь`);
        setCell(n, '#');
        freed.delete(key(n));
        push(20, `Mark ${at(n)} with #`, `Помечаем ${at(n)} знаком #`);
        path.push({ cell: n, s: 0 });
        top = path.length - 1;
        nxt = null;
        fits = null;
        push(
          21,
          WORD[k + 1]
            ? `Add ${at(n)} with s = 0: next turn tries the steps from it, looking for word[${k + 1}] = ${WORD[k + 1]}`
            : `Add ${at(n)} with s = 0: it holds the last letter, ${need}`,
          WORD[k + 1]
            ? `Добавляем ${at(n)} с s = 0: на следующем обороте пробуем шаги из неё, ищем word[${k + 1}] = ${WORD[k + 1]}`
            : `Добавляем ${at(n)} с s = 0: в ней последняя буква, ${need}`,
        );
      }
      path = null;
      top = null;
      cur = null;
      nxt = null;
      fits = null;
      push(7, `The path is empty: the word does not start at ${at(start)}`, `Путь опустел: слово не начинается в ${at(start)}`);
    }
  answer = false;
  push(22, 'No start works: return false', 'Ни одно начало не подошло: возвращаем false');
  return f;
}

const CW = 40;
const GAP = 4;
const GX = 34;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CW + GAP);
const PATH_Y = Y(ROWS) + 22;
const PATH_X = 8;
const PATH_W = 80;
const ROW_Y = PATH_Y + 34;

function render(view: View, lang: ContentLang): string {
  let s = '';
  for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 11, c, 'ts');
  for (let r = 0; r < ROWS; r++) s += text(GX - 11, Y(r) + CW / 2, r, 'ts');
  view.states.forEach((line, r) => line.forEach((st, c) => (s += cell(X(c), Y(r), CW, CW, st, view.board[r]?.[c]))));
  s += text(160, 18, lang === 'ru' ? 'слово' : 'word', 'th', 'start');
  s += array({ values: [...WORD], states: view.word, y: 52, w: 32, gap: 6, x0: 160, ptrs: [[view.k, 'len(path)']] }).svg;
  if (view.answer !== null) s += text(160, 124, `exist = ${view.answer}`, 'th', 'start');
  // The path, its last entry on the right: each cell with its letter, and the step it tries next over it.
  s += text(8, PATH_Y, lang === 'ru' ? 'путь' : 'path', 'th', 'start');
  s += text(352, PATH_Y, lang === 'ru' ? 'верх справа' : 'top: right', 'ts', 'end');
  if (!view.path.length) s += text(PATH_X, ROW_Y + 14, '—', 'ts', 'start');
  view.path.forEach((e, k) => {
    const x = PATH_X + k * (PATH_W + 6);
    s += text(x + PATH_W / 2, ROW_Y - 9, `s = ${e.s}${ARROWS[e.s] ? ` ${ARROWS[e.s]}` : ''}`, 'ts');
    s += cell(x, ROW_Y, PATH_W, 28, view.answer ? 'done' : k === view.top ? 'cur' : 'fr', `${e.letter} ${at(e.cell)}`);
  });
  return svg(ROW_Y + 36, s, `${WORD} on the board ${BOARD.join(' / ')} without recursion`);
}

const alt: AltRun<View> = {
  example: T(
    `the board ${BOARD.join(' / ')} and ${WORD} without recursion: the path is a stack of cells, each with the next step to try from it.`,
    `доска ${BOARD.join(' / ')} и ${WORD} без рекурсии: путь — это стек клеток, у каждой следующий шаг, который из неё пробовать.`,
  ),
  why: {
    en: [
      'An entry of the path is what one call of the recursion keeps: its cell and how far its loop over the four steps has got. Taking the last entry off and putting it back with s + 1 is one turn of that loop.',
      'A cell is marked # when it joins the path and gets its letter back only when it is taken off for good, so no cell is read twice on one path, and a dead end leaves the board as it found it.',
      'The path holds one cell per letter read so far, so once it is as long as the word, the word runs along it; its cells get their letters back before true is returned, so every search leaves the board as it found it.',
    ],
    ru: [
      'Запись пути — то, что хранит один вызов рекурсии: его клетка и докуда дошёл его цикл по четырём шагам. Снять последнюю запись и положить обратно с s + 1 — один оборот этого цикла.',
      'Клетка помечается #, когда входит в путь, и получает букву назад, только когда её снимают насовсем, поэтому на одном пути ни одна клетка не читается дважды, а тупик оставляет доску такой, какой её застал.',
      'В пути по одной клетке на каждую прочитанную букву, поэтому, как только он стал длиной со слово, слово по нему читается; перед возвратом true его клетки получают буквы назад, поэтому любой поиск оставляет доску такой, какой её застал.',
    ],
  },
  complexity: T(
    'Time O(m × n × 3ᴸ), where L is the length of the word: the same paths as the recursion, each cell may start one, and after the first step each cell has at most 3 neighbours that are not the one it came from. Memory O(L): the path holds at most L entries, and the marks live on the board itself.',
    'Время O(m × n × 3ᴸ), где L — длина слова: те же пути, что у рекурсии, начаться путь может в любой клетке, а после первого шага у клетки не больше 3 соседей, кроме той, откуда пришли. Память O(L): в пути не больше L записей, а пометки живут на самой доске.',
  ),
  code: [
    'STEPS = [(-1, 0), (1, 0), (0, -1), (0, 1)]  // ↑ ↓ ← →',
    '',
    'function exist(board, word):',
    '    for each cell of board:',
    '        if board[cell] != word[0]: continue',
    "        board[cell] = '#'  // in use: no second visit",
    '        path = [(cell, 0)]  // (cell, next step to try)',
    '        while path is not empty:',
    '            if len(path) == len(word):  // all read',
    '                for k from 0 to len(word) - 1:',
    '                    board[path[k].cell] = word[k]',
    '                return true',
    '            (cur, s) = path.removeLast()',
    '            if s == 4:  // every step tried: a dead end',
    '                board[cur] = word[len(path)]  // free it',
    '                continue',
    '            path.add((cur, s + 1))  // back, one step on',
    '            nxt = cur + STEPS[s]',
    '            if nxt is off the board: continue',
    '            if board[nxt] != word[len(path)]: continue',
    "            board[nxt] = '#'",
    '            path.add((nxt, 0))',
    '    return false',
  ],
  legend: [
    ['new', T('free cell', 'свободная клетка')],
    ['fr', T('on the path, marked #', 'на пути, помечена #')],
    ['cur', T('the entry this step works on, or a cell that fits', 'запись этого шага или подходящая клетка')],
    ['alt', T('turned away: wrong letter or #', 'отказ: не та буква или #')],
    ['out', T('dead end, letter put back', 'тупик, буква возвращена')],
    ['done', T('the path found', 'найденный путь')],
  ],
  frames,
  render,
  answer: (fs) => String(fs.at(-1)?.view.answer),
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

export default alt;
