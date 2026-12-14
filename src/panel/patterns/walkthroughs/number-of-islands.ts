// 200. Number of Islands, on our own map: one island bends like a U, so the walk from (0, 0) goes down, right and then
// up to (0, 2) before the row-by-row scan gets there, and the scan later finds (0, 2) seen, not a new island.
// (3, 3) touches the U only by a corner, so it is an island of its own: 2 islands, not 3 and not 1.
import { T, callStack, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { DIRS, at, callRow, drawGrid, islandsEn, islandsRu, key, short } from './grid-drawing.ts';

const GRID = ['#.#.', '#.#.', '###.', '...#'];
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const isLand = (r: number, c: number): boolean => GRID[r]?.[c] === '#';
const DIR_EN = ['above', 'below', 'to the left of', 'to the right of'];
const DIR_RU = ['Выше', 'Ниже', 'Левее', 'Правее'];
const GO_EN = ['up', 'down', 'left', 'right'];
const GO_RU = ['вверх', 'вниз', 'влево', 'вправо'];

// Brute force: union-find over the land cells, joining each with the land on its right and below.
const ANSWER = ((): number => {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    const p = parent.get(x) ?? x;
    if (p === x) return x;
    const root = find(p);
    parent.set(x, root);
    return root;
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isLand(r, c)) parent.set(key(r, c), key(r, c));
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (!isLand(r, c)) continue;
      if (isLand(r + 1, c)) parent.set(find(key(r, c)), find(key(r + 1, c)));
      if (isLand(r, c + 1)) parent.set(find(key(r, c)), find(key(r, c + 1)));
    }
  return new Set([...parent.keys()].map(find)).size;
})();

type Call = { r: number; c: number; nr: number | null; nc: number | null };
// island: the number of the island each seen cell belongs to, by key.
type View = { island: Record<string, number>; stack: Call[]; scan: [number, number] | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const island: Record<string, number> = {};
  // The cell each explore went up from, for a cell it reached before the scan did.
  const upFrom: Record<string, string> = {};
  const stack: Call[] = [];
  let islands: number | null = null;
  let row: number | null = null;
  let col: number | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const t = stack.at(-1);
    f.push({
      line,
      vars: [['grid', `${ROWS} × ${COLS}`], ['islands', show(islands)], ['row', show(row)], ['col', show(col)], ['r', show(t?.r)], ['c', show(t?.c)], ['nr', show(t?.nr)], ['nc', show(t?.nc)]],
      cap: T(en, ru),
      view: { island: { ...island }, stack: stack.map((x) => ({ ...x })), scan: row === null || col === null ? null : [row, col] },
      calls: calls.snapshot(),
    });
  };
  // A cell the row-by-row scan has not got to yet.
  const ahead = (r: number, c: number): boolean => row !== null && col !== null && (r > row || (r === row && c > col));

  const explore = (r: number, c: number): void => {
    const me: Call = { r, c, nr: null, nc: null };
    stack.push(me);
    calls.enter('explore', `${r}, ${c}`);
    island[key(r, c)] = islands ?? 0;
    push(10, `Enter explore${at(r, c)}: add it to seen, island ${islands}`, `Входим в explore${at(r, c)}: добавляем в seen, остров ${islands}`);
    DIRS.forEach(([dr, dc], d) => {
      const nr = r + dr;
      const nc = c + dc;
      if (!isLand(nr, nc) || island[key(nr, nc)] !== undefined) return;
      me.nr = nr;
      me.nc = nc;
      push(11, `Unseen land ${DIR_EN[d]} ${at(r, c)}: ${at(nr, nc)}`, `${DIR_RU[d]} ${at(r, c)} — суша, которой нет в seen: ${at(nr, nc)}`);
      const up = d === 0 && ahead(nr, nc);
      if (up) upFrom[key(nr, nc)] = at(r, c);
      push(
        12,
        up
          ? `Go up: explore${at(nr, nc)}. The scan has not got to ${at(nr, nc)} yet, but it is part of this island`
          : `Go ${GO_EN[d]}: explore${at(nr, nc)}`,
        up
          ? `Идём вверх: explore${at(nr, nc)}. Проход по строкам до ${at(nr, nc)} ещё не дошёл, но клетка — часть этого острова`
          : `Идём ${GO_RU[d]}: explore${at(nr, nc)}`,
      );
      explore(nr, nc);
      push(12, `explore${at(nr, nc)} is done: back in explore${at(r, c)}`, `explore${at(nr, nc)} закончил: вернулись в explore${at(r, c)}`);
    });
    me.nr = null;
    me.nc = null;
    const corner = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
      .map(([dr, dc]) => [r + (dr ?? 0), c + (dc ?? 0)] as const)
      .find(([a, b]) => isLand(a, b) && island[key(a, b)] === undefined);
    const lead = `No unseen land around ${at(r, c)}`;
    const leadRu = `Рядом с ${at(r, c)} вся суша уже в seen`;
    push(
      11,
      corner ? `${lead}. ${at(...corner)} touches it only by a corner, and that does not count` : lead,
      corner ? `${leadRu}. ${at(...corner)} касается её только углом, а это не считается` : leadRu,
    );
    stack.pop();
    calls.leave();
  };

  const root = calls.enter('numIslands', 'grid');
  push(1, 'seen is empty: no cell visited yet', 'seen пуст: ни одной клетки ещё не посетили');
  islands = 0;
  push(2, 'No islands yet: islands = 0', 'Островов пока нет: islands = 0');
  for (let i = 0; i < ROWS; i++)
    for (let j = 0; j < COLS; j++) {
      row = i;
      col = j;
      if (!isLand(i, j)) {
        push(4, `${at(i, j)} is water, skip it`, `${at(i, j)} — вода, пропускаем`);
        continue;
      }
      const was = island[key(i, j)];
      const from = upFrom[key(i, j)];
      if (was !== undefined && from) {
        push(
          4,
          `${at(i, j)} is land, but already in seen: explore came up to it from ${from}, so it is part of island ${was}. Not a new island`,
          `${at(i, j)} — суша, но уже в seen: explore поднялся к ней из ${from}, значит, это часть острова ${was}. Не новый остров`,
        );
        continue;
      }
      if (was !== undefined) {
        push(
          4,
          `${at(i, j)} is land, but already in seen: island ${was} reached it. Not a new island`,
          `${at(i, j)} — суша, но уже в seen: до неё дошёл остров ${was}. Это не новый остров`,
        );
        continue;
      }
      push(4, `${at(i, j)} is land and not in seen: a new island`, `${at(i, j)} — суша, и её нет в seen: новый остров`);
      islands++;
      push(5, `Count it: islands = ${islands}`, `Считаем его: islands = ${islands}`);
      push(6, `Walk the whole island: explore${at(i, j)}`, `Обходим весь остров: explore${at(i, j)}`);
      explore(i, j);
      push(6, `explore${at(i, j)} is done: island ${islands} is all in seen`, `explore${at(i, j)} закончил: весь остров ${islands} в seen`);
    }
  root.ret = String(islands);
  push(7, `Every cell checked: ${islandsEn(islands)}`, `Все клетки проверены: ${islandsRu(islands)}`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.stack.at(-1);
  const on = new Set(view.stack.map((x) => key(x.r, x.c)));
  const grid = drawGrid({
    rows: ROWS,
    cols: COLS,
    look: (r, c): [CellState, unknown] => {
      if (!isLand(r, c)) return ['out', '~'];
      const n = view.island[key(r, c)] ?? null;
      if (top) {
        if (top.r === r && top.c === c) return ['cur', n];
        if (top.nr === r && top.nc === c) return ['alt', n];
      } else if (view.scan && view.scan[0] === r && view.scan[1] === c) return ['cur', n];
      if (on.has(key(r, c))) return ['fr', n];
      return [n === null ? 'new' : 'done', n];
    },
  });
  let s = grid.svg;
  s += callRow(lang, view.stack.map((x) => short(x.r, x.c)), grid.bottom + 16);
  return svg(grid.bottom + 54, s);
}

const walkthrough: Walkthrough<View> = {
  slug: 'number-of-islands',
  pattern: 'dfs',
  titleRu: 'Количество островов',
  hook: T('Scan the grid and flood each new island with DFS, marking its cells seen: O(rows × cols).', 'Проходим по карте и заливаем каждый новый остров обходом в глубину — O(rows × cols).'),
  retold: T(
    `You get a map of land and water cells. Land cells that touch by a side form one island; touching by a corner does not count. Count the islands. Our map has 4 rows: # . # ., # . # ., # # # ., . . . # (# is land) — the answer is ${ANSWER}: the first seven land cells make one U-shaped island, and the cell in the bottom right corner is alone.`,
    `Дана карта из клеток суши и воды. Клетки суши, которые касаются стороной, — один остров; касание углом не считается. Нужно посчитать острова. На нашей карте 4 строки: # . # ., # . # ., # # # ., . . . # (# — суша) — ответ ${ANSWER}: первые семь клеток суши образуют один остров в форме буквы U, а клетка в правом нижнем углу — отдельно.`,
  ),
  example: T(
    'count the islands on a map where one island bends back up, and one cell touches it only by a corner.',
    'посчитать острова на карте, где один остров загибается обратно вверх, а одна клетка касается его только углом.',
  ),
  why: {
    en: [
      'explore adds to seen every land cell it can reach by sides, in any direction, up included. So one call covers a whole island, however it bends.',
      'The scan starts a new island only at land that is not in seen yet, so each island is counted once: at its first cell in row-by-row order.',
      'Each land cell goes into seen once and explore runs on it once, so the walk never loops.',
    ],
    ru: [
      'explore добавляет в seen каждую клетку суши, до которой можно дойти через стороны, в любую сторону, в том числе вверх. Поэтому один вызов охватывает весь остров, как бы он ни изгибался.',
      'Проход начинает новый остров только на суше, которой ещё нет в seen, поэтому каждый остров считается один раз: на его первой клетке по строкам.',
      'Каждая клетка суши попадает в seen один раз, и explore запускается на ней один раз, поэтому обход не зацикливается.',
    ],
  },
  complexity: T(
    'Time O(rows × cols): each cell is scanned once and each land cell explored once. Memory O(rows × cols) for seen and, at worst, for a call stack as deep as one long island.',
    'Время O(rows × cols): каждую клетку проходим один раз, и каждую клетку суши обходим один раз. Память O(rows × cols) на seen и, в худшем случае, на стек вызовов глубиной в один длинный остров.',
  ),
  code: [
    'function numIslands(grid):',
    '    seen = empty set',
    '    islands = 0',
    '    for each cell (row, col), row by row:',
    '        if grid[row][col] is land and (row, col) not in seen:',
    '            islands = islands + 1',
    '            explore(row, col)',
    '    return islands',
    '',
    'function explore(r, c):',
    '    seen.add((r, c))',
    '    for each land neighbour (nr, nc) not in seen:',
    '        explore(nr, nc)',
  ],
  legend: [
    ['new', T('land, not seen yet', 'суша, ещё не в seen')],
    ['out', T('water', 'вода')],
    ['fr', T('on the call stack', 'в стеке вызовов')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('land next to it, explored next', 'соседняя суша, обходим следующей')],
    ['done', T('seen, its island’s number inside', 'в seen, внутри — номер острова')],
  ],
  // A flood from a stack of cells instead of explore calls, without recursion (MAR-288): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/number-of-islands.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'islands')?.[1]);
    return last?.line === 7 && got === ANSWER ? { ok: true } : { ok: false, msg: `islands ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
