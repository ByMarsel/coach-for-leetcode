import { W, T, svg, text, cell, row, show } from './core.ts';
import type { CellState, Frame, Text, Variant } from './core.ts';

type View = { states: CellState[][]; dist: (number | null)[][]; queue: string[] };

const GRID = ['....', '###.', '....', '....'];
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const DIRS: [number, number, Text][] = [
  [-1, 0, T('above', 'сверху')],
  [1, 0, T('below', 'снизу')],
  [0, -1, T('to the left', 'слева')],
  [0, 1, T('to the right', 'справа')],
];
const CW = 34;
const GAP = 4;
const GX = (W - (COLS * CW + (COLS - 1) * GAP)) / 2;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CW + GAP);
const QY = Y(ROWS) - GAP + 16;
const isOpen = (r: number, c: number): boolean => GRID[r]?.[c] === '.';
const at = (r: number, c: number): string => `(${r}, ${c})`;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const stepsEn = (n: number): string => `${n} ${n === 1 ? 'step' : 'steps'}`;
const stepsRu = (n: number): string => `${n} ${ruPlural(n, 'шаг', 'шага', 'шагов')}`;
const fmtDist = (t: (number | null)[][] | null): string =>
  t ? `[${t.map((line) => `[${line.map((v) => (v === null ? '–' : v)).join(', ')}]`).join(', ')}]` : show(null);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const taken = new Set<string>();
  let dist: (number | null)[][] | null = null;
  let queue: [number, number][] | null = null;
  let r: number | null = null;
  let c: number | null = null;
  let nr: number | null = null;
  let nc: number | null = null;
  const vars = (): [string, string][] => [
    ['dist', fmtDist(dist)],
    ['queue', show(queue?.map(([a, b]) => at(a, b)))],
    ['r', show(r)],
    ['c', show(c)],
    ['nr', show(nr)],
    ['nc', show(nc)],
  ];
  const view = (): View => {
    const d = (dist ?? []).map((line) => [...line]);
    const states = GRID.map((line, i) =>
      [...line].map((ch, j): CellState =>
        ch !== '.'
          ? 'out'
          : i === nr && j === nc
            ? 'alt'
            : taken.has(at(i, j))
              ? 'done'
              : i === r && j === c
                ? 'cur'
                : (d[i]?.[j] ?? null) !== null
                  ? 'fr'
                  : 'new',
      ),
    );
    return { states, dist: d, queue: (queue ?? []).map(([a, b]) => at(a, b)) };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };
  const get = (t: (number | null)[][], i: number, j: number): number | null => t[i]?.[j] ?? null;

  dist = GRID.map((line) => [...line].map((): number | null => null));
  push(1, 'No cell is reached yet: every distance is none', 'Пока ни одна клетка не достигнута: все расстояния none');
  const first = dist[0];
  if (first) first[0] = 0;
  push(2, 'The start (0, 0) is 0 steps away', 'До старта (0, 0) — 0 шагов');
  queue = [[0, 0]];
  push(3, 'Put the start (0, 0) in the queue', 'Кладём старт (0, 0) в очередь');
  for (;;) {
    if (r !== null && c !== null) taken.add(at(r, c));
    if (!queue.length) {
      r = null;
      c = null;
      push(4, 'The queue is empty', 'Очередь пуста');
      break;
    }
    const n = queue.length;
    push(
      4,
      `The queue is not empty: ${n} ${n === 1 ? 'cell' : 'cells'} waiting`,
      `Очередь не пуста: ${n % 10 === 1 && n % 100 !== 11 ? 'ждёт' : 'ждут'} ${n} ${ruPlural(n, 'клетка', 'клетки', 'клеток')}`,
    );
    const head = queue.shift();
    if (!head) break;
    const [cr, cc] = head;
    r = cr;
    c = cc;
    nr = null;
    nc = null;
    const d = get(dist, cr, cc) ?? 0;
    push(
      5,
      d === 0 ? `Take the start ${at(r, c)} from the front` : `Take ${at(r, c)} from the front: ${stepsEn(d)} from the start`,
      d === 0 ? `Берём старт ${at(r, c)} из начала очереди` : `Берём ${at(r, c)} из начала очереди: ${stepsRu(d)} от старта`,
    );
    if (r === ROWS - 1 && c === COLS - 1) {
      push(6, `${at(r, c)} is the bottom-right cell, the target`, `${at(r, c)} — правая нижняя клетка, это цель`);
      push(
        7,
        `Stop: cells leave the queue nearest first, so ${d} is the shortest distance`,
        `Останавливаемся: клетки выходят из очереди от ближних к дальним, значит ${d} — кратчайшее расстояние`,
      );
      break;
    }
    push(6, `${at(r, c)} is not the bottom-right cell`, `${at(r, c)} — не правая нижняя клетка`);
    for (const [dr, dc, dir] of DIRS) {
      if (!isOpen(cr + dr, cc + dc)) continue;
      nr = cr + dr;
      nc = cc + dc;
      push(8, `Open neighbour ${dir.en}: ${at(nr, nc)}`, `Открытый сосед ${dir.ru}: ${at(nr, nc)}`);
      const seen = get(dist, nr, nc);
      if (seen !== null) {
        push(9, `${at(nr, nc)} already has a distance: ${seen}`, `У ${at(nr, nc)} уже есть расстояние: ${seen}`);
        push(10, `Skip ${at(nr, nc)}: it was queued before`, `Пропускаем ${at(nr, nc)}: она уже была в очереди`);
        continue;
      }
      push(9, `${at(nr, nc)} has no distance yet`, `У ${at(nr, nc)} ещё нет расстояния`);
      const line = dist[nr];
      if (line) line[nc] = d + 1;
      push(
        11,
        `Set its distance now, one more than ${at(r, c)}: ${d} + 1 = ${d + 1}`,
        `Сразу ставим расстояние на 1 больше, чем у ${at(r, c)}: ${d} + 1 = ${d + 1}`,
      );
      queue.push([nr, nc]);
      push(12, `Put ${at(nr, nc)} at the back of the queue`, `Кладём ${at(nr, nc)} в конец очереди`);
    }
    nr = null;
    nc = null;
  }
  const answer = get(dist, ROWS - 1, COLS - 1);
  const target = at(ROWS - 1, COLS - 1);
  push(
    13,
    answer === null ? `${target} cannot be reached: return none` : `Return dist[${ROWS - 1}][${COLS - 1}] = ${answer}: ${stepsEn(answer)} around the wall`,
    answer === null ? `До ${target} не дойти: возвращаем none` : `Возвращаем dist[${ROWS - 1}][${COLS - 1}] = ${answer}: ${stepsRu(answer)} в обход стены`,
  );
  return f;
}

const variant: Variant<View> = {
  id: 'grid',
  label: T('Grid', 'Сетка'),
  example: T(
    'what is the fewest steps from the top-left cell to the bottom-right one, going around the walls? You can move up, down, left or right. Answer: 6.',
    'за какое наименьшее число шагов можно дойти от левой верхней клетки до правой нижней в обход стен? Ходить можно вверх, вниз, влево и вправо. Ответ: 6.',
  ),
  idea: T(
    'The same, but on a grid: cells are vertices and neighbouring cells are connected. The wave spreads from the start, and the step at which it reaches a cell is the shortest distance to it.',
    'То же, но на сетке: клетки — это вершины, а соседние клетки связаны. Волна расходится от старта, и шаг, на котором она дошла до клетки, — это кратчайшее расстояние до неё.',
  ),
  how: {
    en: [
      'Treat each open cell as a node: its neighbours are the cells above, below, left and right that are inside the grid and not walls.',
      'Keep a dist table filled with none. Set the start to 0 and put it in the queue.',
      'Take a cell from the front. Give each neighbour with no distance yet one more than this cell, and put it at the back.',
      'Stop when the target leaves the queue: its distance is final. A cell that is never reached keeps none.',
      'With several sources, like every rotten orange at once, put them all in the queue at distance 0 before the loop starts.',
    ],
    ru: [
      'Считай каждую открытую клетку вершиной: её соседи — клетки сверху, снизу, слева и справа, которые внутри сетки и не стены.',
      'Заведи таблицу dist, заполненную none. Поставь старту 0 и положи его в очередь.',
      'Бери клетку из начала. Каждому соседу без расстояния ставь на 1 больше, чем у неё, и клади его в конец.',
      'Останавливайся, когда цель выходит из очереди: её расстояние уже окончательное. Клетка, до которой не дошли, остаётся none.',
      'Если источников несколько, например все гнилые апельсины сразу, положи их все в очередь с расстоянием 0 до начала цикла.',
    ],
  },
  code: [
    'function shortestPath(grid):',
    '    dist = table filled with none',
    '    dist[0][0] = 0',
    '    queue = [(0, 0)]',
    '    while queue is not empty:',
    '        (r, c) = queue.popFront()',
    '        if (r, c) is the last cell:',
    '            break  // its dist is final',
    '        for each open neighbour (nr, nc):',
    '            if dist[nr][nc] is not none:',
    '                continue',
    '            dist[nr][nc] = dist[r][c] + 1',
    '            queue.pushBack((nr, nc))',
    '    return dist[last row][last col]',
  ],
  legend: [
    ['new', T('not reached', 'не достигнута')],
    ['fr', T('in the queue', 'в очереди')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('neighbour being checked', 'проверяемый сосед')],
    ['done', T('done', 'готова')],
    ['out', T('wall', 'стена')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 11, c, 'ts');
    for (let r = 0; r < ROWS; r++) s += text(GX - 11, Y(r) + CW / 2, r, 'ts');
    view.states.forEach((line, r) =>
      line.forEach((st, c) => (s += cell(X(c), Y(r), CW, CW, st, isOpen(r, c) ? (view.dist[r]?.[c] ?? null) : '#'))),
    );
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, QY, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 112, w: 48 });
    return svg(QY + 38, s);
  },
  check(fs) {
    const best: (number | null)[][] = GRID.map((line, i) => [...line].map((_, j) => (i === 0 && j === 0 ? 0 : null)));
    for (let changed = true; changed; ) {
      changed = false;
      for (let i = 0; i < ROWS; i++)
        for (let j = 0; j < COLS; j++) {
          const here = best[i]?.[j] ?? null;
          if (!isOpen(i, j) || here === null) continue;
          for (const [di, dj] of DIRS) {
            const line = best[i + di];
            if (!line || !isOpen(i + di, j + dj)) continue;
            const there = line[j + dj] ?? null;
            if (there === null || here + 1 < there) {
              line[j + dj] = here + 1;
              changed = true;
            }
          }
        }
    }
    const want = best[ROWS - 1]?.[COLS - 1] ?? null;
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'dist')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no dist in the last step' };
    const table: (number | null)[][] = JSON.parse(shown.replaceAll('–', 'null'));
    const got = table[ROWS - 1]?.[COLS - 1] ?? null;
    if (got !== want) return { ok: false, msg: `dist ${got}, brute force ${want}` };
    for (let i = 0; i < ROWS; i++)
      for (let j = 0; j < COLS; j++) {
        const v = table[i]?.[j] ?? null;
        if (v !== null && v !== best[i]?.[j]) return { ok: false, msg: `dist${at(i, j)} ${v}, brute force ${best[i]?.[j] ?? null}` };
      }
    return { ok: true };
  },
};

export default variant;
