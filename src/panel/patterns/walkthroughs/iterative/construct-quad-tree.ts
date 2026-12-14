// 427. Construct Quad Tree without recursion (MAR-285), on the same 4×4 grid as the recursive walkthrough: the tree is
// built from the bottom up, level by level. Every cell starts as a leaf; each pass joins the four quarters of every
// square twice as wide, and four equal leaves become one leaf. The key step is the same as in the recursion: the
// top-left 2×2 square joins into one leaf 1, while the top-right one has a 0 among its 1s and stays a node.
import { T, callStack, cell, edge, node, svg } from '../../core.ts';
import type { AltRun, CellState, EdgeKind, Frame } from '../../core.ts';

const GRID = [
  [1, 1, 0, 1],
  [1, 1, 1, 1],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
const N = GRID.length;
const QUARTERS = ['tl', 'tr', 'bl', 'br'] as const;

const CS = 28;
const GRID_X = (360 - N * CS) / 2;
const GRID_Y = 8;
const TREE_Y = GRID_Y + N * CS + 34;
const LEVEL = 50;
const SPREAD = [90, 22];
const DEPTHS = Math.log2(N);

// A node of the tree: a leaf with a value, or a node with four children. It covers the square (r, c) of its size.
type QNode = { id: number; r: number; c: number; size: number; kind: 'leaf' | 'node'; val: number | null; kids: number[] };
type View = {
  nodes: QNode[];
  // The nodes of the current level, the ones the next pass joins: no parent yet.
  level: number[];
  // The square of the join running now, and the four leaves that just joined into one.
  square: { r: number; c: number; size: number } | null;
  made: number | null;
  dropping: number[];
};

// The tree written out, for the checks: a leaf as its value, a node as its four children in brackets.
const write = (nodes: readonly QNode[], id: number | undefined): string => {
  const n = nodes.find((x) => x.id === id);
  if (!n) return '?';
  return n.kind === 'leaf' ? String(n.val) : `(${n.kids.map((k) => write(nodes, k)).join(' ')})`;
};
// The same by brute force: a square of one value is a leaf, any other square splits in four.
const brute = (r: number, c: number, size: number): string => {
  const v = GRID[r]?.[c] ?? 0;
  let same = true;
  for (let i = r; i < r + size; i++) for (let j = c; j < c + size; j++) if (GRID[i]?.[j] !== v) same = false;
  if (same) return String(v);
  const h = size / 2;
  return `(${[brute(r, c, h), brute(r, c + h, h), brute(r + h, c, h), brute(r + h, c + h, h)].join(' ')})`;
};
const said = (n: QNode | undefined): string => (n?.kind === 'leaf' ? `leaf ${n.val}` : 'node');
const saidRu = (n: QNode | undefined): string => (n?.kind === 'leaf' ? `лист ${n.val}` : 'узел');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls = callStack();
  const nodes: QNode[] = [];
  let level: number[] = [];
  let square: View['square'] = null;
  let made: number | null = null;
  let dropping: number[] = [];
  let vars: Record<string, string> = {};
  const NAMES = ['n', 'size', 'r', 'c', ...QUARTERS];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: NAMES.map((k) => [k, vars[k] ?? '–']),
      cap: T(en, ru),
      view: { nodes: nodes.map((n) => ({ ...n, kids: [...n.kids] })), level: [...level], square: square && { ...square }, made, dropping: [...dropping] },
      calls: calls.snapshot(),
    });
    dropping = [];
  };
  const byId = (id: number | undefined): QNode | undefined => nodes.find((x) => x.id === id);

  const join = (kids: QNode[], r: number, c: number, size: number): QNode => {
    const call = calls.enter('join', kids.map((k) => (k.kind === 'leaf' ? String(k.val) : 'node')).join(', '));
    const outer = vars;
    vars = Object.fromEntries(QUARTERS.map((q, i) => [q, said(kids[i])]));
    const vals = kids.map((k) => (k.kind === 'leaf' ? String(k.val) : 'node'));
    const allLeaves = kids.every((k) => k.kind === 'leaf');
    const same = allLeaves && kids.every((k) => k.val === kids[0]?.val);
    push(
      13,
      same
        ? `join(${vals.join(', ')}): all four are leaves with the same value ${kids[0]?.val}`
        : allLeaves
          ? `join(${vals.join(', ')}): all four are leaves, but their values differ`
          : `join(${vals.join(', ')}): not all four are leaves: ${kids
              .map((k, q) => (k.kind === 'leaf' ? '' : QUARTERS[q]))
              .filter(Boolean)
              .join(', ')} is a node`,
      same
        ? `join(${vals.join(', ')}): все четыре — листья с одним значением ${kids[0]?.val}`
        : allLeaves
          ? `join(${vals.join(', ')}): все четыре — листья, но значения разные`
          : `join(${vals.join(', ')}): не все четыре — листья: ${kids
              .map((k, q) => (k.kind === 'leaf' ? '' : QUARTERS[q]))
              .filter(Boolean)
              .join(', ')} — узел`,
    );
    const me: QNode = { id: nodes.length, r, c, size, kind: same ? 'leaf' : 'node', val: same ? (kids[0]?.val ?? 0) : null, kids: same ? [] : kids.map((k) => k.id) };
    nodes.push(me);
    made = me.id;
    if (same) {
      dropping = kids.map((k) => k.id);
      call.ret = `leaf ${me.val}`;
      push(
        14,
        `Return leaf ${me.val}: four equal leaves join into one, and the whole ${size}×${size} square is a single leaf ${me.val}`,
        `Возвращаем лист ${me.val}: четыре одинаковых листа сливаются в один, и весь квадрат ${size}×${size} — один лист ${me.val}`,
      );
    } else {
      call.ret = 'node';
      push(
        15,
        `Return a node with four children: ${kids.map(said).join(', ')}`,
        `Возвращаем узел с четырьмя детьми: ${kids.map(saidRu).join(', ')}`,
      );
    }
    calls.leave();
    vars = outer;
    return me;
  };

  const root = calls.enter('construct', 'grid');
  vars = { n: String(N) };
  push(1, `construct(grid): n = ${N}, a ${N}×${N} grid`, `construct(grid): n = ${N}, сетка ${N}×${N}`);
  // level[i][j]: the node for the square in row i, column j of the current size.
  let grid: number[][] = GRID.map((row, r) =>
    row.map((v, c) => {
      const leaf: QNode = { id: nodes.length, r, c, size: 1, kind: 'leaf', val: v, kids: [] };
      nodes.push(leaf);
      return leaf.id;
    }),
  );
  level = grid.flat();
  push(
    2,
    `Every cell is a leaf with its own value: ${N * N} leaves, the bottom level of the tree`,
    `Каждая клетка — лист со своим значением: ${N * N} листьев, нижний уровень дерева`,
  );
  let size = 1;
  vars = { ...vars, size: String(size) };
  push(3, 'size = 1: the squares of this level are single cells', 'size = 1: квадраты этого уровня — отдельные клетки');
  for (;;) {
    square = null;
    made = null;
    push(
      4,
      size < N ? `${size} < ${N}: squares of ${size}×${size} do not cover the grid yet, join them in fours` : `${size} < ${N} is false: one square covers the whole grid`,
      size < N ? `${size} < ${N}: квадраты ${size}×${size} ещё не вся сетка, объединяем их по четыре` : `${size} < ${N} неверно: один квадрат накрывает всю сетку`,
    );
    if (size >= N) break;
    const m = N / (2 * size);
    const next: number[][] = Array.from({ length: m }, () => Array.from({ length: m }, () => -1));
    push(
      5,
      m === 1
        ? `next: one square of ${2 * size}×${2 * size}, the whole grid`
        : `next: ${m * m} squares of ${2 * size}×${2 * size} cells, ${m} a side; each is four squares of this level`,
      m === 1
        ? `next: один квадрат ${2 * size}×${2 * size}, вся сетка`
        : `next: ${m * m} квадрата по ${2 * size}×${2 * size} клетки, по ${m} в ряд; каждый — из четырёх квадратов этого уровня`,
    );
    for (let r = 0; r < m; r++)
      for (let c = 0; c < m; c++) {
        square = { r: r * 2 * size, c: c * 2 * size, size: 2 * size };
        made = null;
        vars = { ...vars, r: String(r), c: String(c) };
        push(
          6,
          `Square (${r}, ${c}) of next: cells ${square.r}–${square.r + 2 * size - 1} down, ${square.c}–${square.c + 2 * size - 1} across`,
          `Квадрат (${r}, ${c}) в next: клетки ${square.r}–${square.r + 2 * size - 1} по вертикали, ${square.c}–${square.c + 2 * size - 1} по горизонтали`,
        );
        const kids = [grid[2 * r]?.[2 * c], grid[2 * r]?.[2 * c + 1], grid[2 * r + 1]?.[2 * c], grid[2 * r + 1]?.[2 * c + 1]].map((id) => byId(id) as QNode);
        push(7, `Join its four quarters: ${kids.map(said).join(', ')}`, `Объединяем его четыре четверти: ${kids.map(saidRu).join(', ')}`);
        const me = join(kids, square.r, square.c, 2 * size);
        const row = next[r];
        if (row) row[c] = me.id;
        level = [...level.filter((id) => !kids.some((k) => k.id === id)), me.id];
        calls.back(`next[${r}][${c}] = ${said(me)}`);
        push(7, `next[${r}][${c}] = ${said(me)}`, `next[${r}][${c}] = ${saidRu(me)}`);
      }
    grid = next;
    square = null;
    made = null;
    vars = { n: String(N), size: String(size) };
    push(
      8,
      `level = next: ${level.length === 1 ? 'one square' : `${level.length} squares`} of ${2 * size}×${2 * size}, ${level.map((id) => said(byId(id))).join(', ')}`,
      `level = next: ${level.length === 1 ? 'один квадрат' : `${level.length} квадрата`} ${2 * size}×${2 * size}: ${level.map((id) => saidRu(byId(id))).join(', ')}`,
    );
    size *= 2;
    vars = { ...vars, size: String(size) };
    push(9, `size = ${size}`, `size = ${size}`);
  }
  const top = byId(grid[0]?.[0]);
  root.ret = said(top);
  const live = new Set<number>();
  const mark = (id: number): void => {
    live.add(id);
    for (const k of byId(id)?.kids ?? []) mark(k);
  };
  if (top) mark(top.id);
  push(
    10,
    `Return level[0][0], the root: ${live.size} tree nodes instead of ${N * N} cells, the same tree as the recursion builds`,
    `Возвращаем level[0][0], корень: ${live.size} узлов дерева вместо ${N * N} клеток — то же дерево, что строит рекурсия`,
  );
  return f;
}

// Where a node stands in the tree: its depth from the root by its size, and across by the quarters it sits in.
const depthOf = (n: QNode): number => DEPTHS - Math.log2(n.size);
const xOf = (n: QNode): number => {
  let x = 180;
  for (let d = 1; d <= depthOf(n); d++) {
    const half = N / 2 ** d;
    const q = (Math.floor(n.r / half) % 2) * 2 + (Math.floor(n.c / half) % 2);
    x += (q - 1.5) * (SPREAD[d - 1] ?? 20);
  }
  return x;
};

function render(view: View): string {
  const byId = (id: number): QNode | undefined => view.nodes.find((x) => x.id === id);
  // In the drawing: the nodes of the current level and everything under them, and the leaves that just joined.
  const live = new Set<number>();
  const mark = (id: number): void => {
    live.add(id);
    for (const k of byId(id)?.kids ?? []) mark(k);
  };
  for (const id of [...view.level, ...view.dropping, ...(view.made === null ? [] : [view.made])]) mark(id);
  const shown = view.nodes.filter((n) => live.has(n.id));
  let s = '';
  // The grid: every leaf of the level is one block with its value; the square being joined is lit.
  const leaves = shown.filter((n) => n.kind === 'leaf' && !view.dropping.includes(n.id));
  const sq = view.square;
  const inSq = (i: number, j: number): boolean => sq !== null && i >= sq.r && i < sq.r + sq.size && j >= sq.c && j < sq.c + sq.size;
  for (const n of leaves) {
    const free = view.level.includes(n.id);
    const lit: CellState = n.id === view.made ? 'cur' : free && inSq(n.r, n.c) ? 'alt' : free && n.size === 1 ? 'new' : 'done';
    s += cell(GRID_X + n.c * CS, GRID_Y + n.r * CS, n.size * CS - 2, n.size * CS - 2, lit, n.val);
  }
  const at = (n: QNode): [number, number] => [xOf(n), TREE_Y + depthOf(n) * LEVEL];
  const radius = (n: QNode): number => (n.size === 1 ? 9 : 14);
  for (const p of shown)
    for (const k of p.kids) {
      const n = byId(k);
      if (!n) continue;
      const kind: EdgeKind = p.id === view.made ? 'cur' : 'tree';
      s += edge(...at(p), ...at(n), kind, { r1: radius(p), r2: radius(n) });
    }
  for (const n of shown) {
    // A node of the level waiting to be joined is lit when it is a quarter of the square being joined.
    const quarter = sq !== null && view.level.includes(n.id) && n.size === sq.size / 2 && inSq(n.r, n.c);
    const st: CellState = view.dropping.includes(n.id) ? 'out' : n.id === view.made ? 'cur' : quarter ? 'alt' : view.level.includes(n.id) && n.size === 1 ? 'new' : 'done';
    s += node(...at(n), radius(n), st, n.kind === 'leaf' ? n.val : '');
  }
  return svg(TREE_Y + DEPTHS * LEVEL + 9 + 8, s, `quad tree of a ${N}×${N} grid, built bottom-up`);
}

const alt: AltRun<View> = {
  example: T(
    'build the quad tree of the same 4×4 grid from the bottom up: every cell is a leaf, then each pass joins four squares into one twice as wide.',
    'построить дерево квадрантов той же сетки 4×4 снизу вверх: каждая клетка — лист, потом каждый проход объединяет четыре квадрата в один вдвое шире.',
  ),
  why: {
    en: [
      'A single cell is always a leaf, so the bottom level is right from the start; a square twice as wide is made of four squares of the level below, which are already built.',
      'A square is all one value exactly when its four quarters are leaves with that value, so join only compares four children: no cell is looked at twice.',
      'Each pass makes the squares twice as wide, so after log n passes one square is the whole grid, and its node is the root.',
    ],
    ru: [
      'Одна клетка всегда лист, поэтому нижний уровень верен с самого начала; квадрат вдвое шире состоит из четырёх квадратов уровня ниже, а они уже построены.',
      'Квадрат целиком из одного значения ровно тогда, когда его четыре четверти — листья с этим значением, поэтому join сравнивает только четырёх детей: ни одна клетка не смотрится дважды.',
      'Каждый проход делает квадраты вдвое шире, поэтому через log n проходов один квадрат — вся сетка, и его узел — корень.',
    ],
  },
  complexity: T(
    'Time O(n²): each cell becomes a leaf once, and each larger square is one join of four children. Memory O(n²): the bottom level holds a leaf for every cell, and each level above is four times smaller; no call stack.',
    'Время O(n²): каждая клетка один раз становится листом, а каждый квадрат побольше — один join четырёх детей. Память O(n²): нижний уровень держит лист на каждую клетку, каждый следующий вчетверо меньше; стека вызовов нет.',
  ),
  code: [
    'function construct(grid):',
    '    n = len(grid)',
    '    level = a leaf(grid[r][c]) for every cell',
    '    size = 1',
    '    while size < n:',
    '        next = a grid of n / (2 * size) squares a side',
    '        for each square (r, c) of next:',
    '            next[r][c] = join(four quarters from level)',
    '        level = next',
    '        size = size * 2',
    '    return level[0][0]',
    '',
    'function join(tl, tr, bl, br):',
    '    if tl, tr, bl and br are leaves with one value:',
    '        return leaf(tl.val)',
    '    return node(tl, tr, bl, br)',
  ],
  legend: [
    ['new', T('a cell still on its own', 'клетка, пока сама по себе')],
    ['alt', T('the four quarters being joined', 'четыре объединяемые четверти')],
    ['cur', T('what join returned', 'что вернул join')],
    ['done', T('built: a leaf covers its whole square', 'построено: лист покрывает весь свой квадрат')],
    ['out', T('four equal leaves joining into one', 'четыре одинаковых листа сливаются в один')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const nodes = last?.view.nodes ?? [];
    const got = write(nodes, last?.view.level[0]);
    const want = brute(0, 0, N);
    // The retold answer: a leaf 1, a node with 0, 1, 1, 1, and two leaves 0.
    return got === want && want === '(1 (0 1 1 1) 0 0)' && last?.view.level.length === 1 ? { ok: true } : { ok: false, msg: `built ${got}, brute force ${want}` };
  },
};

export default alt;
