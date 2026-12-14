// 547. Number of Provinces, on our own 5 × 5 matrix: every 1 above the diagonal joins two cities, and a join of two
// different groups is one province less. The 1 between 1 and 2 finds both under root 0 already, and the count stays.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { findLines, forest, traceFind } from './union-find-forest.ts';
import type { Forest } from './union-find-forest.ts';

const M = [
  [1, 1, 1, 0, 0],
  [1, 1, 1, 0, 0],
  [1, 1, 1, 0, 0],
  [0, 0, 0, 1, 1],
  [0, 0, 0, 1, 1],
];
const N = M.length;
const NAMES = Array.from({ length: N }, (_, i) => String(i));
const CODE = [
  'function findCircleNum(isConnected):',
  '    parent = [0, 1, ..., n - 1]',
  '    provinces = n',
  '    for each pair i < j with isConnected[i][j] == 1:',
  '        rootI = find(i)',
  '        rootJ = find(j)',
  '        if rootI is not rootJ:',
  '            parent[rootJ] = rootI',
  '            provinces = provinces - 1',
  '    return provinces',
  '',
  'function find(x):',
  '    while parent[x] is not x:',
  '        x = parent[x]',
  '    return x',
];
const FIND = findLines(CODE);
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
const matrix = M.map(list).join(', ');
// The 1s above the diagonal, row by row: the pairs the loop visits.
const PAIRS: [number, number][] = [];
for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (M[i]?.[j] === 1) PAIRS.push([i, j]);

// Brute force: walk from every city not yet seen; each walk is one province.
function provincesBrute(): number {
  const seen = new Set<number>();
  let count = 0;
  for (let s = 0; s < N; s++) {
    if (seen.has(s)) continue;
    count++;
    const todo = [s];
    seen.add(s);
    for (let u = todo.pop(); u !== undefined; u = todo.pop())
      for (let v = 0; v < N; v++)
        if (M[u]?.[v] === 1 && !seen.has(v)) {
          seen.add(v);
          todo.push(v);
        }
  }
  return count;
}
const WANT = provincesBrute();

type View = Forest & { pair: [number, number] | null; done: number };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent: number[] = [];
  let provinces: number | null = null;
  let i: number | null = null;
  let j: number | null = null;
  let rootI: number | null = null;
  let rootJ: number | null = null;
  let x: number | null = null;
  let done = 0;
  const push = (line: number, cur: number[], hot: number[], en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['parent', show(parent)],
        ['provinces', show(provinces)],
        ['i', show(i)],
        ['j', show(j)],
        ['rootI', show(rootI)],
        ['rootJ', show(rootJ)],
        ['x', show(x)],
      ],
      cap: T(en, ru),
      view: { parent: [...parent], cur: [...cur], hot: [...hot], pair: i !== null && j !== null ? [i, j] : null, done },
    });
  };
  const call = (line: number, v: number): number => {
    push(line, [v], [], `Find the root of city ${v}`, `Ищем корень города ${v}`);
    const root = traceFind(parent, v, FIND, NAMES, (ln, at, hot, en, ru) => {
      x = at;
      push(ln, [at], hot, en, ru);
    });
    x = null;
    return root;
  };

  for (let k = 0; k < N; k++) parent.push(k);
  push(1, [], [], 'Each city is its own root', 'Каждый город — сам себе корень');
  provinces = N;
  push(2, [], [], `${N} cities, so ${N} provinces of one city each to start with`, `${N} городов, значит, для начала ${N} провинций по одному городу`);
  PAIRS.forEach(([p, q], k) => {
    i = p;
    j = q;
    rootI = null;
    rootJ = null;
    push(
      3,
      [p, q],
      [],
      `isConnected[${p}][${q}] = 1: cities ${p} and ${q} are connected${k === 0 ? '. The 1s on and below the diagonal are skipped: they say nothing new' : ''}`,
      `isConnected[${p}][${q}] = 1: города ${p} и ${q} связаны${k === 0 ? '. Единицы на диагонали и под ней пропускаем: нового они не говорят' : ''}`,
    );
    rootI = call(4, p);
    push(4, [rootI], [], `rootI = ${rootI}`, `rootI = ${rootI}`);
    rootJ = call(5, q);
    push(5, [rootJ], [], `rootJ = ${rootJ}`, `rootJ = ${rootJ}`);
    if (rootI === rootJ) {
      push(
        6,
        [rootI],
        [],
        `Both roots are ${rootI}: ${p} and ${q} are in one province already, through ${rootI}. provinces stays ${provinces}`,
        `Оба корня — ${rootI}: ${p} и ${q} уже в одной провинции, через ${rootI}. provinces остаётся ${provinces}`,
      );
    } else {
      push(6, [rootI, rootJ], [], `Roots ${rootI} and ${rootJ} differ: two provinces`, `Корни ${rootI} и ${rootJ} разные: две провинции`);
      parent[rootJ] = rootI;
      push(7, [rootJ], [rootJ], `Hang root ${rootJ} under root ${rootI}`, `Подвешиваем корень ${rootJ} под корень ${rootI}`);
      provinces = (provinces ?? N) - 1;
      push(8, [], [], `Two provinces merged: provinces = ${provinces}`, `Две провинции слились: provinces = ${provinces}`);
    }
    done = k + 1;
  });
  i = null;
  j = null;
  push(9, [], [], `No 1s left: return ${provinces}`, `Единиц больше нет: возвращаем ${provinces}`);
  return f;
}

// The matrix on the left, the forest of cities on the right.
const CW = 24;
const GAP = 3;
const MX = 26;
const MY = 24;
const LAYOUT = { names: NAMES, x0: 196, step: 36, r: 14, cellW: 30, top: 24, dy: 46, levels: 1, title: 'below' } as const;

function render(view: View): string {
  const visited = new Set(PAIRS.slice(0, view.done).map(([p, q]) => `${p},${q}`));
  const state = (r: number, c: number): CellState => {
    if (c <= r) return 'out';
    if (view.pair && view.pair[0] === r && view.pair[1] === c) return 'cur';
    return visited.has(`${r},${c}`) ? 'fr' : 'new';
  };
  let s = '';
  for (let c = 0; c < N; c++) s += text(MX + c * (CW + GAP) + CW / 2, MY - 12, c, 'ts');
  for (let r = 0; r < N; r++) {
    s += text(MX - 12, MY + r * (CW + GAP) + CW / 2, r, 'ts');
    for (let c = 0; c < N; c++) s += cell(MX + c * (CW + GAP), MY + r * (CW + GAP), CW, CW, state(r, c), M[r]?.[c]);
  }
  const mBottom = MY + N * (CW + GAP) - GAP;
  s += text(MX, mBottom + 16, 'isConnected', 'th', 'start');
  const fo = forest(view, LAYOUT);
  return svg(Math.max(mBottom + 26, fo.bottom), s + fo.svg, matrix);
}

const walkthrough: Walkthrough<View> = {
  slug: 'number-of-provinces',
  pattern: 'union-find',
  titleRu: 'Количество провинций',
  hook: T('Union-find merges the roots of each linked pair, and the count drops only when they differ: O(n² · h).', 'Union-find сливает корни связанных городов и уменьшает счёт, если корни разные, — O(n² · h).'),
  retold: T(
    `There are n cities and a square matrix isConnected: isConnected[i][j] is 1 when cities i and j are directly connected and 0 when they are not. A province is a group of cities that reach each other directly or through other cities. Count the provinces. Our example: ${matrix} → ${WANT}.`,
    `Есть n городов и квадратная матрица isConnected: isConnected[i][j] равно 1, если города i и j связаны напрямую, и 0, если нет. Провинция — группа городов, которые достижимы друг из друга напрямую или через другие города. Нужно посчитать провинции. Наш пример: ${matrix} → ${WANT}.`,
  ),
  example: T(
    `${matrix}: pairs 0–1, 0–2, 1–2 and 3–4. The third pair joins nothing new: 1 and 2 already share the root 0.`,
    `${matrix}: пары 0–1, 0–2, 1–2 и 3–4. Третья пара ничего не сливает: у 1 и 2 уже общий корень 0.`,
  ),
  why: {
    en: [
      'Every city starts as a province of its own, and a direct link merges the two provinces it touches, so in the end a province holds exactly the cities that reach each other.',
      'The count drops only when the two roots differ. A link inside one province, like 1–2 here, changes nothing, so cities are never counted twice.',
      'The matrix is symmetric and its diagonal says only that a city is linked to itself, so the 1s above the diagonal are enough.',
    ],
    ru: [
      'Сначала каждый город — отдельная провинция, а прямая связь сливает две провинции, которых касается, поэтому в конце в провинции ровно те города, что достижимы друг из друга.',
      'Счётчик уменьшается, только если корни разные. Связь внутри одной провинции, как 1–2 здесь, ничего не меняет, поэтому города не считаются дважды.',
      'Матрица симметрична, а её диагональ говорит лишь, что город связан сам с собой, поэтому хватает единиц над диагональю.',
    ],
  },
  complexity: T(
    'Time O(n² · h): all pairs of the matrix are looked at, and each 1 costs two finds as deep as the trees, which is up to n here and almost a constant with re-hanging on the root and the smaller tree under the bigger. Memory O(n) for parent.',
    'Время O(n² · h): просматриваем все пары матрицы, а каждая единица — это два find глубиной с дерево, здесь до n и почти константа, если перевешивать на корень и подвешивать меньшее дерево под большее. Память O(n) на parent.',
  ),
  code: CODE,
  legend: [
    ['cur', T('looking at now', 'смотрим сейчас')],
    ['done', T('root of a province', 'корень провинции')],
    ['fr', T('a 1 already used', 'единица уже учтена')],
    ['out', T('on or below the diagonal: skipped', 'на диагонали и под ней: пропускаем')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'provinces')?.[1]);
    return last?.line === 9 && got === WANT ? { ok: true } : { ok: false, msg: `provinces ${got}, brute force ${WANT}` };
  },
};

export default walkthrough;
