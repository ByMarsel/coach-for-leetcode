// 695. Max Area of Island without recursion (MAR-288), on the same map as the recursive walkthrough. Each island is
// flooded from a stack: a cell turns into water when it is pushed, and size grows by 1 when it comes off the stack, so
// no area has to come back up from calls. On the plus the centre pushes three arms at once, and the stack holds them.
import { T, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { DIRS, around, at, drawGrid, key, short, todoRow } from '../grid-drawing.ts';

const GRID = ['##.#', '..#.', '.###', '#.#.'];
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const isLand = (r: number, c: number): boolean => GRID[r]?.[c] === '#';
const DIR_EN = ['above', 'below', 'to the left of', 'to the right of'];
const DIR_RU = ['Выше', 'Ниже', 'Левее', 'Правее'];

// Brute force: the size of every island by a plain search over the map.
const ANSWER = ((): number => {
  const seen = new Set<string>();
  let best = 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (!isLand(r, c) || seen.has(key(r, c))) continue;
      seen.add(key(r, c));
      const queue: [number, number][] = [[r, c]];
      for (let i = 0; i < queue.length; i++) {
        const [a, b] = queue[i] as [number, number];
        for (const [x, y] of around(a, b, ROWS, COLS))
          if (isLand(x, y) && !seen.has(key(x, y))) {
            seen.add(key(x, y));
            queue.push([x, y]);
          }
      }
      best = Math.max(best, queue.length);
    }
  return best;
})();

type Cell = [number, number];
type View = {
  // The number each counted cell got in its island's count, by key; water: cells turned into water so far.
  counted: Record<string, number>;
  water: string[];
  stack: Cell[];
  cur: Cell | null;
  // The land neighbour the step looks at, and the cell just pushed.
  nb: Cell | null;
  pushed: Cell | null;
  scan: Cell | null;
  size: number | null;
  best: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const water = new Set<string>();
  const counted: Record<string, number> = {};
  const stack: Cell[] = [];
  let best: number | null = null;
  let size: number | null = null;
  let row: number | null = null;
  let col: number | null = null;
  let cur: Cell | null = null;
  let nb: Cell | null = null;
  let pushed: Cell | null = null;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['grid', `${ROWS} × ${COLS}`],
        ['best', show(best)],
        ['row', show(row)],
        ['col', show(col)],
        ['size', show(size)],
        ['stack', `[${stack.map(([a, b]) => at(a, b)).join(', ')}]`],
        ['r', show(cur?.[0])],
        ['c', show(cur?.[1])],
        ['nr', show(nb?.[0])],
        ['nc', show(nb?.[1])],
      ],
      cap: T(en, ru),
      view: { counted: { ...counted }, water: [...water], stack: stack.map((x) => [...x] as Cell), cur, nb, pushed, scan: row === null || col === null ? null : [row, col], size, best },
    });
    pushed = null;
  };
  const land = (r: number, c: number): boolean => isLand(r, c) && !water.has(key(r, c));

  best = 0;
  push(1, 'No island measured yet: best = 0', 'Ни одного острова ещё не измерили: best = 0');
  for (let i = 0; i < ROWS; i++)
    for (let j = 0; j < COLS; j++) {
      row = i;
      col = j;
      cur = null;
      if (!land(i, j)) {
        push(
          3,
          isLand(i, j) ? `${at(i, j)} was land, but a flood turned it into water: skip it` : `${at(i, j)} is water, skip it`,
          isLand(i, j) ? `${at(i, j)} была сушей, но заливка превратила её в воду: пропускаем` : `${at(i, j)} — вода, пропускаем`,
        );
        continue;
      }
      push(3, `${at(i, j)} is land: an island nobody has measured`, `${at(i, j)} — суша: остров, который ещё никто не измерил`);
      water.add(key(i, j));
      push(4, `Turn ${at(i, j)} into water before it is pushed, so it is counted once`, `Превращаем ${at(i, j)} в воду ещё до стека, чтобы посчитать её один раз`);
      size = 0;
      push(5, 'size = 0: no cell of this island counted yet', 'size = 0: ни одной клетки этого острова ещё не посчитали');
      stack.push([i, j]);
      pushed = [i, j];
      push(6, `stack = [${at(i, j)}]: the cells of this island still to count`, `stack = [${at(i, j)}]: клетки этого острова, которые ещё считать`);
      for (;;) {
        cur = null;
        nb = null;
        if (!stack.length) {
          push(7, `The stack is empty: the island has ${size} ${size === 1 ? 'cell' : 'cells'}`, `Стек пуст: в острове ${size} ${size === 1 ? 'клетка' : size < 5 ? 'клетки' : 'клеток'}`);
          break;
        }
        push(7, `The stack holds ${stack.length === 1 ? 'one cell' : `${stack.length} cells`}: go on`, `В стеке ${stack.length === 1 ? 'одна клетка' : `${stack.length} клетки`}: продолжаем`);
        const [r, c] = stack.pop() as Cell;
        cur = [r, c];
        push(8, `Take ${at(r, c)} off the top of the stack`, `Снимаем ${at(r, c)} с вершины стека`);
        size++;
        counted[key(r, c)] = size;
        push(9, `size = ${size - 1} + 1 = ${size}: ${at(r, c)} is counted`, `size = ${size - 1} + 1 = ${size}: ${at(r, c)} посчитана`);
        let any = false;
        DIRS.forEach(([dr, dc], d) => {
          const nr = r + dr;
          const nc = c + dc;
          if (!land(nr, nc)) return;
          nb = [nr, nc];
          push(10, `Land ${DIR_EN[d]} ${at(r, c)}: ${at(nr, nc)}`, `${DIR_RU[d]} ${at(r, c)} — суша: ${at(nr, nc)}`);
          water.add(key(nr, nc));
          push(11, `Turn ${at(nr, nc)} into water`, `Превращаем ${at(nr, nc)} в воду`);
          stack.push([nr, nc]);
          pushed = [nr, nc];
          push(12, `Push ${at(nr, nc)}: it is counted when it comes off`, `Кладём ${at(nr, nc)} в стек: посчитаем, когда снимем`);
          any = true;
        });
        nb = null;
        push(
          10,
          any ? `No more land around ${at(r, c)}` : `No land around ${at(r, c)}`,
          any ? `Вокруг ${at(r, c)} суши больше нет` : `Вокруг ${at(r, c)} суши нет`,
        );
      }
      const was = best;
      best = Math.max(was, size);
      push(
        13,
        size > was ? `best = max(${was}, ${size}) = ${best}, the biggest island so far` : `best = max(${was}, ${size}) = ${best}, it stays`,
        size > was ? `best = max(${was}, ${size}) = ${best}, самый большой остров на сейчас` : `best = max(${was}, ${size}) = ${best}, не меняется`,
      );
    }
  row = null;
  col = null;
  push(14, `Every cell checked: the biggest island has ${best} cells, as with recursion`, `Все клетки проверены: в самом большом острове ${best} клеток, как и с рекурсией`);
  return f;
}

function render(view: View, lang: ContentLang): string {
  const on = new Set(view.stack.map(([r, c]) => key(r, c)));
  const is = (x: Cell | null, r: number, c: number): boolean => x !== null && x[0] === r && x[1] === c;
  const grid = drawGrid({
    rows: ROWS,
    cols: COLS,
    look: (r, c): [CellState, unknown] => {
      if (!isLand(r, c)) return ['out', '~'];
      const k = key(r, c);
      const n = view.counted[k];
      // A cell turned into water shows ~ until it is counted, then its number in the count.
      const label = n !== undefined ? `#${n}` : view.water.includes(k) ? '~' : null;
      if (is(view.cur, r, c)) return ['cur', label];
      if (is(view.pushed, r, c) || is(view.nb, r, c)) return ['alt', label];
      if (!view.cur && view.stack.length === 0 && is(view.scan, r, c)) return ['cur', label];
      if (on.has(k)) return ['fr', label];
      return [n !== undefined ? 'done' : 'new', label];
    },
  });
  let s = grid.svg;
  if (view.size !== null) s += text(grid.right + 16, 24 + 17, `size = ${view.size}`, 'th', 'start');
  if (view.best !== null) s += text(grid.right + 16, 24 + 55, `best = ${view.best}`, 'th', 'start');
  const items = view.stack.map(([r, c]): [string, CellState] => [short(r, c), is(view.pushed, r, c) ? 'alt' : 'fr']);
  s += todoRow(lang === 'ru' ? 'стек' : 'stack', lang === 'ru' ? 'вершина справа' : 'top on the right', items, grid.bottom + 16, 'stack');
  return svg(grid.bottom + 54, s, 'map with four islands, the biggest a plus');
}

const alt: AltRun<View> = {
  example: T(
    'find the biggest island on the same map without recursion: each island is counted cell by cell off a stack.',
    'найти самый большой остров на той же карте без рекурсии: каждый остров считаем по клетке, снимая их со стека.',
  ),
  why: {
    en: [
      'Popping a cell and pushing its land neighbours reaches every cell of the island, so counting one per pop gives its area: nothing has to be added up on the way back.',
      'A cell turns into water the moment it is pushed, so it is pushed and counted once, even where branches of the island meet.',
      'Each island is flooded whole from one cell of the scan, so comparing its size with best finds the biggest.',
    ],
    ru: [
      'Снимаем клетку, кладём её соседнюю сушу — и доходим до каждой клетки острова, поэтому по единице за снятие получается площадь: складывать на обратном пути ничего не нужно.',
      'Клетка становится водой в момент, когда её кладут в стек, поэтому её кладут и считают один раз, даже там, где ветви острова сходятся.',
      'Каждый остров целиком заливается от одной клетки прохода, поэтому сравнение его размера с best находит самый большой.',
    ],
  },
  complexity: T(
    'Time O(rows × cols): each cell is scanned once, and each land cell is pushed and popped once. Memory O(rows × cols) at worst for the stack, and no call stack.',
    'Время O(rows × cols): каждую клетку проходим один раз, а каждую клетку суши один раз кладём в стек и снимаем. Память O(rows × cols) в худшем случае на стек, а стека вызовов нет.',
  ),
  code: [
    'function maxArea(grid):',
    '    best = 0',
    '    for each cell (row, col), row by row:',
    '        if grid[row][col] is land:',
    '            grid[row][col] = water  // counted once',
    '            size = 0',
    '            stack = [(row, col)]',
    '            while stack is not empty:',
    '                (r, c) = stack.pop()',
    '                size = size + 1',
    '                for each land neighbour (nr, nc):',
    '                    grid[nr][nc] = water',
    '                    stack.push((nr, nc))',
    '            best = max(best, size)',
    '    return best',
  ],
  legend: [
    ['new', T('land, not reached yet', 'суша, ещё не дошли')],
    ['out', T('water from the start', 'вода с самого начала')],
    ['fr', T('turned into water (~), waiting on the stack', 'стала водой (~), ждёт в стеке')],
    ['cur', T('cell just taken off the stack', 'клетка, только что снятая со стека')],
    ['alt', T('land next to it: turned into water (~) and pushed', 'соседняя суша: стала водой (~) и легла в стек')],
    ['done', T('counted, # its number in the count', 'посчитана, # — её номер в счёте')],
  ],
  frames,
  render,
  answer: (fs) => show(fs.at(-1)?.view.best),
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.best;
    return last?.line === 14 && got === ANSWER ? { ok: true } : { ok: false, msg: `best ${got}, brute force ${ANSWER}` };
  },
};

export default alt;
