// 695. Max Area of Island, on our own map: four islands, and the biggest is a plus found third. Its area comes back up
// the calls: the centre gets 1 from each of three arms and returns 1 + 1 + 1 + 1 = 4, the top arm adds itself, 5.
// best goes 2, stays 2 for the single cell, jumps to 5, and the last island, 1 cell, leaves it at 5.
import { T, callStack, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { DIRS, around, at, callRow, drawGrid, key, short } from './grid-drawing.ts';

const GRID = ['##.#', '..#.', '.###', '#.#.'];
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const isLand = (r: number, c: number): boolean => GRID[r]?.[c] === '#';
const DIR_EN = ['above', 'below', 'to the left of', 'to the right of'];
const DIR_RU = ['Выше', 'Ниже', 'Левее', 'Правее'];

// Brute force: the size of every island by a plain search over the map, biggest first.
const SIZES = ((): number[] => {
  const seen = new Set<string>();
  const sizes: number[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (!isLand(r, c) || seen.has(key(r, c))) continue;
      seen.add(key(r, c));
      const queue: [number, number][] = [[r, c]];
      let n = 0;
      for (let i = 0; i < queue.length; i++) {
        n++;
        const [a, b] = queue[i] as [number, number];
        for (const [x, y] of around(a, b, ROWS, COLS))
          if (isLand(x, y) && !seen.has(key(x, y))) {
            seen.add(key(x, y));
            queue.push([x, y]);
          }
      }
      sizes.push(n);
    }
  return sizes.sort((a, b) => b - a);
})();
const ANSWER = SIZES[0] ?? 0;

type Call = { r: number; c: number; size: number | null; nr: number | null; nc: number | null };
type View = { returned: Record<string, number>; stack: Call[]; scan: [number, number] | null; best: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const water = new Set<string>();
  const returned: Record<string, number> = {};
  const stack: Call[] = [];
  let best: number | null = null;
  let row: number | null = null;
  let col: number | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const t = stack.at(-1);
    f.push({
      line,
      vars: [
        ['grid', `${ROWS} × ${COLS}`],
        ['best', show(best)],
        ['row', show(row)],
        ['col', show(col)],
        ['r', show(t?.r)],
        ['c', show(t?.c)],
        ['size', show(t?.size)],
        ['nr', show(t?.nr)],
        ['nc', show(t?.nc)],
      ],
      cap: T(en, ru),
      view: { returned: { ...returned }, stack: stack.map((x) => ({ ...x })), scan: row === null || col === null ? null : [row, col], best },
      calls: calls.snapshot(),
    });
  };
  const land = (r: number, c: number): boolean => isLand(r, c) && !water.has(key(r, c));

  const area = (r: number, c: number): number => {
    const me: Call = { r, c, size: null, nr: null, nc: null };
    stack.push(me);
    const record = calls.enter('area', `${r}, ${c}`);
    water.add(key(r, c));
    push(8, `Enter area${at(r, c)}: turn it into water, so no other call counts it again`, `Входим в area${at(r, c)}: превращаем её в воду, чтобы другой вызов её не посчитал`);
    me.size = 1;
    push(9, 'size = 1: the cell itself', 'size = 1: сама клетка');
    let back = false;
    const parts: number[] = [];
    DIRS.forEach(([dr, dc], d) => {
      const nr = r + dr;
      const nc = c + dc;
      if (!land(nr, nc)) return;
      me.nr = nr;
      me.nc = nc;
      push(
        10,
        `${back ? `Back in area${at(r, c)}. ` : ''}Land ${DIR_EN[d]} ${at(r, c)}: ${at(nr, nc)}`,
        `${back ? `Снова в area${at(r, c)}. ` : ''}${DIR_RU[d]} ${at(r, c)} — суша: ${at(nr, nc)}`,
      );
      push(11, `Add the area of the land behind it: area${at(nr, nc)}`, `Добавляем площадь суши за ней: area${at(nr, nc)}`);
      const got = area(nr, nc);
      const was = me.size ?? 0;
      me.size = was + got;
      parts.push(got);
      calls.back(`size = ${was} + ${got}`);
      push(
        11,
        `Back in area${at(r, c)}: area${at(nr, nc)} returned ${got}, size = ${was} + ${got} = ${me.size}`,
        `Снова в area${at(r, c)}: area${at(nr, nc)} вернул ${got}, size = ${was} + ${got} = ${me.size}`,
      );
      back = true;
    });
    me.nr = null;
    me.nc = null;
    const size = me.size;
    record.ret = String(size);
    returned[key(r, c)] = size;
    push(
      12,
      back ? `No more land around ${at(r, c)}: return size = 1 + ${parts.join(' + ')} = ${size}` : `No land around ${at(r, c)}: return 1, the cell alone`,
      back ? `Вокруг ${at(r, c)} суши больше нет: возвращаем size = 1 + ${parts.join(' + ')} = ${size}` : `Вокруг ${at(r, c)} суши нет: возвращаем 1, одну клетку`,
    );
    stack.pop();
    calls.leave();
    return size;
  };

  const root = calls.enter('maxArea', 'grid');
  best = 0;
  push(1, 'No island measured yet: best = 0', 'Ни одного острова ещё не измерили: best = 0');
  for (let i = 0; i < ROWS; i++)
    for (let j = 0; j < COLS; j++) {
      row = i;
      col = j;
      if (!land(i, j)) {
        push(
          3,
          isLand(i, j) ? `${at(i, j)} was land, but an area call turned it into water: skip it` : `${at(i, j)} is water, skip it`,
          isLand(i, j) ? `${at(i, j)} была сушей, но вызов area превратил её в воду: пропускаем` : `${at(i, j)} — вода, пропускаем`,
        );
        continue;
      }
      push(3, `${at(i, j)} is land: an island nobody has measured`, `${at(i, j)} — суша: остров, который ещё никто не измерил`);
      push(4, `Measure it: area${at(i, j)}`, `Измеряем его: area${at(i, j)}`);
      const got = area(i, j);
      const was = best;
      best = Math.max(was, got);
      calls.back(`best = ${best}`);
      push(
        4,
        got > was
          ? `area${at(i, j)} returned ${got}: best = max(${was}, ${got}) = ${best}, the biggest island so far`
          : `area${at(i, j)} returned ${got}: best = max(${was}, ${got}) = ${best}, it stays`,
        got > was
          ? `area${at(i, j)} вернул ${got}: best = max(${was}, ${got}) = ${best}, самый большой остров на сейчас`
          : `area${at(i, j)} вернул ${got}: best = max(${was}, ${got}) = ${best}, не меняется`,
      );
    }
  root.ret = String(best);
  push(5, `Every cell checked: the biggest island has ${best} cells`, `Все клетки проверены: в самом большом острове ${best} клеток`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.stack.at(-1);
  const on = new Set(view.stack.map((x) => key(x.r, x.c)));
  const sizeOf = new Map(view.stack.map((x) => [key(x.r, x.c), x.size]));
  const grid = drawGrid({
    rows: ROWS,
    cols: COLS,
    look: (r, c): [CellState, unknown] => {
      if (!isLand(r, c)) return ['out', '~'];
      const k = key(r, c);
      const ret = view.returned[k];
      const label = ret !== undefined ? `↑${ret}` : (sizeOf.get(k) ?? null);
      if (top) {
        if (top.r === r && top.c === c) return ['cur', label];
        if (top.nr === r && top.nc === c && ret === undefined) return ['alt', label];
      } else if (view.scan && view.scan[0] === r && view.scan[1] === c) return ['cur', label];
      if (on.has(k)) return ['fr', label];
      return [ret !== undefined ? 'done' : 'new', label];
    },
  });
  let s = grid.svg;
  if (view.best !== null) s += text(grid.right + 16, 24 + 17, `best = ${view.best}`, 'th', 'start');
  s += callRow(lang, view.stack.map((x) => short(x.r, x.c)), grid.bottom + 16);
  return svg(grid.bottom + 54, s);
}

const walkthrough: Walkthrough<View> = {
  slug: 'max-area-of-island',
  pattern: 'dfs',
  titleRu: 'Максимальная площадь острова',
  hook: T('DFS from each land cell sinks it as it counts and adds the areas its calls return: O(rows × cols).', 'DFS из каждой клетки суши топит её при подсчёте и складывает площади от вызовов — O(rows × cols).'),
  retold: T(
    `You get a map of land and water cells. Land cells that touch by a side form one island, and its area is the number of its cells. Find the area of the biggest island, or 0 if there is no land. Our map has 4 rows: # # . #, . . # ., . # # #, # . # . (# is land) — the answer is ${ANSWER}: the plus in the middle; the other islands have 2, 1 and 1 cells.`,
    `Дана карта из клеток суши и воды. Клетки суши, которые касаются стороной, — один остров, а его площадь — число его клеток. Нужно найти площадь самого большого острова или 0, если суши нет. На нашей карте 4 строки: # # . #, . . # ., . # # #, # . # . (# — суша) — ответ ${ANSWER}: плюс в середине; у остальных островов 2, 1 и 1 клетка.`,
  ),
  example: T(
    'find the biggest island on a map where it is found third and branches out in three directions from its centre.',
    'найти самый большой остров на карте, где он находится третьим и расходится от центра в три стороны.',
  ),
  why: {
    en: [
      'The area of the land reachable from a cell is 1 for the cell plus the areas reachable from its land neighbours, so each call adds up what its calls return.',
      'A cell becomes water as soon as a call enters it, so no other call counts it twice, even where branches of an island meet.',
      'Each island is measured whole by one call from the scan, so comparing those results with best finds the biggest.',
    ],
    ru: [
      'Площадь суши, достижимой из клетки, — это 1 за саму клетку плюс площади, достижимые из соседней суши, поэтому каждый вызов складывает то, что вернули его вызовы.',
      'Клетка становится водой, как только в неё входит вызов, поэтому другой вызов её не посчитает, даже там, где ветви острова сходятся.',
      'Каждый остров целиком измеряет один вызов из прохода по карте, поэтому сравнение этих результатов с best находит самый большой.',
    ],
  },
  complexity: T(
    'Time O(rows × cols): each cell is scanned once and each land cell is entered once. Memory O(rows × cols) at worst, for a call stack as deep as one long island.',
    'Время O(rows × cols): каждую клетку проходим один раз, и в каждую клетку суши входим один раз. Память O(rows × cols) в худшем случае — на стек вызовов глубиной в один длинный остров.',
  ),
  code: [
    'function maxArea(grid):',
    '    best = 0',
    '    for each cell (row, col), row by row:',
    '        if grid[row][col] is land:',
    '            best = max(best, area(row, col))',
    '    return best',
    '',
    'function area(r, c):',
    '    grid[r][c] = water      // so it is counted once',
    '    size = 1',
    '    for each land neighbour (nr, nc):',
    '        size = size + area(nr, nc)',
    '    return size',
  ],
  legend: [
    ['new', T('land, not measured yet', 'суша, ещё не измерена')],
    ['out', T('water from the start', 'вода с самого начала')],
    ['fr', T('on the call stack, size so far inside', 'в стеке вызовов, внутри — size на сейчас')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('land next to it, measured next', 'соседняя суша, её измеряем следующей')],
    ['done', T('turned into water, ↑ the area its call returned', 'стала водой, ↑ — площадь, которую вернул её вызов')],
  ],
  // A flood that counts the cells it takes off a stack, without recursion (MAR-288): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/max-area-of-island.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'best')?.[1]);
    return last?.line === 5 && got === ANSWER ? { ok: true } : { ok: false, msg: `best ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
