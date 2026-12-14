// 133. Clone Graph, on our own example: a triangle 1 – 2 – 3 with a tail 3 – 4 – 5. clone(1) puts 1′ into the map
// before it looks at any neighbour, so when the walk goes 1 → 2 → 3 and comes back to 1, it takes 1′ from the map
// instead of copying 1 again and going round forever. 3 is reached twice, from 2 and then from 1: one copy, 3′.
import { T, callStack, edge, node, row, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const IDS = [1, 2, 3, 4, 5] as const;
type Id = (typeof IDS)[number];
// Each node's neighbours, in the order its list holds them.
const ADJ: Record<Id, Id[]> = { 1: [2, 3], 2: [1, 3], 3: [1, 2, 4], 4: [3, 5], 5: [4] };
// Each edge once.
const EDGES: [Id, Id][] = [
  [1, 2],
  [2, 3],
  [1, 3],
  [3, 4],
  [4, 5],
];
const START: Id = 1;

const prime = (v: Id): string => `${v}′`;
const undirected = (u: Id, v: Id): string => (u < v ? `${u}-${v}` : `${v}-${u}`);
const arrow = (u: Id, v: Id): string => `${u}>${v}`;

type View = {
  // The clone calls under way, outermost first; hit: the node was in copies, so the call only hands its copy back.
  stack: { node: Id; hit: boolean }[];
  done: Id[];
  made: Id[];
  // The old nodes in the map copies.
  mapped: Id[];
  // Neighbour links of the copies, u′ → v′, as added so far; fresh: the one this step has just added.
  arrows: string[];
  fresh: string | null;
  // The original edge the step looks along, and the edges that led to a new copy.
  look: string | null;
  tree: string[];
  next: Id | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  // The copies made so far, with their neighbour lists, and the old nodes the map holds.
  const lists = new Map<Id, Id[]>();
  const copies = new Set<Id>();
  const stack: { node: Id; hit: boolean; next: Id | null; made: boolean }[] = [];
  const done: Id[] = [];
  const arrows: string[] = [];
  const tree: string[] = [];
  // Which node's call first reached each node, for the captions.
  const firstFrom = new Map<Id, Id>();
  let fresh: string | null = null;
  let look: string | null = null;
  const calls = callStack();

  const copyText = (c: { node: Id; hit: boolean; made: boolean } | undefined): string =>
    c && !c.hit && c.made ? `${prime(c.node)}, neighbors [${(lists.get(c.node) ?? []).map(prime).join(', ')}]` : '–';
  const push = (line: number, en: string, ru: string): void => {
    const top = stack.at(-1);
    f.push({
      line,
      vars: [
        ['node', String(top?.node ?? START)],
        ['next', top?.next ? String(top.next) : '–'],
        ['copy', copyText(top)],
        ['copies', `{${[...copies].map((k) => `${k}: ${prime(k)}`).join(', ')}}`],
      ],
      cap: T(en, ru),
      view: {
        stack: stack.map((c) => ({ node: c.node, hit: c.hit })),
        done: [...done],
        made: [...lists.keys()],
        mapped: [...copies],
        arrows: [...arrows],
        fresh,
        look,
        tree: [...tree],
        next: top?.next ?? null,
      },
      calls: calls.snapshot(),
    });
    fresh = null;
  };

  // came: the node whose loop called this one, for the captions.
  const clone = (x: Id, came: Id | null): Id => {
    const me = { node: x, hit: false, next: null as Id | null, made: false };
    stack.push(me);
    const record = calls.enter('clone', String(x));
    // The edge that led here stays lit while the call decides; it may be the one that closes the cycle.
    if (copies.has(x)) {
      me.hit = true;
      // Below this call: its caller (came), and below that the call that went to came, if any.
      const onStack = stack.slice(0, -1).some((c) => c.node === x);
      const cameFrom = onStack && stack[stack.length - 3]?.node === x;
      // Still waiting on the stack, but not right below: the walk has gone round a cycle back to it.
      const ring = onStack && !cameFrom;
      const from = stack.findIndex((c) => c.node === x);
      const cycle = stack.slice(from, -1).map((c) => c.node);
      const walked = [...cycle, x].join(' → ');
      const forever = `${[...cycle, ...cycle.slice(0, 2)].join(', ')}, …`;
      if (ring)
        push(
          5,
          `${x} is in copies already: the walk went ${walked}, round the triangle and back. clone(${x}) has not even finished, it waits at the bottom of the stack, yet ${prime(x)} exists`,
          `${x} уже есть в copies: обход прошёл ${walked}, по треугольнику и обратно. Вызов clone(${x}) ещё не закончен, он ждёт на дне стека, но ${prime(x)} уже есть`,
        );
      else if (cameFrom)
        push(
          5,
          `${x} is in copies already: we came to ${came} from ${x}, and its call still waits on the stack`,
          `${x} уже есть в copies: мы пришли в ${came} из ${x}, и его вызов ещё ждёт в стеке`,
        );
      else
        push(
          5,
          `${x} is in copies already: the walk reached it from ${firstFrom.get(x)} earlier and its copy is finished. Now ${came} reaches it from the other side`,
          `${x} уже есть в copies: обход раньше дошёл до него из ${firstFrom.get(x)}, и его копия готова. Теперь к нему ведёт ребро из ${came}`,
        );
      record.ret = prime(x);
      push(
        6,
        ring
          ? `Return ${prime(x)} from the map. Without the map we would copy ${x} again and go round ${forever} forever`
          : `Return ${prime(x)} from the map, no second copy of ${x}`,
        ring
          ? `Возвращаем ${prime(x)} из словаря. Без словаря мы бы скопировали ${x} снова и ходили по кругу ${forever} бесконечно`
          : `Возвращаем ${prime(x)} из словаря, второй копии ${x} не делаем`,
      );
      stack.pop();
      calls.leave();
      return x;
    }
    push(5, `${x} is not in copies: it needs a copy`, `${x} нет в copies: ему нужна копия`);
    look = null;
    if (came !== null) firstFrom.set(x, came);
    lists.set(x, []);
    me.made = true;
    push(7, `copy = new node ${prime(x)}, no neighbours yet`, `copy = новый узел ${prime(x)}, соседей пока нет`);
    copies.add(x);
    push(
      8,
      `copies[${x}] = ${prime(x)} before any neighbour: a walk that comes back to ${x} will find it`,
      `copies[${x}] = ${prime(x)} ещё до соседей: обход, который вернётся к ${x}, найдёт его здесь`,
    );
    let back = false;
    for (const y of ADJ[x]) {
      me.next = y;
      look = undirected(x, y);
      push(
        9,
        back ? `Back in clone(${x}): its next neighbour is ${y}` : `The neighbours of ${x}: first ${y}`,
        back ? `Снова в clone(${x}): следующий сосед — ${y}` : `Соседи ${x}: сначала ${y}`,
      );
      if (!copies.has(y)) tree.push(undirected(x, y));
      // The call line first, so the call starts from it and its return lands back on it (MAR-267).
      push(10, `Go down: clone(${y}) finds or makes the copy of ${y}`, `Спускаемся: clone(${y}) найдёт или сделает копию ${y}`);
      const got = clone(y, x);
      look = undirected(x, y);
      (lists.get(x) ?? []).push(got);
      arrows.push(arrow(x, got));
      fresh = arrow(x, got);
      calls.back(prime(got));
      push(
        10,
        `Back in clone(${x}): add ${prime(got)} to the neighbours of ${prime(x)}`,
        `Снова в clone(${x}): добавляем ${prime(got)} в соседи ${prime(x)}`,
      );
      back = true;
    }
    me.next = null;
    look = null;
    record.ret = prime(x);
    push(
      11,
      `Return ${prime(x)}: it has all its neighbours, [${(lists.get(x) ?? []).map(prime).join(', ')}]`,
      `Возвращаем ${prime(x)}: у него все соседи, [${(lists.get(x) ?? []).map(prime).join(', ')}]`,
    );
    done.push(x);
    stack.pop();
    calls.leave();
    return x;
  };

  const root = calls.enter('cloneGraph', String(START));
  push(1, 'copies = empty map: for every old node, its copy', 'copies = пустой словарь: для каждого старого узла — его копия');
  push(2, `Copy the graph from node ${START}: clone(${START})`, `Копируем граф с узла ${START}: clone(${START})`);
  const got = clone(START, null);
  calls.back(prime(got));
  root.ret = prime(got);
  push(
    2,
    `Return ${prime(got)}: ${IDS.length} new nodes, ${EDGES.length} edges, one copy each, and no link of the copy leads into the old graph`,
    `Возвращаем ${prime(got)}: ${IDS.length} новых узлов, ${EDGES.length} рёбер, у каждого узла одна копия, и ни одна ссылка копии не ведёт в старый граф`,
  );
  return f;
}

// The drawing: the original graph on the left, the copy on the right. A copy's neighbour link is an arrow,
// as its list holds it: two arrows between two copies once both have added each other.
const R = 15;
const TOP = 30;
const POS: Record<Id, [number, number]> = { 1: [30, 44], 2: [130, 44], 3: [80, 104], 4: [30, 164], 5: [130, 164] };
const SHIFT = 192;
const CPOS = (v: Id): [number, number] => [POS[v][0] + SHIFT, POS[v][1]];
const ROWS_Y = 196;

function render(v: View, lang: 'en' | 'ru'): string {
  const top = v.stack.at(-1);
  const onStack = (x: Id): boolean => v.stack.some((c) => c.node === x);
  let s = text(80, TOP - 18, lang === 'ru' ? 'граф' : 'graph', 'th') + text(80 + SHIFT, TOP - 18, lang === 'ru' ? 'копия' : 'copy', 'th');
  for (const [a, b] of EDGES) {
    const k = undirected(a, b);
    const kind: EdgeKind = k === v.look ? 'cur' : v.tree.includes(k) ? 'tree' : 'new';
    s += edge(...POS[a], ...POS[b], kind, { r1: R, r2: R });
  }
  for (const k of v.arrows) {
    const [a, b] = k.split('>').map(Number) as [Id, Id];
    s += edge(...CPOS(a), ...CPOS(b), k === v.fresh ? 'cur' : 'tree', { r1: R, r2: R, arrow: true, curve: -12 });
  }
  for (const x of IDS) {
    const st: CellState =
      top?.node === x ? 'cur' : x === v.next ? 'alt' : onStack(x) ? 'fr' : v.done.includes(x) ? 'done' : 'new';
    s += node(...POS[x], R, st, x);
    if (!v.made.includes(x)) continue;
    const cst: CellState =
      top?.node === x ? (top.hit ? 'alt' : 'cur') : onStack(x) ? 'fr' : v.done.includes(x) ? 'done' : 'fr';
    s += node(...CPOS(x), R, cst, prime(x));
  }
  s += row(
    'copies',
    v.mapped.map((x): [string, CellState] => [`${x}→${prime(x)}`, top?.hit && top.node === x ? 'alt' : 'done']),
    ROWS_Y,
    // Five pairs like 1→1′ in a row: wider boxes, starting closer to the short label.
    { x0: 80, w: 52, gap: 4 },
  );
  s += row(
    lang === 'ru' ? 'вызовы clone' : 'clone calls',
    v.stack.map((c, i): [string, CellState] => [String(c.node), i === v.stack.length - 1 ? 'cur' : 'fr']),
    ROWS_Y + 40,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 32 },
  );
  return svg(ROWS_Y + 78, s, 'triangle 1 – 2 – 3 with a tail 3 – 4 – 5, and its copy');
}

// The copy the run builds: each copy's neighbour list, from the arrows it added.
const built = (v: View | undefined): Record<string, string> =>
  Object.fromEntries(
    IDS.map((x) => [
      x,
      (v?.arrows ?? [])
        .filter((k) => k.startsWith(`${x}>`))
        .map((k) => k.split('>')[1])
        .join(','),
    ]),
  );

const walkthrough: Walkthrough<View> = {
  slug: 'clone-graph',
  pattern: 'dfs',
  titleRu: 'Клонирование графа',
  hook: T('DFS with an old-to-copy map filled before the neighbours, so cycles reuse copies: O(V + E).', 'DFS со словарём старый узел → копия, заполняемым до соседей, так циклы берут готовую копию, — O(V + E).'),
  retold: T(
    'You get one node of a connected undirected graph; each node has a value and a list of its neighbours. Return a deep copy: new nodes with the same values and the same edges, and no link of the copy may lead to an old node. Our graph: a triangle 1 – 2 – 3 with a tail 3 – 4 – 5, and we get node 1. The answer is node 1′ of a new graph of the same shape: 1′ – 2′ – 3′ with the tail 3′ – 4′ – 5′.',
    'Дан один узел связного неориентированного графа; у каждого узла есть значение и список соседей. Нужно вернуть глубокую копию: новые узлы с теми же значениями и теми же рёбрами, и ни одна ссылка копии не должна вести на старый узел. Наш граф: треугольник 1 – 2 – 3 с хвостом 3 – 4 – 5, и нам дан узел 1. Ответ — узел 1′ нового графа той же формы: 1′ – 2′ – 3′ с хвостом 3′ – 4′ – 5′.',
  ),
  example: T(
    'copy the triangle 1 – 2 – 3 with the tail 3 – 4 – 5, starting from node 1. The copy is drawn on the right, its nodes marked ′.',
    'скопировать треугольник 1 – 2 – 3 с хвостом 3 – 4 – 5, начиная с узла 1. Копия нарисована справа, её узлы помечены ′.',
  ),
  why: {
    en: [
      'A depth-first walk from the given node reaches every node of a connected graph, and clone(node) copies each one it reaches.',
      'A cycle brings the walk back to a node it has already started, and a node can be reached from two sides, like 3 here. The map old → copy is filled before the neighbours are visited, so such a node is found in it and its copy is reused: no second copy, no endless loop.',
      'Every neighbour of a copy is what clone returned, and clone returns only copies, so no link of the copy leads into the old graph.',
    ],
    ru: [
      'Обход в глубину из данного узла доходит до каждого узла связного графа, и clone(node) копирует каждый, до которого дошёл.',
      'По циклу обход возвращается к узлу, который уже начал копировать, а до узла можно дойти с двух сторон, как до 3 здесь. Словарь «старый → копия» заполняется до обхода соседей, поэтому такой узел в нём уже есть и его копия берётся оттуда: без второй копии и без бесконечного круга.',
      'Каждый сосед копии — это то, что вернул clone, а clone возвращает только копии, поэтому ни одна ссылка копии не ведёт в старый граф.',
    ],
  },
  complexity: T(
    'Time O(V + E): each node is copied once and each edge is looked at from both ends. Memory O(V): the map, and a call stack up to V deep.',
    'Время O(V + E): каждый узел копируем один раз, каждое ребро смотрим с двух концов. Память O(V): словарь и стек вызовов глубиной до V.',
  ),
  code: [
    'function cloneGraph(node):',
    '    copies = empty map  // old node → its copy',
    '    return clone(node)',
    '',
    'function clone(node):',
    '    if node in copies:',
    '        return copies[node]',
    '    copy = new node with node.val',
    '    copies[node] = copy  // before the neighbours',
    '    for next in node.neighbors:',
    '        copy.neighbors.add(clone(next))',
    '    return copy',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['alt', T('next neighbour; a copy taken from the map', 'следующий сосед; копия из словаря')],
    ['done', T('copied with all its neighbours', 'скопирован со всеми соседями')],
  ],
  // A breadth-first walk with a queue, without recursion (MAR-288): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/clone-graph.ts') },
  frames,
  render,
  check(fs) {
    // The copy has to have exactly the original's neighbour lists, in the same order, and the run returns 1′.
    const got = built(fs.at(-1)?.view);
    for (const x of IDS)
      if (got[x] !== ADJ[x].join(',')) return { ok: false, msg: `${prime(x)} has neighbours [${got[x]}], the original [${ADJ[x].join(',')}]` };
    // Every node reachable from the start, by a plain search, has its copy, and nothing else does.
    const seen = new Set<Id>([START]);
    const todo: Id[] = [START];
    for (let u = todo.pop(); u !== undefined; u = todo.pop())
      for (const w of ADJ[u])
        if (!seen.has(w)) {
          seen.add(w);
          todo.push(w);
        }
    const made = fs.at(-1)?.view.made ?? [];
    if (made.length !== seen.size || made.some((x) => !seen.has(x))) return { ok: false, msg: `copies of ${made.join(',')}` };
    const ret = fs.at(-1)?.calls?.stack[0]?.ret;
    return ret === prime(START) ? { ok: true } : { ok: false, msg: `returned ${ret}` };
  },
};

export default walkthrough;
