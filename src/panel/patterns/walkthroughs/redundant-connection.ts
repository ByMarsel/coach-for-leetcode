// 684. Redundant Connection, on our own graph of 5 vertices: edges are added one by one, and the first edge whose two
// ends already share a root closes the cycle. In our example that is 3–1: no edge joins 3 and 1 yet, but find(3)
// climbs to 1 through the edges 3–4, 2–4 and 1–2. The edge 4–5 after it is never looked at.
import { T, row, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { findLines, forest, traceFind } from './union-find-forest.ts';
import type { Forest } from './union-find-forest.ts';

const EDGES: [number, number][] = [
  [1, 2],
  [3, 4],
  [2, 4],
  [3, 1],
  [4, 5],
];
const N = EDGES.length;
// Vertex v is item v - 1 of the drawing.
const NAMES = Array.from({ length: N }, (_, i) => String(i + 1));
const CODE = [
  'function findRedundantConnection(edges):',
  '    parent = [0, 1, ..., n]  // n edges, vertices 1..n',
  '    for (a, b) in edges:',
  '        rootA = find(a)',
  '        rootB = find(b)',
  '        if rootA == rootB:',
  '            return [a, b]',
  '        parent[rootB] = rootA',
  '',
  'function find(x):',
  '    while parent[x] is not x:',
  '        x = parent[x]',
  '    return x',
];
const FIND = findLines(CODE);
const pair = ([a, b]: readonly [number, number]): string => `${a}–${b}`;
const list = ([a, b]: readonly [number, number]): string => `[${a}, ${b}]`;
const edges = EDGES.map(list).join(', ');

// Brute force: the last edge in the list whose removal leaves the other n - 1 edges joining all n vertices.
function connectedWithout(k: number): boolean {
  const seen = new Set([1]);
  const todo = [1];
  for (let u = todo.pop(); u !== undefined; u = todo.pop())
    EDGES.forEach(([a, b], e) => {
      if (e === k) return;
      const v = a === u ? b : b === u ? a : null;
      if (v !== null && !seen.has(v)) {
        seen.add(v);
        todo.push(v);
      }
    });
  return seen.size === N;
}
const WANT_AT = [...EDGES.keys()].reverse().find(connectedWithout) ?? -1;
const WANT = EDGES[WANT_AT];

type View = Forest & { edge: number | null; joined: number; found: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  // parent[v - 1] holds the parent of vertex v, as a 0-based index.
  const parent: number[] = [];
  let a: number | null = null;
  let b: number | null = null;
  let rootA: number | null = null;
  let rootB: number | null = null;
  let x: number | null = null;
  let edgeAt: number | null = null;
  let joined = 0;
  let found = false;
  const name = (i: number | null): number | null => (i === null ? null : i + 1);
  const shown = (): string => `[0, ${parent.map((p) => p + 1).join(', ')}]`;
  const push = (line: number, cur: number[], hot: number[], en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['parent', shown()],
        ['a', String(a ?? '–')],
        ['b', String(b ?? '–')],
        ['rootA', String(name(rootA) ?? '–')],
        ['rootB', String(name(rootB) ?? '–')],
        ['x', String(name(x) ?? '–')],
      ],
      cap: T(en, ru),
      view: { parent: [...parent], cur: [...cur], hot: [...hot], edge: edgeAt, joined, found },
    });
  };
  const call = (line: number, v: number): number => {
    push(line, [v - 1], [], `Find the root of vertex ${v}`, `Ищем корень вершины ${v}`);
    const root = traceFind(parent, v - 1, FIND, NAMES, (ln, at, hot, en, ru) => {
      x = at;
      push(ln, [at], hot, en, ru);
    });
    x = null;
    return root;
  };

  for (let i = 0; i < N; i++) parent.push(i);
  push(1, [], [], `Each of the ${N} vertices is its own root. Slot 0 is unused: vertices are numbered from 1`, `Каждая из ${N} вершин — сама себе корень. Ячейка 0 не нужна: вершины нумеруются с 1`);
  for (const [k, [p, q]] of EDGES.entries()) {
    edgeAt = k;
    a = p;
    b = q;
    rootA = null;
    rootB = null;
    push(2, [p - 1, q - 1], [], `Edge ${pair([p, q])}`, `Ребро ${pair([p, q])}`);
    rootA = call(3, p);
    push(3, [rootA], [], `rootA = ${rootA + 1}`, `rootA = ${rootA + 1}`);
    rootB = call(4, q);
    push(4, [rootB], [], `rootB = ${rootB + 1}`, `rootB = ${rootB + 1}`);
    if (rootA === rootB) {
      push(
        5,
        [p - 1, q - 1],
        [],
        `Both roots are ${rootA + 1}: ${p} and ${q} are connected already, though not by an edge of their own. The edge ${pair([p, q])} closes a cycle`,
        `Оба корня — ${rootA + 1}: ${p} и ${q} уже связаны, хотя своего ребра у них нет. Ребро ${pair([p, q])} замыкает цикл`,
      );
      found = true;
      const rest = EDGES.slice(k + 1).map(pair);
      push(
        6,
        [p - 1, q - 1],
        [],
        `Return [${p}, ${q}]${rest.length ? `. ${rest.join(', ')} is never looked at: the cycle is closed before it` : ''}`,
        `Возвращаем [${p}, ${q}]${rest.length ? `. ${rest.join(', ')} даже не смотрим: цикл замкнулся раньше` : ''}`,
      );
      return f;
    }
    push(5, [rootA, rootB], [], `Roots ${rootA + 1} and ${rootB + 1} differ: the edge joins two groups, no cycle`, `Корни ${rootA + 1} и ${rootB + 1} разные: ребро соединяет две группы, цикла нет`);
    parent[rootB] = rootA;
    push(7, [rootB], [rootB], `Hang root ${rootB + 1} under root ${rootA + 1}`, `Подвешиваем корень ${rootB + 1} под корень ${rootA + 1}`);
    joined = k + 1;
  }
  return f;
}

const LAYOUT = { names: NAMES, x0: 80, step: 56, r: 15, cellW: 40, top: 26, dy: 48, levels: 2, title: 'left' } as const;

function render(view: View): string {
  const { svg: s, bottom } = forest(view, LAYOUT);
  const state = (k: number): CellState => {
    if (k === view.edge) return view.found ? 'alt' : 'cur';
    if (k < view.joined) return 'fr';
    return view.found ? 'out' : 'new';
  };
  const ry = bottom + 16;
  return svg(ry + 40, s + row('edges', EDGES.map((e, k): [string, CellState] => [pair(e), state(k)]), ry, { x0: 80, w: 40 }), `edges ${edges}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'redundant-connection',
  pattern: 'union-find',
  titleRu: 'Лишнее ребро',
  hook: T('Add edges to union-find; the first edge whose ends share a root closes the cycle: O(n · h).', 'Добавляем рёбра в union-find; первое ребро с общим корнем концов замыкает цикл, O(n · h).'),
  retold: T(
    `A tree on vertices 1 to n got one extra edge, so the graph now has exactly one cycle. You get its n edges. Return an edge that can be removed so that a tree is left; if several fit, the one that comes last in the list. Our example: ${edges} → ${WANT ? list(WANT) : '–'}.`,
    `К дереву на вершинах от 1 до n добавили одно лишнее ребро, и в графе появился ровно один цикл. Даны его n рёбер. Нужно вернуть ребро, после удаления которого останется дерево; если подходят несколько — то, что в списке последнее. Наш пример: ${edges} → ${WANT ? list(WANT) : '–'}.`,
  ),
  example: T(
    `${edges}. The cycle is 1–2–4–3–1, and its last edge in the list, 3–1, joins two vertices that are connected already. 4–5 comes after it, but is not on the cycle.`,
    `${edges}. Цикл — 1–2–4–3–1, и его последнее в списке ребро, 3–1, соединяет уже связанные вершины. 4–5 идёт после него, но в цикл не входит.`,
  ),
  why: {
    en: [
      'While the ends of an edge have different roots, the edge only joins two groups and adds no cycle. An edge whose ends already share a root has a path beside it, so together they make a cycle.',
      'A cycle is complete only when the last of its edges in the list arrives, so the first edge found this way is the cycle edge that comes last: the very one to return.',
      'Edges after it are not on the cycle, since the graph has only one, so the run stops there.',
    ],
    ru: [
      'Пока у концов ребра разные корни, ребро только соединяет две группы и цикла не даёт. Если корень уже общий, рядом с ребром есть путь, и вместе они образуют цикл.',
      'Цикл замыкается только тогда, когда приходит последнее в списке его ребро, поэтому первое такое ребро и есть последнее ребро цикла — то, которое нужно вернуть.',
      'Рёбра после него в цикл не входят, ведь цикл в графе один, поэтому прогон на нём заканчивается.',
    ],
  },
  complexity: T(
    'Time O(n · h): two finds per edge, as deep as the trees, which is up to n here and almost a constant with re-hanging on the root and the smaller tree under the bigger. Memory O(n) for parent.',
    'Время O(n · h): два find на ребро глубиной с дерево, здесь до n и почти константа, если перевешивать на корень и подвешивать меньшее дерево под большее. Память O(n) на parent.',
  ),
  code: CODE,
  legend: [
    ['cur', T('looking at now', 'смотрим сейчас')],
    ['done', T('root of a group', 'корень группы')],
    ['fr', T('edge already added', 'ребро уже добавили')],
    ['alt', T('the edge that closes the cycle', 'ребро, которое замыкает цикл')],
    ['out', T('never looked at', 'не смотрели')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.edge === null || last?.view.edge === undefined ? undefined : EDGES[last.view.edge];
    return last?.line === 6 && last.view.found && got === WANT ? { ok: true } : { ok: false, msg: `got ${got}, brute force ${WANT}` };
  },
};

export default walkthrough;
