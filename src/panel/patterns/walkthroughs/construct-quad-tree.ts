// 427. Construct Quad Tree, on our own 4×4 grid: split the square into four quarters down to single cells, and on
// the way back join four leaves with the same value into one leaf. The key step: the top-left quarter comes back as
// four leaves 1 and collapses into one leaf 1, while the top-right one has a 0 among its 1s and stays split.
import { T, callStack, cell, edge, node, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const GRID = [
  [1, 1, 0, 1],
  [1, 1, 1, 1],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
const N = GRID.length;
const QUARTERS = ['tl', 'tr', 'bl', 'br'] as const;
const QUARTER_NAMES = {
  en: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
  ru: ['левая верхняя', 'правая верхняя', 'левая нижняя', 'правая нижняя'],
};

const CS = 28;
const GRID_X = (360 - N * CS) / 2;
const GRID_Y = 8;
const TREE_Y = GRID_Y + N * CS + 34;
const LEVEL = 50;
const SPREAD = [90, 22];

// A call of build and the tree node it makes: a leaf with a value, or a node with four children.
type QNode = {
  id: number;
  r: number;
  c: number;
  size: number;
  depth: number;
  parent: number | null;
  quarter: number;
  kind: 'open' | 'leaf' | 'node';
  val: number | null;
  kids: number[];
};
type View = { nodes: QNode[]; top: number | null; dropping: number[] };

const sameIn = (r: number, c: number, size: number): number | null => {
  const v = GRID[r]?.[c] ?? 0;
  for (let i = r; i < r + size; i++) for (let j = c; j < c + size; j++) if (GRID[i]?.[j] !== v) return null;
  return v;
};

// The tree written out, for the checks: a leaf as its value, a node as its four children in brackets.
const write = (nodes: readonly QNode[], id: number): string => {
  const n = nodes.find((x) => x.id === id);
  if (!n) return '?';
  return n.kind === 'leaf' ? String(n.val) : `(${n.kids.map((k) => write(nodes, k)).join(' ')})`;
};
// The same by brute force: a square of one value is a leaf, any other square splits in four.
const brute = (r: number, c: number, size: number): string => {
  const v = sameIn(r, c, size);
  if (v !== null) return String(v);
  const h = size / 2;
  return `(${[brute(r, c, h), brute(r, c + h, h), brute(r + h, c, h), brute(r + h, c + h, h)].join(' ')})`;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: QNode[] = [];
  const open: { r: number; c: number; size: number; half: number | null }[] = [];
  let dropping: number[] = [];
  let top: number | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const me = open.at(-1);
    f.push({
      line,
      vars: [
        ['r', me ? String(me.r) : '–'],
        ['c', me ? String(me.c) : '–'],
        ['size', me ? String(me.size) : '–'],
        ['half', me?.half === null || me?.half === undefined ? '–' : String(me.half)],
      ],
      cap: T(en, ru),
      view: { nodes: nodes.map((n) => ({ ...n, kids: [...n.kids] })), top, dropping: [...dropping] },
      calls: calls.snapshot(),
    });
    dropping = [];
  };
  const said = (n: QNode): string => (n.kind === 'leaf' ? `leaf ${n.val}` : 'node');
  const saidRu = (n: QNode): string => (n.kind === 'leaf' ? `лист ${n.val}` : 'узел');

  const build = (r: number, c: number, size: number, depth: number, parent: number | null, quarter: number): QNode => {
    const me: QNode = { id: nodes.length, r, c, size, depth, parent, quarter, kind: 'open', val: null, kids: [] };
    nodes.push(me);
    nodes.find((n) => n.id === parent)?.kids.push(me.id);
    const frame = { r, c, size, half: null as number | null };
    open.push(frame);
    top = me.id;
    const record = calls.enter('build', `${r}, ${c}, ${size}`);
    const leave = (): QNode => {
      open.pop();
      calls.leave();
      top = parent;
      return me;
    };
    if (size === 1) {
      const v = GRID[r]?.[c] ?? 0;
      me.kind = 'leaf';
      me.val = v;
      record.ret = `leaf ${v}`;
      push(5, `build(${r}, ${c}, 1): one cell, grid[${r}][${c}] = ${v}: return leaf ${v}`, `build(${r}, ${c}, 1): одна клетка, grid[${r}][${c}] = ${v}: возвращаем лист ${v}`);
      return leave();
    }
    const half = size / 2;
    frame.half = half;
    push(
      6,
      `build(${r}, ${c}, ${size}): a ${size}×${size} square, so half = ${half}: four ${half}×${half} quarters`,
      `build(${r}, ${c}, ${size}): квадрат ${size}×${size}, значит, half = ${half}: четыре четверти ${half}×${half}`,
    );
    const kids: QNode[] = [];
    const corners: [number, number][] = [
      [r, c],
      [r, c + half],
      [r + half, c],
      [r + half, c + half],
    ];
    corners.forEach(([kr, kc], q) => {
      const kid = build(kr, kc, half, depth + 1, me.id, q);
      top = me.id;
      kids.push(kid);
      calls.back(`${QUARTERS[q]} = ${said(kid)}`);
      push(
        7 + q,
        `Back in build(${r}, ${c}, ${size}): the ${QUARTER_NAMES.en[q]} quarter is ${kid.kind === 'leaf' ? `one leaf ${kid.val}` : 'a node'}`,
        `Снова в build(${r}, ${c}, ${size}): ${QUARTER_NAMES.ru[q]} четверть — ${kid.kind === 'leaf' ? `один лист ${kid.val}` : 'узел'}`,
      );
    });
    const vals = kids.map((k) => (k.kind === 'leaf' ? String(k.val) : 'node'));
    const allLeaves = kids.every((k) => k.kind === 'leaf');
    const same = allLeaves && kids.every((k) => k.val === kids[0]?.val);
    push(
      11,
      same
        ? `All four are leaves with the same value ${kids[0]?.val}`
        : allLeaves
          ? `All four are leaves, but their values differ: ${vals.join(', ')}`
          : `Not all four are leaves: ${kids
              .map((k, q) => (k.kind === 'leaf' ? '' : QUARTERS[q]))
              .filter(Boolean)
              .join(', ')} is a node`,
      same
        ? `Все четыре — листья с одним значением ${kids[0]?.val}`
        : allLeaves
          ? `Все четыре — листья, но значения разные: ${vals.join(', ')}`
          : `Не все четыре — листья: ${kids
              .map((k, q) => (k.kind === 'leaf' ? '' : QUARTERS[q]))
              .filter(Boolean)
              .join(', ')} — узел`,
    );
    if (same) {
      const v = kids[0]?.val ?? 0;
      me.kind = 'leaf';
      me.val = v;
      dropping = me.kids;
      me.kids = [];
      record.ret = `leaf ${v}`;
      push(
        12,
        `Return leaf ${v}: four equal leaves join into one, and the whole ${size}×${size} square is a single leaf ${v}`,
        `Возвращаем лист ${v}: четыре одинаковых листа сливаются в один, и весь квадрат ${size}×${size} — один лист ${v}`,
      );
      return leave();
    }
    me.kind = 'node';
    record.ret = 'node';
    push(
      13,
      parent === null
        ? `Return a node with the four quarters as children: the root of the quad tree`
        : `Return a node with four children: ${kids.map((k) => said(k)).join(', ')}`,
      parent === null
        ? `Возвращаем узел с четырьмя четвертями в детях: корень дерева квадрантов`
        : `Возвращаем узел с четырьмя детьми: ${kids.map((k) => saidRu(k)).join(', ')}`,
    );
    return leave();
  };

  const root = calls.enter('construct', 'grid');
  push(1, `Build the tree for the whole ${N}×${N} grid: build(0, 0, ${N})`, `Строим дерево для всей сетки ${N}×${N}: build(0, 0, ${N})`);
  const made = build(0, 0, N, 0, null, 0);
  top = null;
  calls.back(said(made));
  root.ret = said(made);
  const count = nodes.filter((n) => n.parent === null || nodes.some((p) => p.kids.includes(n.id))).length;
  const kidsOf = (n: QNode): QNode[] => n.kids.map((k) => nodes.find((x) => x.id === k)).filter((x): x is QNode => x !== undefined);
  const en = (n: QNode): string => (n.kind === 'leaf' ? `leaf ${n.val}` : `a node with ${kidsOf(n).map((k) => k.val).join(', ')}`);
  const ru = (n: QNode): string => (n.kind === 'leaf' ? `лист ${n.val}` : `узел с ${kidsOf(n).map((k) => k.val).join(', ')}`);
  push(
    1,
    `Return the root: ${count} tree nodes instead of ${N * N} cells. Its quarters: ${kidsOf(made).map(en).join('; ')}`,
    `Возвращаем корень: ${count} узлов дерева вместо ${N * N} клеток. Его четверти: ${kidsOf(made).map(ru).join('; ')}`,
  );
  return f;
}

const xOf = (nodes: readonly QNode[], n: QNode): number => {
  if (n.parent === null) return 180;
  const p = nodes.find((x) => x.id === n.parent);
  return p ? xOf(nodes, p) + (n.quarter - 1.5) * (SPREAD[n.depth - 1] ?? 20) : 180;
};

function render(view: View): string {
  const live = view.nodes.filter((n) => n.parent === null || view.nodes.some((p) => p.kids.includes(n.id)) || view.dropping.includes(n.id));
  const cur = view.nodes.find((n) => n.id === view.top);
  const onStack = new Set<number>();
  for (let n = cur; n; n = view.nodes.find((x) => x.id === n?.parent)) onStack.add(n.id);
  // The grid: every finished leaf is one block with its value; the current square is lit.
  let s = '';
  const leaves = live.filter((n) => n.kind === 'leaf' && !view.dropping.includes(n.id));
  const inLeaf = (i: number, j: number): boolean => leaves.some((n) => i >= n.r && i < n.r + n.size && j >= n.c && j < n.c + n.size);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      if (inLeaf(i, j)) continue;
      const inCur = cur && i >= cur.r && i < cur.r + cur.size && j >= cur.c && j < cur.c + cur.size;
      s += cell(GRID_X + j * CS, GRID_Y + i * CS, CS - 2, CS - 2, inCur ? 'alt' : 'new', GRID[i]?.[j]);
    }
  for (const n of leaves)
    s += cell(GRID_X + n.c * CS, GRID_Y + n.r * CS, n.size * CS - 2, n.size * CS - 2, n.id === view.top ? 'cur' : 'done', n.val);
  // The tree: a node per call made so far; four leaves that just joined are shown fading out.
  const at = (n: QNode): [number, number] => [xOf(view.nodes, n), TREE_Y + n.depth * LEVEL];
  const radius = (n: QNode): number => (n.depth === 2 ? 9 : 14);
  for (const n of live) {
    const p = view.nodes.find((x) => x.id === n.parent);
    if (!p) continue;
    const kind: EdgeKind = view.dropping.includes(n.id) ? 'out' : n.id === view.top ? 'cur' : n.kind === 'open' ? 'new' : 'tree';
    s += edge(...at(p), ...at(n), kind, { r1: radius(p), r2: radius(n) });
  }
  for (const n of live) {
    const st: CellState = view.dropping.includes(n.id) ? 'out' : n.id === view.top ? 'cur' : onStack.has(n.id) ? 'fr' : 'done';
    s += node(...at(n), radius(n), st, n.kind === 'leaf' ? n.val : '');
  }
  return svg(TREE_Y + 2 * LEVEL + 9 + 8, s, `quad tree of a ${N}×${N} grid`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'construct-quad-tree',
  pattern: 'divide-conquer',
  titleRu: 'Построение дерева квадрантов',
  hook: T('Split into four quarters down to single cells, merge four equal leaves on the way back: O(n²).', 'Делим на четыре четверти до клеток и на обратном пути сливаем четыре равных листа — O(n²).'),
  label: T('Four quarters', 'Четыре четверти'),
  retold: T(
    `You get an n×n grid of 0s and 1s, n a power of two. Build its quad tree: a square of one value is a leaf with that value; any other square is a node whose four children are its top-left, top-right, bottom-left and bottom-right quarters. Our grid, row by row: ${GRID.map((r) => r.join('')).join(', ')} — the root is a node; its top-left quarter is a leaf 1, the bottom ones are leaves 0, and the top-right one is a node with leaves 0, 1, 1, 1.`,
    `Дана сетка n×n из 0 и 1, n — степень двойки. Нужно построить её дерево квадрантов: квадрат из одного значения — лист с этим значением; любой другой квадрат — узел, чьи четыре ребёнка — его левая верхняя, правая верхняя, левая нижняя и правая нижняя четверти. Наша сетка по строкам: ${GRID.map((r) => r.join('')).join(', ')} — корень — узел; левая верхняя четверть — лист 1, нижние — листья 0, а правая верхняя — узел с листьями 0, 1, 1, 1.`,
  ),
  example: T(
    'build the quad tree of a 4×4 grid: split down to single cells, then join four equal leaves into one on the way back.',
    'построить дерево квадрантов сетки 4×4: делим до отдельных клеток, а на обратном пути сливаем четыре одинаковых листа в один.',
  ),
  why: {
    en: [
      'Every quarter is the same problem on a square half as wide, and a single cell is always a leaf: the recursion always reaches an answer.',
      'A square is all one value exactly when its four quarters are all leaves with that value, so checking the four children is enough: no cell is looked at twice.',
      'A quarter that holds both values comes back as a node, and then its parent has to stay a node too.',
    ],
    ru: [
      'Каждая четверть — та же задача на квадрате вдвое уже, а одна клетка всегда лист: рекурсия всегда доходит до ответа.',
      'Квадрат целиком из одного значения ровно тогда, когда все четыре его четверти — листья с этим значением, поэтому хватает проверить четырёх детей: ни одна клетка не смотрится дважды.',
      'Четверть, где есть оба значения, возвращается узлом, и тогда её родитель тоже остаётся узлом.',
    ],
  },
  complexity: T(
    'Time O(n²): each cell becomes a leaf once, and each larger square only compares its four children. Memory O(log n) besides the tree: the call stack is as deep as the number of halvings.',
    'Время O(n²): каждая клетка один раз становится листом, а каждый квадрат побольше только сравнивает четырёх детей. Память O(log n) сверх самого дерева: стек вызовов глубиной в число делений пополам.',
  ),
  code: [
    'function construct(grid):',
    '    return build(0, 0, len(grid))',
    '',
    'function build(r, c, size):',
    '    if size == 1:',
    '        return leaf(grid[r][c])',
    '    half = size / 2',
    '    tl = build(r, c, half)',
    '    tr = build(r, c + half, half)',
    '    bl = build(r + half, c, half)',
    '    br = build(r + half, c + half, half)',
    '    if tl, tr, bl and br are leaves with one value:',
    '        return leaf(tl.val)',
    '    return node(tl, tr, bl, br)',
  ],
  legend: [
    ['new', T('cell not reached yet', 'клетка, до которой ещё не дошли')],
    ['alt', T('square of the current call', 'квадрат текущего вызова')],
    ['cur', T('current call', 'текущий вызов')],
    ['fr', T('waiting for its quarters', 'ждёт свои четверти')],
    ['done', T('built: a leaf covers its whole square', 'построено: лист покрывает весь свой квадрат')],
    ['out', T('four equal leaves joining into one', 'четыре одинаковых листа сливаются в один')],
  ],
  // Bottom-up, level by level: four squares join into one twice as wide, without recursion (MAR-285): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/construct-quad-tree.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const nodes = last?.view.nodes ?? [];
    const root = nodes.find((n) => n.parent === null);
    if (!root) return { ok: false, msg: 'no root' };
    const got = write(nodes, root.id);
    const want = brute(0, 0, N);
    // The retold answer: a leaf 1, a node with 0, 1, 1, 1, and two leaves 0.
    return got === want && want === '(1 (0 1 1 1) 0 0)' ? { ok: true } : { ok: false, msg: `built ${got}, brute force ${want}` };
  },
};

export default walkthrough;
