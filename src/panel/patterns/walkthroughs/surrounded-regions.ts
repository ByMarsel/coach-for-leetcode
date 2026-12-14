// 130. Surrounded Regions, on our own 4 × 5 board: instead of asking every O whether it is surrounded, walk in from the
// border first. (2, 4) on the edge keeps (2, 3) and (1, 3) deeper inside; (3, 2) keeps only itself, and (2, 1) next to it
// by a corner stays unmarked. Then every O nobody marked is flipped to X, and every mark goes back to O.
import { T, callStack, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { DIRS, around, at, callRow, drawGrid, key, short } from './grid-drawing.ts';

const START = ['XXXXX', 'XOXOX', 'XOXOO', 'XXOXX'];
const ROWS = START.length;
const COLS = START[0]?.length ?? 0;
const onBorder = (r: number, c: number): boolean => r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1;
const CELLS: [number, number][] = START.flatMap((line, r) => [...line].map((_, c): [number, number] => [r, c]));
const DIR_EN = ['above', 'below', 'to the left of', 'to the right of'];
const DIR_RU = ['Выше', 'Ниже', 'Левее', 'Правее'];

// Brute force: an O stays exactly when a plain search over O cells from it reaches the border.
const WANT: string[] = START.map((line, r) =>
  [...line]
    .map((ch, c) => {
      if (ch !== 'O') return 'X';
      const seen = new Set<string>([key(r, c)]);
      const todo: [number, number][] = [[r, c]];
      for (let cur = todo.pop(); cur; cur = todo.pop()) {
        if (onBorder(...cur)) return 'O';
        for (const [x, y] of around(...cur, ROWS, COLS))
          if (START[x]?.[y] === 'O' && !seen.has(key(x, y))) {
            seen.add(key(x, y));
            todo.push([x, y]);
          }
      }
      return 'X';
    })
    .join(''),
);

type Call = { r: number; c: number; nr: number | null; nc: number | null };
type View = { board: string[]; flipped: string[]; restored: string[]; stack: Call[]; scan: [number, number] | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const board = START.map((line) => [...line]);
  const flipped: string[] = [];
  const restored: string[] = [];
  const stack: Call[] = [];
  let row: number | null = null;
  let col: number | null = null;
  const calls = callStack();
  const get = (r: number, c: number): string | undefined => board[r]?.[c];
  const put = (r: number, c: number, ch: string): void => {
    const line = board[r];
    if (line) line[c] = ch;
  };
  const push = (line: number, en: string, ru: string): void => {
    const t = stack.at(-1);
    f.push({
      line,
      vars: [['board', `${ROWS} × ${COLS}`], ['row', show(row)], ['col', show(col)], ['r', show(t?.r)], ['c', show(t?.c)], ['nr', show(t?.nr)], ['nc', show(t?.nc)]],
      cap: T(en, ru),
      view: { board: board.map((x) => x.join('')), flipped: [...flipped], restored: [...restored], stack: stack.map((x) => ({ ...x })), scan: row === null || col === null ? null : [row, col] },
      calls: calls.snapshot(),
    });
  };

  const keep = (r: number, c: number): void => {
    const me: Call = { r, c, nr: null, nc: null };
    stack.push(me);
    calls.enter('keep', `${r}, ${c}`);
    put(r, c, 'K');
    push(
      12,
      onBorder(r, c)
        ? `Enter keep${at(r, c)}: mark it K, it lies on the border`
        : `Enter keep${at(r, c)}: mark it K. It is not on the border, but joined to it`,
      onBorder(r, c)
        ? `Входим в keep${at(r, c)}: помечаем K, клетка на краю`
        : `Входим в keep${at(r, c)}: помечаем K. Клетка не на краю, но связана с ним`,
    );
    DIRS.forEach(([dr, dc], d) => {
      const nr = r + dr;
      const nc = c + dc;
      if (get(nr, nc) !== 'O') return;
      me.nr = nr;
      me.nc = nc;
      push(13, `O ${DIR_EN[d]} ${at(r, c)}: ${at(nr, nc)}`, `${DIR_RU[d]} ${at(r, c)} — O: ${at(nr, nc)}`);
      push(14, `It is joined to the border through ${at(r, c)}: keep${at(nr, nc)}`, `Она связана с краем через ${at(r, c)}: keep${at(nr, nc)}`);
      keep(nr, nc);
      push(14, `keep${at(nr, nc)} is done: back in keep${at(r, c)}`, `keep${at(nr, nc)} закончил: вернулись в keep${at(r, c)}`);
    });
    me.nr = null;
    me.nc = null;
    const corner = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
      .map(([dr, dc]) => [r + (dr ?? 0), c + (dc ?? 0)] as const)
      .find(([a, b]) => get(a, b) === 'O' && !onBorder(a, b));
    const lead = `No O left around ${at(r, c)}`;
    const leadRu = `Вокруг ${at(r, c)} больше нет O`;
    push(
      13,
      corner ? `${lead}. ${at(...corner)} touches it only by a corner, so it is not joined to the border through it` : lead,
      corner ? `${leadRu}. ${at(...corner)} касается её только углом, поэтому через неё с краем не связана` : leadRu,
    );
    stack.pop();
    calls.leave();
  };

  const root = calls.enter('solve', 'board');
  push(
    1,
    'First the border: an O there can never be surrounded, and neither can any O joined to it',
    'Сначала край: O на нём окружить нельзя, как и любую O, связанную с ней',
  );
  for (const [i, j] of CELLS) {
    if (!onBorder(i, j)) continue;
    row = i;
    col = j;
    if (get(i, j) !== 'O') {
      push(2, get(i, j) === 'K' ? `${at(i, j)} is marked K already, skip it` : `${at(i, j)} on the border is X, skip it`, get(i, j) === 'K' ? `${at(i, j)} уже помечена K, пропускаем` : `${at(i, j)} на краю — X, пропускаем`);
      continue;
    }
    push(2, `${at(i, j)} on the border is O`, `${at(i, j)} на краю — O`);
    push(3, `Keep it and every O joined to it: keep${at(i, j)}`, `Сохраняем её и все O, связанные с ней: keep${at(i, j)}`);
    keep(i, j);
    push(3, `keep${at(i, j)} is done: every O joined to it is marked K`, `keep${at(i, j)} закончил: все O, связанные с ней, помечены K`);
  }
  row = null;
  col = null;
  push(4, 'Now every cell of the board: an O left is surrounded, a K reached the border', 'Теперь все клетки доски: оставшаяся O окружена, K связана с краем');
  for (const [i, j] of CELLS) {
    row = i;
    col = j;
    const ch = get(i, j);
    if (ch === 'O') {
      put(i, j, 'X');
      flipped.push(key(i, j));
      push(6, `${at(i, j)} is still O: no walk from the border reached it, so it is surrounded. Flip it to X`, `${at(i, j)} всё ещё O: от края до неё не дошли, значит, она окружена. Меняем на X`);
    } else if (ch === 'K') {
      put(i, j, 'O');
      restored.push(key(i, j));
      push(8, `${at(i, j)} is K: it is joined to the border, turn it back into O`, `${at(i, j)} — K: она связана с краем, возвращаем O`);
    }
  }
  row = null;
  col = null;
  root.ret = 'board';
  const stay = board.flat().filter((x) => x === 'O').length;
  push(9, `Done: ${flipped.length} surrounded O cells became X, ${stay} O cells stay`, `Готово: ${flipped.length} окружённые O стали X, ${stay} O остались`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.stack.at(-1);
  const on = new Set(view.stack.map((x) => key(x.r, x.c)));
  const grid = drawGrid({
    rows: ROWS,
    cols: COLS,
    look: (r, c): [CellState, unknown] => {
      const ch = view.board[r]?.[c] ?? 'X';
      if (top) {
        if (top.r === r && top.c === c) return ['cur', ch];
        if (top.nr === r && top.nc === c) return ['alt', ch];
      } else if (view.scan && view.scan[0] === r && view.scan[1] === c) return ['cur', ch];
      if (on.has(key(r, c))) return ['fr', ch];
      if (ch === 'X') return ['out', ch];
      // A K, or an O that was a K: both are joined to the border.
      return [ch === 'K' || view.restored.includes(key(r, c)) ? 'done' : 'new', ch];
    },
  });
  let s = grid.svg;
  s += callRow(lang, view.stack.map((x) => short(x.r, x.c)), grid.bottom + 16);
  return svg(grid.bottom + 54, s);
}

const walkthrough: Walkthrough<View> = {
  slug: 'surrounded-regions',
  pattern: 'dfs',
  titleRu: 'Окружённые области',
  hook: T('Mark every O reachable from the border, then flip the unmarked O cells to X: O(rows × cols).', 'Помечаем все O, достижимые от края доски, а остальные O меняем на X — O(строк × столбцов).'),
  retold: T(
    `You get a board of X and O. A group of O cells joined by sides is surrounded when none of them lies on the edge of the board; turn every surrounded O into X, in place. Our board has 4 rows: X X X X X, X O X O X, X O X O O, X X O X X — the answer is X X X X X, X X X O X, X X X O O, X X O X X: the two O on the left are surrounded, the three on the right reach the edge at (2, 4), and (3, 2) is on the edge itself.`,
    `Дана доска из X и O. Группа клеток O, связанных сторонами, окружена, если ни одна из них не лежит на краю доски; каждую окружённую O нужно заменить на X прямо на доске. На нашей доске 4 строки: X X X X X, X O X O X, X O X O O, X X O X X — ответ X X X X X, X X X O X, X X X O O, X X O X X: две O слева окружены, три справа выходят на край в (2, 4), а (3, 2) сама лежит на краю.`,
  ),
  example: T(
    'flip the surrounded O cells of a board, walking in from its border first.',
    'заменить окружённые O на доске, начав обход с её края.',
  ),
  why: {
    en: [
      'An O is safe exactly when it is joined to an O on the border, so walking in from the border O cells marks every safe O and nothing else.',
      'Checking each O on its own would mean a separate search per cell; one walk from the border settles all of them at once.',
      'The mark K keeps the walk from entering a cell twice and tells the second pass which O cells to keep.',
    ],
    ru: [
      'O в безопасности ровно тогда, когда она связана с O на краю, поэтому обход от O на краю помечает все такие O и только их.',
      'Проверять каждую O отдельно — значит искать заново для каждой клетки; один обход от края решает всё сразу.',
      'Пометка K не даёт обходу зайти в клетку дважды и подсказывает второму проходу, какие O оставить.',
    ],
  },
  complexity: T(
    'Time O(rows × cols): keep enters each cell at most once, and the second pass looks at each cell once. Memory O(rows × cols) at worst, for the call stack.',
    'Время O(rows × cols): keep входит в каждую клетку не больше одного раза, а второй проход смотрит на каждую клетку один раз. Память O(rows × cols) в худшем случае — на стек вызовов.',
  ),
  code: [
    'function solve(board):',
    '    for each cell (row, col) on the border:',
    "        if board[row][col] == 'O':",
    '            keep(row, col)',
    '    for each cell (row, col) in board:',
    "        if board[row][col] == 'O':",
    "            board[row][col] = 'X'     // surrounded",
    "        else if board[row][col] == 'K':",
    "            board[row][col] = 'O'     // joined to the border",
    '    return board',
    '',
    'function keep(r, c):',
    "    board[r][c] = 'K'",
    "    for each neighbour (nr, nc) that is 'O':",
    '        keep(nr, nc)',
  ],
  legend: [
    ['new', T('O, not reached from the border', 'O, от края не дошли')],
    ['out', T('X, or an O flipped to X', 'X или O, заменённая на X')],
    ['fr', T('on the call stack', 'в стеке вызовов')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('O next to it, kept next', 'соседняя O, её сохраняем следующей')],
    ['done', T('joined to the border: K, then O again', 'связана с краем: K, потом снова O')],
  ],
  // A stack that starts from every border O at once, without recursion (MAR-288): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/surrounded-regions.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.board.join(' ') ?? '';
    return last?.line === 9 && got === WANT.join(' ') ? { ok: true } : { ok: false, msg: `board ${got}, brute force ${WANT.join(' ')}` };
  },
};

export default walkthrough;
