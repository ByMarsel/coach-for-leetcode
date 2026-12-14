// 1091. Shortest Path in Binary Matrix, on our own example: BFS on a grid where a step goes to any of the 8 cells
// around, diagonals too, and the path is counted in cells. The only way through squeezes diagonally between two walls.
import { W, T, cell, edge, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Text, Walkthrough } from '../core.ts';

// 0 open, 1 blocked.
const GRID = [
  [0, 0, 1, 1],
  [1, 0, 1, 0],
  [1, 1, 0, 1],
  [1, 0, 0, 0],
];
const N = GRID.length;
// The 8 neighbours row by row, the way the run tries them.
const DIRS: [number, number, Text][] = [
  [-1, -1, T('up-left', 'вверх-влево')],
  [-1, 0, T('up', 'вверх')],
  [-1, 1, T('up-right', 'вверх-вправо')],
  [0, -1, T('left', 'влево')],
  [0, 1, T('right', 'вправо')],
  [1, -1, T('down-left', 'вниз-влево')],
  [1, 0, T('down', 'вниз')],
  [1, 1, T('down-right', 'вниз-вправо')],
];
const CW = 40;
const GAP = 4;
const GX = (W - (N * CW + (N - 1) * GAP)) / 2;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CW + GAP);
const QY = Y(N) - GAP + 16;
const isOpen = (r: number, c: number): boolean => GRID[r]?.[c] === 0;
const at = (r: number, c: number): string => `(${r}, ${c})`;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const cellsEn = (n: number): string => `${n} ${n === 1 ? 'cell' : 'cells'}`;
const cellsRu = (n: number): string => `${n} ${ruPlural(n, 'клетка', 'клетки', 'клеток')}`;
const fmtDist = (t: (number | null)[][] | null): string =>
  t ? `[${t.map((line) => `[${line.map((v) => (v === null ? '–' : v)).join(', ')}]`).join(', ')}]` : show(null);

type Move = [number, number, number, number];
type View = { states: CellState[][]; dist: (number | null)[][]; queue: string[]; move: Move | null; path: [number, number][] };

// A diagonal step whose two side cells are both walls: moving only up, down, left and right cannot pass there.
const squeezes = (r: number, c: number, nr: number, nc: number): boolean =>
  r !== nr && c !== nc && !isOpen(r, nc) && !isOpen(nr, c);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const taken = new Set<string>();
  const parent = new Map<string, [number, number]>();
  let dist: (number | null)[][] | null = null;
  let queue: [number, number][] | null = null;
  let r: number | null = null;
  let c: number | null = null;
  let nr: number | null = null;
  let nc: number | null = null;
  let path: [number, number][] = [];
  const vars = (): [string, string][] => [
    ['dist', fmtDist(dist)],
    ['queue', show(queue?.map(([a, b]) => at(a, b)))],
    ['r', show(r)],
    ['c', show(c)],
    ['nr', show(nr)],
    ['nc', show(nc)],
  ];
  const view = (): View => {
    const d = (dist ?? GRID.map((line) => line.map((): number | null => null))).map((line) => [...line]);
    const states = GRID.map((line, i) =>
      line.map((v, j): CellState => {
        if (v !== 0) return 'out';
        if (i === nr && j === nc) return 'alt';
        if (i === r && j === c) return 'cur';
        if (taken.has(at(i, j))) return 'done';
        return (d[i]?.[j] ?? null) !== null ? 'fr' : 'new';
      }),
    );
    const move: Move | null = r !== null && c !== null && nr !== null && nc !== null ? [r, c, nr, nc] : null;
    return { states, dist: d, queue: (queue ?? []).map(([a, b]) => at(a, b)), move, path: [...path] };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };
  const get = (i: number, j: number): number | null => dist?.[i]?.[j] ?? null;
  const last = N - 1;

  if (!isOpen(0, 0) || !isOpen(last, last)) {
    push(1, 'A corner is blocked', 'Угловая клетка закрыта');
    push(2, 'Return -1: no path can start or end there', 'Возвращаем -1: путь не может там начаться или закончиться');
    return f;
  }
  push(1, `Both corners, (0, 0) and ${at(last, last)}, are open`, `Обе угловые клетки, (0, 0) и ${at(last, last)}, открыты`);
  dist = GRID.map((line) => line.map((): number | null => null));
  push(3, 'No cell is reached yet: every dist is none', 'Пока ни одна клетка не достигнута: все dist — none');
  const first = dist[0];
  if (first) first[0] = 1;
  push(4, 'The path counts cells, so the start alone is 1', 'Путь считается в клетках, поэтому один старт — это уже 1');
  queue = [[0, 0]];
  push(5, 'Put the start (0, 0) in the queue', 'Кладём старт (0, 0) в очередь');
  for (;;) {
    if (r !== null && c !== null) taken.add(at(r, c));
    nr = null;
    nc = null;
    if (!queue.length) {
      r = null;
      c = null;
      push(6, 'The queue is empty: the last cell was never reached', 'Очередь пуста: до последней клетки не дошли');
      push(13, 'Return -1', 'Возвращаем -1');
      return f;
    }
    const n = queue.length;
    push(
      6,
      `The queue is not empty: ${cellsEn(n)} waiting`,
      `Очередь не пуста: ${n % 10 === 1 && n % 100 !== 11 ? 'ждёт' : 'ждут'} ${cellsRu(n)}`,
    );
    const head = queue.shift();
    if (!head) break;
    const [cr, cc] = head;
    r = cr;
    c = cc;
    const d = get(cr, cc) ?? 0;
    push(
      7,
      `Take ${at(r, c)} from the front: a path of ${cellsEn(d)} ends there`,
      `Берём ${at(r, c)} из начала очереди: сюда ведёт путь из ${d} ${ruPlural(d, 'клетки', 'клеток', 'клеток')}`,
    );
    if (cr === last && cc === last) {
      push(8, `${at(r, c)} is the last cell`, `${at(r, c)} — последняя клетка`);
      for (let p: [number, number] | undefined = [cr, cc]; p; p = parent.get(at(...p))) path.unshift(p);
      const route = path.map(([a, b]) => at(a, b)).join(' → ');
      push(
        9,
        `Return ${d}: ${route}, ${cellsEn(d)}`,
        `Возвращаем ${d}: ${route}, ${cellsRu(d)}`,
      );
      return f;
    }
    push(8, `${at(r, c)} is not the last cell`, `${at(r, c)} — не последняя клетка`);
    let any = false;
    for (const [dr, dc, dir] of DIRS) {
      const i = cr + dr;
      const j = cc + dc;
      if (!isOpen(i, j) || get(i, j) !== null) continue;
      any = true;
      nr = i;
      nc = j;
      push(
        10,
        squeezes(cr, cc, i, j)
          ? `Diagonal ${dir.en} to ${at(i, j)}, between the walls ${at(cr, j)} and ${at(i, cc)}: no straight step gets through here`
          : `The neighbour ${dir.en} is open and has no dist: ${at(i, j)}`,
        squeezes(cr, cc, i, j)
          ? `По диагонали ${dir.ru} в ${at(i, j)}, между стенами ${at(cr, j)} и ${at(i, cc)}: прямым шагом здесь не пройти`
          : `Шаг ${dir.ru}: ${at(i, j)} открыта и без dist`,
      );
      const line = dist[i];
      if (line) line[j] = d + 1;
      parent.set(at(i, j), [cr, cc]);
      push(11, `One cell longer than ${at(r, c)}: ${d} + 1 = ${d + 1}`, `На одну клетку длиннее, чем до ${at(r, c)}: ${d} + 1 = ${d + 1}`);
      queue.push([i, j]);
      push(12, `Put ${at(i, j)} at the back of the queue`, `Кладём ${at(i, j)} в конец очереди`);
    }
    if (!any) {
      nr = null;
      nc = null;
      push(
        10,
        `Every open cell around ${at(r, c)} already has a dist: nothing new`,
        `У всех открытых клеток вокруг ${at(r, c)} уже есть dist: ничего нового`,
      );
    }
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'shortest-path-in-binary-matrix',
  pattern: 'bfs',
  titleRu: 'Кратчайший путь в бинарной матрице',
  hook: T('BFS through all 8 neighbours, diagonals too; the first arrival at the end is shortest: O(n²).', 'BFS по восьми соседям, включая диагонали; первый приход в последнюю клетку — кратчайший, O(n²).'),
  retold: T(
    `A square grid of 0s and 1s: 0 is open, 1 is blocked. Walk from the top-left cell to the bottom-right one through open cells, stepping to any of the 8 cells around, diagonals too. Return the length of the shortest such path in cells, start and end included, or -1 if there is none. Our example: ${GRID.map((l) => l.join('')).join(' / ')} — the answer is 4.`,
    `Дана квадратная сетка из 0 и 1: 0 — открыто, 1 — закрыто. Нужно пройти от левой верхней клетки до правой нижней по открытым клеткам, шагая в любую из 8 соседних, в том числе по диагонали. Вернуть длину самого короткого пути в клетках, считая начало и конец, или -1, если пути нет. Наш пример: ${GRID.map((l) => l.join('')).join(' / ')} — ответ 4.`,
  ),
  example: T(
    `find the shortest path in cells through ${GRID.map((l) => l.join('')).join(' / ')}, moving in 8 directions.`,
    `найти кратчайший путь в клетках по ${GRID.map((l) => l.join('')).join(' / ')}, если ходить можно в 8 сторон.`,
  ),
  why: {
    en: [
      'Every step costs the same, so cells leave the queue in order of path length: the first time the last cell comes out, its length is the shortest.',
      'A cell gets its dist when it is first queued and is never queued again, so nothing is counted twice.',
      'A diagonal counts as one step, so a gap between two walls that touch at a corner is a way through.',
    ],
    ru: [
      'Все шаги стоят одинаково, поэтому клетки выходят из очереди по возрастанию длины пути: когда последняя клетка вышла впервые, её длина — кратчайшая.',
      'Клетка получает dist, когда впервые попадает в очередь, и больше в неё не попадает, поэтому ничего не считается дважды.',
      'Диагональ — это один шаг, поэтому щель между двумя стенами, которые касаются углами, — это проход.',
    ],
  },
  complexity: T(
    'Time O(n²): each of the n² cells is queued at most once and looks at 8 neighbours. Memory O(n²) for dist and the queue.',
    'Время O(n²): каждая из n² клеток попадает в очередь не больше одного раза и смотрит на 8 соседей. Память O(n²) на dist и очередь.',
  ),
  code: [
    'function shortestPathBinaryMatrix(grid):',
    '    if grid[0][0] or the last cell is blocked:',
    '        return -1',
    '    dist = table filled with none',
    '    dist[0][0] = 1  // the path counts cells',
    '    queue = [(0, 0)]',
    '    while queue is not empty:',
    '        (r, c) = queue.popFront()',
    '        if (r, c) is the last cell:',
    '            return dist[r][c]',
    '        for (nr, nc) in 8 open neighbours, no dist:',
    '            dist[nr][nc] = dist[r][c] + 1',
    '            queue.pushBack((nr, nc))',
    '    return -1',
  ],
  legend: [
    ['new', T('open, not reached', 'открыта, не достигнута')],
    ['fr', T('in the queue', 'в очереди')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('neighbour being added', 'добавляемый сосед')],
    ['done', T('done', 'готова')],
    ['out', T('blocked', 'закрыта')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    for (let c = 0; c < N; c++) s += text(X(c) + CW / 2, GY - 11, c, 'ts');
    for (let r = 0; r < N; r++) s += text(GX - 11, Y(r) + CW / 2, r, 'ts');
    view.states.forEach((line, r) =>
      line.forEach((st, c) => (s += cell(X(c), Y(r), CW, CW, st, isOpen(r, c) ? (view.dist[r]?.[c] ?? undefined) : '#'))),
    );
    const mid = (r: number, c: number): [number, number] => [X(c) + CW / 2, Y(r) + CW / 2];
    const arrow = (a: [number, number], b: [number, number], kind: EdgeKind): string =>
      edge(...mid(...a), ...mid(...b), kind, { r1: 9, r2: 9, arrow: true });
    for (let k = 1; k < view.path.length; k++) {
      const a = view.path[k - 1];
      const b = view.path[k];
      if (a && b) s += arrow(a, b, 'cur');
    }
    if (view.move) s += arrow([view.move[0], view.move[1]], [view.move[2], view.move[3]], 'cur');
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, QY, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 128, w: 48 });
    return svg(QY + 38, s, GRID.map((l) => l.join('')).join(' / '));
  },
  check(fs) {
    // Brute force: relax every 8-way step until no length improves.
    const best: number[][] = GRID.map((line) => line.map(() => Infinity));
    const first = best[0];
    if (first && isOpen(0, 0)) first[0] = 1;
    for (let changed = true; changed; ) {
      changed = false;
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const here = best[i]?.[j] ?? Infinity;
          if (here === Infinity) continue;
          for (const [di, dj] of DIRS) {
            const line = best[i + di];
            if (!line || !isOpen(i + di, j + dj)) continue;
            if (here + 1 < (line[j + dj] ?? Infinity)) {
              line[j + dj] = here + 1;
              changed = true;
            }
          }
        }
    }
    const b = best[N - 1]?.[N - 1] ?? Infinity;
    const want = isOpen(N - 1, N - 1) && b !== Infinity ? b : -1;
    const lastFr = fs.at(-1);
    if (!lastFr) return { ok: false, msg: 'no steps' };
    const got = lastFr.line === 9 ? Number(lastFr.vars.find(([k]) => k === 'dist')?.[1].match(/(\d+)\]\]$/)?.[1]) : -1;
    if (got !== want) return { ok: false, msg: `length ${got}, brute force ${want}` };
    // Every dist the run gave is the shortest length to that cell.
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const v = lastFr.view.dist[i]?.[j] ?? null;
        if (v !== null && v !== best[i]?.[j]) return { ok: false, msg: `dist${at(i, j)} ${v}, brute force ${best[i]?.[j]}` };
      }
    return { ok: true };
  },
};

export default walkthrough;
