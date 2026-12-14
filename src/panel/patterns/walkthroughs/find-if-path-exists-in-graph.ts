// 1971. Find if Path Exists in Graph, on our own graph of 5 vertices: every edge merges two groups, and at the end
// source and destination are in one group exactly when their roots match. No edge joins 0 and 3, yet find(3)
// climbs 3 → 2 → 0 and lands on the root of 0.
import { T, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { findLines, forest, traceFind } from './union-find-forest.ts';
import type { Forest } from './union-find-forest.ts';

const N = 5;
const EDGES: [number, number][] = [
  [0, 1],
  [2, 3],
  [1, 2],
];
const SOURCE = 0;
const DESTINATION = 3;
const NAMES = Array.from({ length: N }, (_, i) => String(i));
const CODE = [
  'function validPath(n, edges, source, destination):',
  '    parent = [0, 1, ..., n - 1]',
  '    for (a, b) in edges:',
  '        rootA = find(a)',
  '        rootB = find(b)',
  '        if rootA is not rootB:',
  '            parent[rootB] = rootA',
  '    rootS = find(source)',
  '    rootD = find(destination)',
  '    return rootS == rootD',
  '',
  'function find(x):',
  '    while parent[x] is not x:',
  '        x = parent[x]',
  '    return x',
];
const FIND = findLines(CODE);
const pair = ([a, b]: [number, number]): string => `${a}–${b}`;

// Brute force: walk the edges from source and see whether destination is reached.
function reachable(): boolean {
  const seen = new Set([SOURCE]);
  const todo = [SOURCE];
  for (let u = todo.pop(); u !== undefined; u = todo.pop())
    for (const [a, b] of EDGES)
      for (const [p, q] of [
        [a, b],
        [b, a],
      ] as const)
        if (p === u && !seen.has(q)) {
          seen.add(q);
          todo.push(q);
        }
  return seen.has(DESTINATION);
}
const WANT = reachable();

type View = Forest & { edge: number | null; joined: number; answer: boolean | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent: number[] = [];
  let a: number | null = null;
  let b: number | null = null;
  let rootA: number | null = null;
  let rootB: number | null = null;
  let rootS: number | null = null;
  let rootD: number | null = null;
  let x: number | null = null;
  let edgeAt: number | null = null;
  let joined = 0;
  let answer: boolean | null = null;
  const push = (line: number, cur: number[], hot: number[], en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['parent', show(parent)],
        ['a', show(a)],
        ['b', show(b)],
        ['rootA', show(rootA)],
        ['rootB', show(rootB)],
        ['rootS', show(rootS)],
        ['rootD', show(rootD)],
        ['x', show(x)],
      ],
      cap: T(en, ru),
      view: { parent: [...parent], cur: [...cur], hot: [...hot], edge: edgeAt, joined, answer },
    });
  };
  // `name = find(v)`: the call, find's own steps, then the root lands in name.
  const call = (line: number, v: number, what: [string, string]): number => {
    push(line, [v], [], `Find the root of ${what[0]} ${v}`, `Ищем корень ${what[1]} ${v}`);
    const root = traceFind(parent, v, FIND, NAMES, (ln, at, hot, en, ru) => {
      x = at;
      push(ln, [at], hot, en, ru);
    });
    x = null;
    return root;
  };

  for (let i = 0; i < N; i++) parent.push(i);
  push(1, [], [], `Each of the ${N} vertices is its own root: ${N} groups of one`, `Каждая из ${N} вершин — сама себе корень: ${N} групп по одной`);
  EDGES.forEach(([p, q], k) => {
    edgeAt = k;
    a = p;
    b = q;
    rootA = null;
    rootB = null;
    push(2, [p, q], [], `Edge ${pair([p, q])}: ${p} and ${q} have to end up in one group`, `Ребро ${pair([p, q])}: ${p} и ${q} должны оказаться в одной группе`);
    rootA = call(3, p, ['vertex', 'вершины']);
    push(3, [rootA], [], `rootA = ${rootA}`, `rootA = ${rootA}`);
    rootB = call(4, q, ['vertex', 'вершины']);
    push(4, [rootB], [], `rootB = ${rootB}`, `rootB = ${rootB}`);
    if (rootA === rootB) {
      push(5, [rootA], [], `Both roots are ${rootA}: already one group`, `Оба корня — ${rootA}: уже одна группа`);
    } else {
      push(5, [rootA, rootB], [], `Roots ${rootA} and ${rootB} differ: two groups`, `Корни ${rootA} и ${rootB} разные: две группы`);
      parent[rootB] = rootA;
      push(6, [rootB], [rootB], `Hang root ${rootB} under root ${rootA}: the two groups are one now`, `Подвешиваем корень ${rootB} под корень ${rootA}: две группы стали одной`);
    }
    joined = k + 1;
  });
  edgeAt = null;
  a = null;
  b = null;
  rootS = call(7, SOURCE, ['source', 'source']);
  push(7, [rootS], [], `rootS = ${rootS}`, `rootS = ${rootS}`);
  rootD = call(8, DESTINATION, ['destination', 'destination']);
  push(
    8,
    [rootD],
    [],
    `rootD = ${rootD}: no edge joins ${SOURCE} and ${DESTINATION}, but ${DESTINATION} still climbed to the root of ${SOURCE}`,
    `rootD = ${rootD}: ребра ${SOURCE}–${DESTINATION} нет, но вершина ${DESTINATION} всё равно поднялась до корня вершины ${SOURCE}`,
  );
  answer = rootS === rootD;
  push(
    9,
    answer ? [SOURCE, DESTINATION] : [],
    [],
    answer
      ? `${rootS} == ${rootD}: one group, so a path exists. Return true`
      : `${rootS} != ${rootD}: two groups, so there is no path. Return false`,
    answer ? `${rootS} == ${rootD}: одна группа, значит, путь есть. Возвращаем true` : `${rootS} != ${rootD}: группы разные, пути нет. Возвращаем false`,
  );
  return f;
}

const LAYOUT = { names: NAMES, x0: 80, step: 56, r: 15, cellW: 40, top: 26, dy: 48, levels: 2, title: 'left' } as const;

function render(view: View): string {
  const { svg: s, bottom } = forest(view, LAYOUT);
  const items = EDGES.map((e, k): [string, CellState] => [pair(e), k === view.edge ? 'cur' : k < view.joined ? 'fr' : 'new']);
  const ry = bottom + 16;
  let out = s + row('edges', items, ry, { x0: 80, w: 40 });
  out += text(8, ry + 48, `source = ${SOURCE}, destination = ${DESTINATION}`, 'ts', 'start');
  return svg(ry + 60, out, `edges ${EDGES.map(pair).join(', ')}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-if-path-exists-in-graph',
  pattern: 'union-find',
  titleRu: 'Существует ли путь в графе',
  hook: T('Union-find merges the ends of every edge; a path exists if the two roots match: O(n + m · h).', 'Система непересекающихся множеств сливает концы рёбер; путь есть, если корни равны, O(n + m · h).'),
  retold: T(
    `There are n vertices and a list of undirected edges. Say whether you can walk from the vertex source to the vertex destination along the edges. Our example: ${N} vertices, edges ${EDGES.map(pair).join(', ')}, from ${SOURCE} to ${DESTINATION} → ${WANT}.`,
    `Есть n вершин и список неориентированных рёбер. Нужно сказать, можно ли дойти по рёбрам от вершины source до вершины destination. Наш пример: ${N} вершин, рёбра ${EDGES.map(pair).join(', ')}, от ${SOURCE} до ${DESTINATION} → ${WANT}.`,
  ),
  example: T(
    `${N} vertices, edges ${EDGES.map(pair).join(', ')}, source ${SOURCE}, destination ${DESTINATION}. No edge joins ${SOURCE} and ${DESTINATION}: the path goes through 1 and 2.`,
    `${N} вершин, рёбра ${EDGES.map(pair).join(', ')}, source ${SOURCE}, destination ${DESTINATION}. Ребра между ${SOURCE} и ${DESTINATION} нет: путь идёт через 1 и 2.`,
  ),
  why: {
    en: [
      'An edge puts its two ends in one group, and joining two groups never splits anything, so after all edges a group is exactly a set of vertices that can reach each other.',
      'A group is named by its root. Two vertices are in one group when find gives them the same root, however many edges lie between them.',
      'The paths themselves are never built: the answer is one comparison of two roots.',
    ],
    ru: [
      'Ребро кладёт оба своих конца в одну группу, а слияние групп ничего не разбивает, поэтому после всех рёбер группа — это ровно вершины, которые достижимы друг из друга.',
      'Имя группы — её корень. Две вершины в одной группе, когда find даёт им один корень, сколько бы рёбер между ними ни было.',
      'Сами пути не строим: ответ — одно сравнение двух корней.',
    ],
  },
  complexity: T(
    'Time O(n + m · h) for m edges, where h is the height of the trees: up to n with this plain find, and almost a constant once find re-hangs the vertices it passes straight on the root and the smaller tree goes under the bigger one. Memory O(n) for parent.',
    'Время O(n + m · h) для m рёбер, где h — высота деревьев: до n с таким простым find и почти константа, если find перевешивает пройденные вершины прямо на корень, а меньшее дерево подвешивается под большее. Память O(n) на parent.',
  ),
  code: CODE,
  legend: [
    ['cur', T('looking at now', 'смотрим сейчас')],
    ['done', T('root of a group', 'корень группы')],
    ['fr', T('edge already added', 'ребро уже учли')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    return last?.line === 9 && last.view.answer === WANT ? { ok: true } : { ok: false, msg: `got ${last?.view.answer}, brute force ${WANT}` };
  },
};

export default walkthrough;
