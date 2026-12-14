// 130. Surrounded Regions without recursion (MAR-288), on the same 4 × 5 board as the recursive walkthrough. Every O on
// the border is marked K and pushed first, (2, 4) and then (3, 2); one loop over the stack then marks every O joined to
// them. (3, 2) comes off first and keeps only itself; (2, 4) keeps (2, 3) and (1, 3). The second pass is as before.
import { T, show, svg } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { DIRS, around, at, drawGrid, key, short, todoRow } from '../grid-drawing.ts';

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
      for (let i = 0; i < todo.length; i++) {
        const [a, b] = todo[i] as [number, number];
        if (onBorder(a, b)) return 'O';
        for (const [x, y] of around(a, b, ROWS, COLS))
          if (START[x]?.[y] === 'O' && !seen.has(key(x, y))) {
            seen.add(key(x, y));
            todo.push([x, y]);
          }
      }
      return 'X';
    })
    .join(''),
);

type Cell = [number, number];
type View = { board: string[]; restored: string[]; stack: Cell[]; cur: Cell | null; pushed: Cell | null; scan: Cell | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const board = START.map((line) => [...line]);
  const restored: string[] = [];
  const stack: Cell[] = [];
  let started = false;
  let row: number | null = null;
  let col: number | null = null;
  let cur: Cell | null = null;
  let nb: Cell | null = null;
  let pushed: Cell | null = null;
  const get = (r: number, c: number): string | undefined => board[r]?.[c];
  const put = (r: number, c: number, ch: string): void => {
    const line = board[r];
    if (line) line[c] = ch;
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['board', `${ROWS} × ${COLS}`],
        ['stack', started ? `[${stack.map(([a, b]) => at(a, b)).join(', ')}]` : '–'],
        ['row', show(row)],
        ['col', show(col)],
        ['r', show(cur?.[0])],
        ['c', show(cur?.[1])],
        ['nr', show(nb?.[0])],
        ['nc', show(nb?.[1])],
      ],
      cap: T(en, ru),
      view: { board: board.map((x) => x.join('')), restored: [...restored], stack: stack.map((x) => [...x] as Cell), cur, pushed, scan: row === null || col === null ? null : [row, col] },
    });
    pushed = null;
  };

  started = true;
  push(1, 'stack = []: the O cells joined to the border, still to look around', 'stack = []: O, связанные с краем, вокруг которых ещё не смотрели');
  for (const [i, j] of CELLS) {
    if (!onBorder(i, j)) continue;
    row = i;
    col = j;
    if (get(i, j) !== 'O') {
      push(3, `${at(i, j)} on the border is X, skip it`, `${at(i, j)} на краю — X, пропускаем`);
      continue;
    }
    push(3, `${at(i, j)} on the border is O: it can never be surrounded`, `${at(i, j)} на краю — O: её окружить нельзя`);
    put(i, j, 'K');
    push(4, `Mark it K`, `Помечаем её K`);
    stack.push([i, j]);
    pushed = [i, j];
    push(5, `Push ${at(i, j)}: every O joined to it is safe too`, `Кладём ${at(i, j)} в стек: все O, связанные с ней, тоже в безопасности`);
  }
  row = null;
  col = null;
  for (;;) {
    cur = null;
    nb = null;
    if (!stack.length) {
      push(6, 'The stack is empty: every O joined to the border is marked K', 'Стек пуст: все O, связанные с краем, помечены K');
      break;
    }
    push(6, `The stack holds ${stack.length === 1 ? 'one cell' : `${stack.length} cells`}: go on`, `В стеке ${stack.length === 1 ? 'одна клетка' : `${stack.length} клетки`}: продолжаем`);
    const [r, c] = stack.pop() as Cell;
    cur = [r, c];
    push(7, `Take ${at(r, c)} off the top of the stack`, `Снимаем ${at(r, c)} с вершины стека`);
    DIRS.forEach(([dr, dc], d) => {
      const nr = r + dr;
      const nc = c + dc;
      if (get(nr, nc) !== 'O') return;
      nb = [nr, nc];
      push(8, `O ${DIR_EN[d]} ${at(r, c)}: ${at(nr, nc)}, joined to the border through it`, `${DIR_RU[d]} ${at(r, c)} — O: ${at(nr, nc)}, связана с краем через неё`);
      put(nr, nc, 'K');
      push(9, `Mark ${at(nr, nc)} K, so it is never pushed again`, `Помечаем ${at(nr, nc)} K, чтобы больше не класть её в стек`);
      stack.push([nr, nc]);
      pushed = [nr, nc];
      push(10, `Push ${at(nr, nc)}: look around it later`, `Кладём ${at(nr, nc)} в стек: посмотрим вокруг неё потом`);
    });
    nb = null;
    const corner = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
      .map(([dr, dc]) => [r + (dr ?? 0), c + (dc ?? 0)] as const)
      .find(([a, b]) => get(a, b) === 'O' && !onBorder(a, b));
    const lead = `No O left around ${at(r, c)}`;
    const leadRu = `Вокруг ${at(r, c)} больше нет O`;
    push(
      8,
      corner ? `${lead}. ${at(...corner)} touches it only by a corner, so it is not joined to the border through it` : lead,
      corner ? `${leadRu}. ${at(...corner)} касается её только углом, поэтому через неё с краем не связана` : leadRu,
    );
  }
  push(11, 'Now every cell of the board: an O left is surrounded, a K reached the border', 'Теперь все клетки доски: оставшаяся O окружена, K связана с краем');
  let flipped = 0;
  for (const [i, j] of CELLS) {
    row = i;
    col = j;
    const ch = get(i, j);
    if (ch === 'O') {
      put(i, j, 'X');
      flipped++;
      push(13, `${at(i, j)} is still O: nothing from the border reached it, so it is surrounded. Flip it to X`, `${at(i, j)} всё ещё O: от края до неё не дошли, значит, она окружена. Меняем на X`);
    } else if (ch === 'K') {
      put(i, j, 'O');
      restored.push(key(i, j));
      push(15, `${at(i, j)} is K: it is joined to the border, turn it back into O`, `${at(i, j)} — K: она связана с краем, возвращаем O`);
    }
  }
  row = null;
  col = null;
  const stay = board.flat().filter((x) => x === 'O').length;
  push(16, `Done: ${flipped} surrounded O cells became X, ${stay} O cells stay, as with recursion`, `Готово: ${flipped} окружённые O стали X, ${stay} O остались, как и с рекурсией`);
  return f;
}

function render(view: View, lang: ContentLang): string {
  const on = new Set(view.stack.map(([r, c]) => key(r, c)));
  const is = (x: Cell | null, r: number, c: number): boolean => x !== null && x[0] === r && x[1] === c;
  const grid = drawGrid({
    rows: ROWS,
    cols: COLS,
    look: (r, c): [CellState, unknown] => {
      const ch = view.board[r]?.[c] ?? 'X';
      if (is(view.cur, r, c)) return ['cur', ch];
      if (is(view.pushed, r, c)) return ['alt', ch];
      if (!view.cur && is(view.scan, r, c)) return ['cur', ch];
      if (on.has(key(r, c))) return ['fr', ch];
      if (ch === 'X') return ['out', ch];
      // A K, or an O that was a K: both are joined to the border.
      return [ch === 'K' || view.restored.includes(key(r, c)) ? 'done' : 'new', ch];
    },
  });
  const items = view.stack.map(([r, c]): [string, CellState] => [short(r, c), is(view.pushed, r, c) ? 'alt' : 'fr']);
  const s = grid.svg + todoRow(lang === 'ru' ? 'стек' : 'stack', lang === 'ru' ? 'вершина справа' : 'top on the right', items, grid.bottom + 16, 'stack');
  return svg(grid.bottom + 54, s, 'board of X and O, 4 × 5');
}

const alt: AltRun<View> = {
  example: T(
    'flip the surrounded O cells of the same board without recursion: every O on the border goes on one stack, and the walk in starts from all of them.',
    'заменить окружённые O на той же доске без рекурсии: все O на краю кладём в один стек, и обход начинается сразу от всех.',
  ),
  why: {
    en: [
      'An O is safe exactly when it is joined to an O on the border. Every border O is pushed first, and popping a cell pushes the O cells next to it, so the stack reaches every safe O and nothing else.',
      'A cell is marked K the moment it is pushed, so it is never pushed twice, and the second pass knows which O cells to keep.',
      'The order in which the stack takes the cells does not matter: only which cells get a K does.',
    ],
    ru: [
      'O в безопасности ровно тогда, когда она связана с O на краю. Все O на краю кладём в стек первыми, а снятая клетка кладёт соседние O, поэтому стек доходит до каждой безопасной O и только до них.',
      'Клетку помечаем K в момент, когда кладём в стек, поэтому дважды она туда не попадёт, а второй проход знает, какие O оставить.',
      'В каком порядке стек берёт клетки, неважно: важно только, какие клетки получили K.',
    ],
  },
  complexity: T(
    'Time O(rows × cols): each cell is pushed at most once, and the second pass looks at each cell once. Memory O(rows × cols) at worst for the stack, and no call stack.',
    'Время O(rows × cols): каждую клетку кладём в стек не больше одного раза, а второй проход смотрит на каждую клетку один раз. Память O(rows × cols) в худшем случае на стек, а стека вызовов нет.',
  ),
  code: [
    'function solve(board):',
    '    stack = []',
    '    for each cell (row, col) on the border:',
    "        if board[row][col] == 'O':",
    "            board[row][col] = 'K'",
    '            stack.push((row, col))',
    '    while stack is not empty:',
    '        (r, c) = stack.pop()',
    "        for each neighbour (nr, nc) that is 'O':",
    "            board[nr][nc] = 'K'",
    '            stack.push((nr, nc))',
    '    for each cell (row, col) in board:',
    "        if board[row][col] == 'O':",
    "            board[row][col] = 'X'  // surrounded",
    "        else if board[row][col] == 'K':",
    "            board[row][col] = 'O'  // joined to the border",
    '    return board',
  ],
  legend: [
    ['new', T('O, not reached from the border', 'O, от края не дошли')],
    ['out', T('X, or an O flipped to X', 'X или O, заменённая на X')],
    ['fr', T('K, waiting on the stack', 'K, ждёт в стеке')],
    ['cur', T('cell just taken off the stack, or the cell checked', 'клетка, только что снятая со стека, или проверяемая клетка')],
    ['alt', T('cell just pushed', 'клетка, только что положенная в стек')],
    ['done', T('joined to the border: K, then O again', 'связана с краем: K, потом снова O')],
  ],
  frames,
  render,
  answer: (fs) => (fs.at(-1)?.line === 16 ? 'board' : '–'),
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.board.join(' ') ?? '';
    return last?.line === 16 && got === WANT.join(' ') ? { ok: true } : { ok: false, msg: `board ${got}, brute force ${WANT.join(' ')}` };
  },
};

export default alt;
