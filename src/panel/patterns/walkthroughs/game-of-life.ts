// 289. Game of Life, on our own 3 × 3 board: a row of three that turns into a column. Each cell keeps its old and its new
// state at once (2 = alive, will die; 3 = dead, will be born), so cells counted later still see the old board.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const START = [
  [0, 0, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const ROWS = START.length;
const COLS = START[0]?.length ?? 0;
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
const board = (m: readonly number[][]): string => m.map((r) => list(r)).join(', ');
const at = (r: number, c: number): string => `(${r}, ${c})`;
const around = (r: number, c: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) if ((dr || dc) && r + dr >= 0 && r + dr < ROWS && c + dc >= 0 && c + dc < COLS) out.push([r + dr, c + dc]);
  return out;
};

// Brute force: the next generation computed on a separate copy of the board.
const WANT = START.map((row, r) =>
  row.map((v, c) => {
    const live = around(r, c).filter(([a, b]) => START[a]?.[b] === 1).length;
    return (v === 1 && (live === 2 || live === 3)) || (v === 0 && live === 3) ? 1 : 0;
  }),
);

type View = {
  m: number[][];
  cur: [number, number] | null;
  // The step counts the neighbours: their square is framed and the count is shown beside the board.
  counting: boolean;
  live: number | null;
  finished: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const m = START.map((r) => [...r]);
  let r: number | null = null;
  let c: number | null = null;
  let live: number | null = null;
  let counting = false;
  let finished = false;
  const get = (a: number, b: number): number => m[a]?.[b] ?? 0;
  const put = (a: number, b: number, v: number): void => {
    const row = m[a];
    if (row) row[b] = v;
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['r', show(r)],
        ['c', show(c)],
        ['live', show(live)],
      ],
      cap: T(en, ru),
      view: { m: m.map((x) => [...x]), cur: r !== null && c !== null ? [r, c] : null, counting, live, finished },
    });
  };

  push(
    1,
    'First pass: decide every cell’s next state from its neighbours as they are in this generation, without losing what it is now',
    'Первый проход: решаем следующее состояние каждой клетки по соседям, какими они были в этом поколении, и не теряем, что в клетке сейчас',
  );
  for (r = 0; r < ROWS; r++)
    for (c = 0; c < COLS; c++) {
      const nb = around(r, c);
      const alive = nb.filter(([a, b]) => get(a, b) === 1 || get(a, b) === 2);
      const marked = nb.filter(([a, b]) => get(a, b) >= 2);
      live = alive.length;
      counting = true;
      const names = alive.map(([a, b]) => `${at(a, b)} = ${get(a, b)}`).join(', ');
      // What the 2s and 3s already written around the cell mean for its count.
      const notes = marked.map(([a, b]) =>
        get(a, b) === 2
          ? T(`${at(a, b)} is already 2: it dies next, but it is alive now, so it counts`, `${at(a, b)} уже 2: в следующем поколении умрёт, но сейчас живая, поэтому считается`)
          : T(`${at(a, b)} is already 3: it is born next, but it is dead now, so it does not count`, `${at(a, b)} уже 3: родится в следующем поколении, но сейчас мёртвая, поэтому не считается`),
      );
      push(
        2,
        `Cell ${at(r, c)}: ${live ? `alive neighbours ${names}` : 'no alive neighbours'}, live = ${live}${notes.map((n) => `. ${n.en}`).join('')}`,
        `Клетка ${at(r, c)}: ${live ? `живые соседи ${names}` : 'живых соседей нет'}, live = ${live}${notes.map((n) => `. ${n.ru}`).join('')}`,
      );
      counting = false;
      if (get(r, c) === 1) {
        if (live < 2 || live > 3) {
          push(
            3,
            `Alive with ${live} alive ${live === 1 ? 'neighbour' : 'neighbours'}: ${live < 2 ? 'too few' : 'too many'}, it dies`,
            `Живая, живых соседей ${live}: ${live < 2 ? 'слишком мало' : 'слишком много'}, умирает`,
          );
          put(r, c, 2);
          push(4, `m[${r}][${c}] = 2: alive now, dead in the next generation`, `m[${r}][${c}] = 2: сейчас живая, в следующем поколении мёртвая`);
        } else push(3, `Alive with ${live} alive neighbours: it lives on and stays 1`, `Живая, живых соседей ${live}: живёт дальше и остаётся 1`);
      } else if (live === 3) {
        push(5, 'Dead with exactly 3 alive neighbours: it is born', 'Мёртвая, живых соседей ровно 3: рождается');
        put(r, c, 3);
        push(6, `m[${r}][${c}] = 3: dead now, alive in the next generation`, `m[${r}][${c}] = 3: сейчас мёртвая, в следующем поколении живая`);
      } else push(5, `Dead with ${live}, not 3, alive neighbours: it stays 0`, `Мёртвая, живых соседей ${live}, а не 3: остаётся 0`);
    }
  r = null;
  c = null;
  live = null;
  push(
    7,
    `Second pass: every cell is decided, the board is ${board(m)}. The new state is the value mod 2: 2 becomes 0, 3 becomes 1, and 0 and 1 stay`,
    `Второй проход: все клетки решены, доска — ${board(m)}. Новое состояние — это значение mod 2: 2 становится 0, 3 — 1, а 0 и 1 не меняются`,
  );
  for (r = 0; r < ROWS; r++)
    for (c = 0; c < COLS; c++) {
      // Only the cells that change get a step: 0 mod 2 and 1 mod 2 leave them as they are.
      const was = get(r, c);
      if (was < 2) continue;
      put(r, c, was % 2);
      push(
        8,
        was === 2 ? `m[${r}][${c}] = 2 mod 2 = 0: it dies` : `m[${r}][${c}] = 3 mod 2 = 1: it is born`,
        was === 2 ? `m[${r}][${c}] = 2 mod 2 = 0: умирает` : `m[${r}][${c}] = 3 mod 2 = 1: рождается`,
      );
    }
  r = null;
  c = null;
  finished = true;
  push(9, `Return ${board(m)}: the row of three has turned into a column`, `Возвращаем ${board(m)}: ряд из трёх стал столбцом`);
  return f;
}

// The drawing: the board with its row and column numbers; the cell being decided and its neighbours are framed.
const CW = 52;
const CH = 42;
const GAP = 8;
const X0 = 40;
const Y0 = 24;
const X = (c: number): number => X0 + c * (CW + GAP);
const Y = (r: number): number => Y0 + r * (CH + GAP);
const RIGHT = X(COLS - 1) + CW;

const STATE: CellState[] = ['new', 'fr', 'alt', 'done'];

function render(view: View): string {
  let s = '';
  for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, Y0 - 12, c, 'ts');
  for (let r = 0; r < ROWS; r++) s += text(X0 - 12, Y(r) + CH / 2, r, 'ts');
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const v = view.m[r]?.[c] ?? 0;
      s += cell(X(c), Y(r), CW, CH, STATE[v] ?? 'new', v);
    }
  if (view.cur) {
    const [r, c] = view.cur;
    if (view.counting) {
      // The square of neighbours, cut at the edges of the board.
      const r1 = Math.max(0, r - 1);
      const r2 = Math.min(ROWS - 1, r + 1);
      const c1 = Math.max(0, c - 1);
      const c2 = Math.min(COLS - 1, c + 1);
      s += `<rect class="ed-out" fill="none" x="${X(c1) - 4}" y="${Y(r1) - 4}" width="${X(c2) + CW - X(c1) + 8}" height="${Y(r2) + CH - Y(r1) + 8}" rx="8"/>`;
    }
    s += `<rect class="ed-cur" fill="none" x="${X(c) - 2}" y="${Y(r) - 2}" width="${CW + 4}" height="${CH + 4}" rx="7"/>`;
  }
  if (view.live !== null) s += text(RIGHT + 28, Y(1) + CH / 2, `live = ${view.live}`, 'th', 'start');
  return svg(Y(ROWS - 1) + CH + 10, s, board(START));
}

const walkthrough: Walkthrough<View> = {
  slug: 'game-of-life',
  pattern: 'matrix',
  titleRu: 'Игра Жизнь',
  hook: T('Marks 2 and 3 keep the old and new state in one cell, then mod 2 decodes: O(rows × columns).', 'Метки 2 и 3 хранят старое и новое состояние в клетке, затем mod 2 их снимает, O(строк × столбцов).'),
  label: T('Old and new in one cell', 'Старое и новое в клетке'),
  retold: T(
    `You get a board of cells, 1 alive and 0 dead. Work out the next generation, all cells at once, in place. Each cell looks at its up to eight neighbours: an alive cell with 2 or 3 alive neighbours lives on, with fewer or more it dies; a dead cell with exactly 3 comes alive. Our example: ${board(START)} → ${board(WANT)}.`,
    `Дана доска клеток: 1 — живая, 0 — мёртвая. Нужно получить следующее поколение, все клетки сразу, на месте. Каждая клетка смотрит на своих соседей, их до восьми: живая клетка с 2 или 3 живыми соседями живёт дальше, с меньшим или большим числом умирает; мёртвая с ровно 3 оживает. Наш пример: ${board(START)} → ${board(WANT)}.`,
  ),
  example: T(
    `a row of three across the middle of ${board(START)}. Watch cell (2, 1): its neighbours (1, 0) and (1, 2) are already marked to die, and they still count.`,
    `ряд из трёх посередине ${board(START)}. Смотрите на клетку (2, 1): её соседи (1, 0) и (1, 2) уже помечены к смерти, но всё равно считаются.`,
  ),
  why: {
    en: [
      'Every cell must be decided from the board as it was. Writing 0 or 1 at once would change the count of the cells after it: (2, 1) would see one alive neighbour instead of three and stay dead.',
      'The marks keep both states in one cell: 1 or 2 means alive now, 0 or 3 dead now, so a count stays right while the board fills with decisions; 2 or 3 also says the cell changes.',
      'Once every cell is decided, the old states are no longer needed. The new state is the value mod 2 (0 and 2 are dead next, 1 and 3 alive), so the second pass is one line with no checks.',
    ],
    ru: [
      'Каждую клетку нужно решать по доске, какой она была. Если сразу писать 0 или 1, поменяется счёт у следующих клеток: (2, 1) увидела бы одного живого соседа вместо трёх и осталась мёртвой.',
      'Пометки хранят оба состояния в одной клетке: 1 или 2 — живая сейчас, 0 или 3 — мёртвая сейчас, поэтому счёт верен, пока доска заполняется решениями; а 2 или 3 ещё и говорят, что клетка меняется.',
      'Когда все клетки решены, старые состояния больше не нужны. Новое состояние — это значение mod 2 (0 и 2 — мёртвая в следующем поколении, 1 и 3 — живая), поэтому второй проход — одна строка без проверок.',
    ],
  },
  complexity: T(
    'Time O(rows × columns): each cell looks at its at most eight neighbours once, then is decoded once. Memory O(1): no copy of the board, the marks live in the cells.',
    'Время O(строки × столбцы): каждая клетка один раз смотрит на не больше восьми соседей и один раз расшифровывается. Память O(1): копии доски нет, пометки живут в клетках.',
  ),
  code: [
    'function gameOfLife(m):',
    '    for each cell (r, c):',
    '        live = neighbours of (r, c) that are 1 or 2',
    '        if m[r][c] == 1 and (live < 2 or live > 3):',
    '            m[r][c] = 2  // alive now, dead next',
    '        else if m[r][c] == 0 and live == 3:',
    '            m[r][c] = 3  // dead now, alive next',
    '    for each cell (r, c):',
    '        m[r][c] = m[r][c] mod 2  // keep the new state',
    '    return m',
  ],
  legend: [
    ['new', T('0: dead', '0: мёртвая')],
    ['fr', T('1: alive', '1: живая')],
    ['alt', T('2: alive now, dies next', '2: живая, умрёт')],
    ['done', T('3: dead now, born next', '3: мёртвая, родится')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.m;
    return last?.line === 9 && JSON.stringify(got) === JSON.stringify(WANT)
      ? { ok: true }
      : { ok: false, msg: `got ${JSON.stringify(got)}, brute force ${JSON.stringify(WANT)}` };
  },
};

export default walkthrough;
