import { W, T, callStack, svg, text, cell, node, edge, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern, Variant } from './core.ts';
import dfsTree from './dfs-tree.ts';
import type { View as TreeView } from './dfs-tree.ts';
import dfsGraph from './dfs-graph.ts';
import treeDown from './dfs-tree-down.ts';

type Call = { r: number; c: number; nr: number | null; nc: number | null };
type View = { states: CellState[][]; stack: [string, CellState][] };

const GRID = ['##.#', '#...', '#.#.'];
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const DIRS: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const CW = 34;
const GAP = 4;
const GX = (W - (COLS * CW + (COLS - 1) * GAP)) / 2;
const GY = 24;
const at = (r: number, c: number): string => `(${r}, ${c})`;
const key = (r: number, c: number): string => `${r},${c}`;
const islandsEn = (n: number): string => `${n} ${n === 1 ? 'island' : 'islands'}`;
const islandsRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? 'остров' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'острова' : 'островов';
  return `${n} ${word}`;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const land = new Set(GRID.flatMap((line, r) => [...line].flatMap((ch, c) => (ch === '#' ? [key(r, c)] : []))));
  const stack: Call[] = [];
  let count: number | null = null;
  let row: number | null = null;
  let col: number | null = null;
  const top = (): Call | undefined => stack[stack.length - 1];
  const vars = (): [string, string][] => {
    const t = top();
    return [['grid', `${ROWS} × ${COLS}`], ['count', show(count)], ['row', show(row)], ['col', show(col)], ['r', show(t?.r)], ['c', show(t?.c)], ['nr', show(t?.nr)], ['nc', show(t?.nc)]];
  };
  const view = (): View => {
    const states: CellState[][] = GRID.map((line, r) => [...line].map((ch, c) => (ch !== '#' ? 'out' : land.has(key(r, c)) ? 'new' : 'done')));
    const mark = (r: number, c: number, state: CellState): void => {
      const line = states[r];
      if (line) line[c] = state;
    };
    for (const call of stack) mark(call.r, call.c, 'fr');
    const t = top();
    if (t) {
      mark(t.r, t.c, 'cur');
      if (t.nr !== null && t.nc !== null) mark(t.nr, t.nc, 'alt');
    } else if (row !== null && col !== null) mark(row, col, 'cur');
    return { states, stack: stack.map((call, i): [string, CellState] => [key(call.r, call.c), i === stack.length - 1 ? 'cur' : 'fr']) };
  };
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: calls.snapshot() });
  };

  const dfs = (r: number, c: number): void => {
    const me: Call = { r, c, nr: null, nc: null };
    stack.push(me);
    calls.enter('dfs', `${r}, ${c}`);
    land.delete(key(r, c));
    push(
      9,
      `Enter dfs${at(r, c)}, stack depth ${stack.length}: sink ${at(r, c)}, it is water now`,
      `Входим в dfs${at(r, c)}, глубина стека ${stack.length}: топим ${at(r, c)}, теперь это вода`,
    );
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || !land.has(key(nr, nc))) continue;
      me.nr = nr;
      me.nc = nc;
      push(10, `Land next to ${at(r, c)}: ${at(nr, nc)}`, `Рядом с ${at(r, c)} суша: ${at(nr, nc)}`);
      push(11, `Go deeper: dfs${at(nr, nc)}`, `Идём глубже: dfs${at(nr, nc)}`);
      dfs(nr, nc);
      push(11, `dfs${at(nr, nc)} is done: back in dfs${at(r, c)}`, `dfs${at(nr, nc)} закончил: вернулись в dfs${at(r, c)}`);
    }
    me.nr = null;
    me.nc = null;
    push(10, `No more land around ${at(r, c)}`, `Вокруг ${at(r, c)} суши больше нет`);
    stack.pop();
    calls.leave();
  };

  const root = calls.enter('countIslands', 'grid');
  count = 0;
  push(1, 'No islands yet: count = 0', 'Островов пока нет: count = 0');
  for (let i = 0; i < ROWS; i++)
    for (let j = 0; j < COLS; j++) {
      row = i;
      col = j;
      push(2, `Next cell: ${at(i, j)}`, `Следующая клетка: ${at(i, j)}`);
      if (!land.has(key(i, j))) {
        const sunk = GRID[i]?.[j] === '#';
        push(
          3,
          sunk ? `${at(i, j)} was sunk earlier, skip it` : `${at(i, j)} is water, skip it`,
          sunk ? `${at(i, j)} уже затоплена, пропускаем` : `${at(i, j)} — вода, пропускаем`,
        );
        continue;
      }
      push(3, `${at(i, j)} is land: a new island`, `${at(i, j)} — суша: новый остров`);
      count++;
      push(4, `Count it: count = ${count}`, `Считаем его: count = ${count}`);
      push(5, `Sink the whole island: dfs${at(i, j)}`, `Топим весь остров: dfs${at(i, j)}`);
      dfs(i, j);
      push(5, `dfs${at(i, j)} is done: the whole island is sunk`, `dfs${at(i, j)} закончил: весь остров затоплен`);
    }
  root.ret = String(count);
  push(6, `All cells checked: ${islandsEn(count)}`, `Все клетки проверены: ${islandsRu(count)}`);
  return f;
}

const grid: Variant<View> = {
  id: 'grid',
  label: T('Grid', 'Сетка'),
  example: T(
    'each cell of the map is land or water. An island is land cells joined by their sides. How many islands are on the map? Answer: 3.',
    'на карте клетки — суша или вода. Остров — клетки суши, соединённые сторонами. Сколько островов на карте? Ответ: 3.',
  ),
  idea: T(
    'The same, but on a grid: cells are vertices and neighbouring cells are connected. A walk from a cell finds its whole region, such as a whole island.',
    'То же, но на сетке: клетки — это вершины, а соседние клетки связаны. Обход из клетки находит всю её область, например весь остров.',
  ),
  how: {
    en: [
      'Decide what a node is (a cell, a vertex, a state) and what its neighbours are.',
      'Write dfs(node): mark it visited first, then call dfs on every unvisited neighbour.',
      'Start dfs from every node nobody has visited yet. Each start is a new region.',
      'To compute something, return it from dfs and combine what the calls below return: a size, a depth, a path.',
    ],
    ru: [
      'Определи, что здесь вершина (клетка, узел, состояние) и кто её соседи.',
      'Напиши dfs(вершина): сначала отметь её посещённой, потом вызови dfs для каждого непосещённого соседа.',
      'Запускай dfs из каждой вершины, которую ещё никто не посетил. Каждый такой запуск — новая область.',
      'Чтобы что-то посчитать, возвращай это из dfs и собирай ответы вызовов ниже: размер, глубину, путь.',
    ],
  },
  code: [
    'function countIslands(grid):',
    '    count = 0',
    '    for each cell (row, col) in grid:',
    '        if grid[row][col] is land:',
    '            count = count + 1',
    '            dfs(row, col)',
    '    return count',
    '',
    'function dfs(r, c):',
    '    grid[r][c] = water',
    '    for each land neighbour (nr, nc):',
    '        dfs(nr, nc)',
  ],
  legend: [
    ['new', T('land', 'суша')],
    ['out', T('water', 'вода')],
    ['fr', T('on the call stack', 'в стеке вызовов')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('land next to it', 'соседняя суша')],
    ['done', T('sunk', 'затоплена')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    for (let c = 0; c < COLS; c++) s += text(GX + c * (CW + GAP) + CW / 2, GY - 11, c, 'ts');
    for (let r = 0; r < ROWS; r++) s += text(GX - 11, GY + r * (CW + GAP) + CW / 2, r, 'ts');
    view.states.forEach((line, r) => line.forEach((st, c) => (s += cell(GX + c * (CW + GAP), GY + r * (CW + GAP), CW, CW, st, GRID[r]?.[c] === '#' ? null : '~'))));
    s += row(lang === 'ru' ? 'вызовы dfs' : 'dfs calls', view.stack, 150, { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 112, w: 44 });
    return svg(188, s);
  },
  check(fs) {
    const seen = new Set<string>();
    let brute = 0;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        if (GRID[r]?.[c] !== '#' || seen.has(`${r},${c}`)) continue;
        brute++;
        const todo: [number, number][] = [[r, c]];
        seen.add(`${r},${c}`);
        for (let cur = todo.pop(); cur; cur = todo.pop()) {
          const [a, b] = cur;
          for (const [da, db] of DIRS) {
            const key = `${a + da},${b + db}`;
            if (GRID[a + da]?.[b + db] === '#' && !seen.has(key)) {
              seen.add(key);
              todo.push([a + da, b + db]);
            }
          }
        }
      }
    const got = Number(fs.at(-1)?.vars.find(([k]) => k === 'count')?.[1]);
    return got === brute ? { ok: true } : { ok: false, msg: `count ${got}, brute force ${brute}` };
  },
};

const pattern: Pattern<TreeView> = {
  ...dfsTree,
  id: 'dfs',
  group: 'graphs',
  order: 1,
  name: T('Depth-first search (DFS)', 'Поиск в глубину (DFS)'),
  short: T('Islands, paths, trees', 'Острова, пути, деревья'),
  recognise: T(
    'regions or islands in a grid, everything reachable from a start, all paths, or a tree problem solved from the leaves up.',
    'области или острова в сетке, всё, что достижимо из старта, все пути или задача на дереве, которая решается от листьев вверх.',
  ),
  variants: [treeDown, dfsGraph, grid],
  uses: [
    {
      name: T('Walking folders', 'Обход папок'),
      text: T(
        "find and du go into a folder, then into its first subfolder, and so on to the bottom, then come back. du adds up a folder's size from its subfolders' sizes: the tree's answer from its subtrees' answers.",
        'find и du заходят в папку, потом в её первую подпапку, и так до дна, а потом возвращаются. du складывает размер папки из размеров подпапок: ответ дерева из ответов поддеревьев.',
      ),
    },
    {
      name: T('Garbage collection', 'Сборка мусора'),
      text: T(
        "Java's garbage collector starts from the program's variables and follows references deep, marking everything alive. Whatever it never reaches is garbage.",
        'Сборщик мусора в Java начинает с переменных программы и идёт по ссылкам вглубь, отмечая всё живое. Всё, до чего он не дошёл, — мусор.',
      ),
    },
    {
      name: T('Paint bucket', 'Заливка'),
      text: T(
        'The fill tool in a paint program colours a cell and moves to its neighbours of the same colour until the area ends. The classic version is a depth-first walk over the area.',
        'Инструмент «Заливка» в графическом редакторе закрашивает пиксель и идёт к соседям того же цвета, пока область не кончится. Классическая версия — обход области в глубину.',
      ),
    },
  ],
  thumb() {
    const e = (x1: number, y1: number, x2: number, y2: number, kind: EdgeKind): string => edge(x1, y1, x2, y2, kind, { r1: 4.5, r2: 4.5 });
    return `<svg viewBox="0 0 48 32">${e(24, 6, 14, 16, 'tree')}${e(24, 6, 34, 16, 'new')}${e(14, 16, 8, 26, 'cur')}${node(24, 6, 4.5, 'done', '')}${node(14, 16, 4.5, 'fr', '')}${node(34, 16, 4.5, 'new', '')}${node(8, 26, 4.5, 'cur', '')}</svg>`;
  },
};

export default pattern;
