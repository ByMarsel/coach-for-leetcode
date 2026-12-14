// 200. Number of Islands without recursion (MAR-288), on the same map as the recursive walkthrough. The flood of an island
// keeps its cells to visit on a stack of its own: a cell goes into seen the moment it is pushed, so it is pushed once. The
// stack takes the cells in the same order as the calls did (down, right, then up the U to (0, 2)), and the answer is 2.
import { T, show, svg } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { DIRS, at, drawGrid, islandsEn, islandsRu, key, short, todoRow } from '../grid-drawing.ts';

const GRID = ['#.#.', '#.#.', '###.', '...#'];
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const isLand = (r: number, c: number): boolean => GRID[r]?.[c] === '#';
const DIR_EN = ['above', 'below', 'to the left of', 'to the right of'];
const DIR_RU = ['Выше', 'Ниже', 'Левее', 'Правее'];

// Brute force: count the land cells that have no land above them or to their left in the same island, by labelling
// each land cell with the smallest cell its island holds, found by repeating until nothing changes.
const ANSWER = ((): number => {
  const label = new Map<string, number>();
  GRID.forEach((line, r) => [...line].forEach((ch, c) => ch === '#' && label.set(key(r, c), r * COLS + c)));
  for (let changed = true; changed; ) {
    changed = false;
    for (const [k, v] of label) {
      const [r, c] = k.split(',').map(Number) as [number, number];
      for (const [dr, dc] of DIRS) {
        const n = label.get(key(r + dr, c + dc));
        if (n !== undefined && n < v) {
          label.set(k, n);
          changed = true;
        }
      }
    }
  }
  return new Set(label.values()).size;
})();

type Cell = [number, number];
type View = {
  island: Record<string, number>;
  stack: Cell[];
  // The cell just taken off the stack, and the neighbour just pushed.
  cur: Cell | null;
  pushed: Cell | null;
  scan: Cell | null;
  islands: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const island: Record<string, number> = {};
  const upFrom: Record<string, string> = {};
  const stack: Cell[] = [];
  let islands: number | null = null;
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
        ['islands', show(islands)],
        ['row', show(row)],
        ['col', show(col)],
        ['stack', `[${stack.map(([a, b]) => at(a, b)).join(', ')}]`],
        ['r', show(cur?.[0])],
        ['c', show(cur?.[1])],
        ['nr', show(nb?.[0])],
        ['nc', show(nb?.[1])],
      ],
      cap: T(en, ru),
      view: { island: { ...island }, stack: stack.map((x) => [...x] as Cell), cur, pushed, scan: row === null || col === null ? null : [row, col], islands },
    });
    pushed = null;
  };
  const ahead = (r: number, c: number): boolean => row !== null && col !== null && (r > row || (r === row && c > col));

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
      if (was !== undefined) {
        const from = upFrom[key(i, j)];
        push(
          4,
          from
            ? `${at(i, j)} is land, but already in seen: the flood came up to it from ${from}, so it is part of island ${was}. Not a new island`
            : `${at(i, j)} is land, but already in seen: island ${was} reached it. Not a new island`,
          from
            ? `${at(i, j)} — суша, но уже в seen: заливка поднялась к ней из ${from}, значит, это часть острова ${was}. Не новый остров`
            : `${at(i, j)} — суша, но уже в seen: до неё дошёл остров ${was}. Это не новый остров`,
        );
        continue;
      }
      push(4, `${at(i, j)} is land and not in seen: a new island`, `${at(i, j)} — суша, и её нет в seen: новый остров`);
      islands++;
      push(5, `Count it: islands = ${islands}`, `Считаем его: islands = ${islands}`);
      island[key(i, j)] = islands;
      push(6, `Add ${at(i, j)} to seen now, before it is pushed: no cell goes on the stack twice`, `Добавляем ${at(i, j)} в seen сразу, ещё до стека: ни одна клетка не попадёт в стек дважды`);
      stack.push([i, j]);
      pushed = [i, j];
      push(7, `stack = [${at(i, j)}]: the cells of this island still to look around`, `stack = [${at(i, j)}]: клетки этого острова, вокруг которых ещё не смотрели`);
      for (;;) {
        cur = null;
        nb = null;
        if (!stack.length) {
          push(8, `The stack is empty: island ${islands} is all in seen`, `Стек пуст: весь остров ${islands} в seen`);
          break;
        }
        push(8, `The stack holds ${stack.length === 1 ? 'one cell' : `${stack.length} cells`}: go on`, `В стеке ${stack.length === 1 ? 'одна клетка' : `${stack.length} клетки`}: продолжаем`);
        const [r, c] = stack.pop() as Cell;
        cur = [r, c];
        push(9, `Take ${at(r, c)} off the top of the stack`, `Снимаем ${at(r, c)} с вершины стека`);
        DIRS.forEach(([dr, dc], d) => {
          const nr = r + dr;
          const nc = c + dc;
          if (!isLand(nr, nc) || island[key(nr, nc)] !== undefined) return;
          nb = [nr, nc];
          const up = d === 0 && ahead(nr, nc);
          push(
            10,
            up
              ? `Unseen land ${DIR_EN[d]} ${at(r, c)}: ${at(nr, nc)}. The scan has not got to it yet, but it is part of this island`
              : `Unseen land ${DIR_EN[d]} ${at(r, c)}: ${at(nr, nc)}`,
            up
              ? `${DIR_RU[d]} ${at(r, c)} — суша, которой нет в seen: ${at(nr, nc)}. Проход по строкам до неё ещё не дошёл, но клетка — часть этого острова`
              : `${DIR_RU[d]} ${at(r, c)} — суша, которой нет в seen: ${at(nr, nc)}`,
          );
          if (up) upFrom[key(nr, nc)] = at(r, c);
          island[key(nr, nc)] = islands ?? 0;
          push(11, `Add ${at(nr, nc)} to seen`, `Добавляем ${at(nr, nc)} в seen`);
          stack.push([nr, nc]);
          pushed = [nr, nc];
          push(12, `Push ${at(nr, nc)}: its neighbours are looked at when it comes off the stack`, `Кладём ${at(nr, nc)} в стек: её соседей посмотрим, когда снимем её со стека`);
        });
        nb = null;
        const corner = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
          .map(([dr, dc]) => [r + (dr ?? 0), c + (dc ?? 0)] as const)
          .find(([a, b]) => isLand(a, b) && island[key(a, b)] === undefined);
        const lead = `No unseen land around ${at(r, c)}`;
        const leadRu = `Рядом с ${at(r, c)} вся суша уже в seen`;
        push(
          10,
          corner ? `${lead}. ${at(...corner)} touches it only by a corner, and that does not count` : lead,
          corner ? `${leadRu}. ${at(...corner)} касается её только углом, а это не считается` : leadRu,
        );
      }
    }
  row = null;
  col = null;
  push(13, `Every cell checked: ${islandsEn(islands)}, the same as with recursion, and no call stack`, `Все клетки проверены: ${islandsRu(islands)}, как и с рекурсией, но без стека вызовов`);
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
      const n = view.island[key(r, c)] ?? null;
      if (is(view.cur, r, c)) return ['cur', n];
      if (is(view.pushed, r, c)) return ['alt', n];
      if (!view.cur && view.stack.length === 0 && is(view.scan, r, c)) return ['cur', n];
      if (on.has(key(r, c))) return ['fr', n];
      return [n === null ? 'new' : 'done', n];
    },
  });
  const items = view.stack.map(([r, c]): [string, CellState] => [short(r, c), is(view.pushed, r, c) ? 'alt' : 'fr']);
  const s = grid.svg + todoRow(lang === 'ru' ? 'стек' : 'stack', lang === 'ru' ? 'вершина справа' : 'top on the right', items, grid.bottom + 16, 'stack');
  return svg(grid.bottom + 54, s, 'map with a U-shaped island and one cell touching it by a corner');
}

const alt: AltRun<View> = {
  example: T(
    'count the islands on the same map without recursion: each island is flooded from a stack of cells still to look around.',
    'посчитать острова на той же карте без рекурсии: каждый остров заливаем из стека клеток, вокруг которых ещё не смотрели.',
  ),
  why: {
    en: [
      'The stack holds the same cells the call stack would wait on: popping a cell and pushing its unseen land neighbours reaches every cell joined to the first one by sides, up included.',
      'A cell goes into seen the moment it is pushed, not when it is popped, so no cell is pushed twice, even where two cells of the island share a neighbour.',
      'As with recursion, the scan starts a new island only at land not yet in seen, so each island is counted once.',
    ],
    ru: [
      'В стеке лежат те же клетки, на которых ждал бы стек вызовов: снимаем клетку, кладём её соседнюю сушу не из seen — и доходим до каждой клетки, связанной с первой сторонами, в том числе вверх.',
      'Клетка попадает в seen в момент, когда её кладут в стек, а не когда снимают, поэтому ни одна клетка не попадёт в стек дважды, даже если у двух клеток острова общий сосед.',
      'Как и с рекурсией, проход начинает новый остров только на суше, которой ещё нет в seen, поэтому каждый остров считается один раз.',
    ],
  },
  complexity: T(
    'Time O(rows × cols): each cell is scanned once, and each land cell is pushed and popped once. Memory O(rows × cols) for seen and the stack; no call stack, so a long island cannot overflow it.',
    'Время O(rows × cols): каждую клетку проходим один раз, а каждую клетку суши один раз кладём в стек и снимаем. Память O(rows × cols) на seen и стек; стека вызовов нет, и длинный остров его не переполнит.',
  ),
  code: [
    'function numIslands(grid):',
    '    seen = empty set',
    '    islands = 0',
    '    for each cell (row, col), row by row:',
    '        if (row, col) is land and not in seen:',
    '            islands = islands + 1',
    '            seen.add((row, col))',
    '            stack = [(row, col)]',
    '            while stack is not empty:',
    '                (r, c) = stack.pop()',
    '                for each unseen land neighbour (nr, nc):',
    '                    seen.add((nr, nc))',
    '                    stack.push((nr, nc))',
    '    return islands',
  ],
  legend: [
    ['new', T('land, not seen yet', 'суша, ещё не в seen')],
    ['out', T('water', 'вода')],
    ['fr', T('seen, waiting on the stack', 'в seen, ждёт в стеке')],
    ['cur', T('cell just taken off the stack', 'клетка, только что снятая со стека')],
    ['alt', T('neighbour just pushed', 'сосед, только что положенный в стек')],
    ['done', T('seen and looked around, its island’s number inside', 'в seen, вокруг посмотрели, внутри — номер острова')],
  ],
  frames,
  render,
  answer: (fs) => show(fs.at(-1)?.view.islands),
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.islands;
    return last?.line === 13 && got === ANSWER && last.view.stack.length === 0 ? { ok: true } : { ok: false, msg: `islands ${got}, brute force ${ANSWER}` };
  },
};

export default alt;
