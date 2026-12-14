// 133. Clone Graph without recursion (MAR-288), on the same triangle 1 – 2 – 3 with the tail 3 – 4 – 5. A breadth-first
// walk: a node's copy is made and put in copies the moment the walk first sees the node, and the node is queued. When 2
// is taken from the queue, 1 and 3 are both in copies already: their copies are linked, and nothing is copied twice.
import { T, edge, node, row, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';

const IDS = [1, 2, 3, 4, 5] as const;
type Id = (typeof IDS)[number];
const ADJ: Record<Id, Id[]> = { 1: [2, 3], 2: [1, 3], 3: [1, 2, 4], 4: [3, 5], 5: [4] };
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
  queue: Id[];
  cur: Id | null;
  next: Id | null;
  // next was in copies already when the step looked it up.
  hit: boolean;
  done: Id[];
  // The old nodes in copies, in the order their copies were made.
  mapped: Id[];
  arrows: string[];
  fresh: string | null;
  look: string | null;
  tree: string[];
  ret: string | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const lists = new Map<Id, Id[]>();
  const queue: Id[] = [];
  const done: Id[] = [];
  const arrows: string[] = [];
  const tree: string[] = [];
  const madeBy = new Map<Id, Id>();
  let cur: Id | null = null;
  let next: Id | null = null;
  let hit = false;
  let fresh: string | null = null;
  let look: string | null = null;
  let ret: string | null = null;
  let started = false;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['node', String(START)],
        ['copies', `{${[...lists.keys()].map((k) => `${k}: ${prime(k)}`).join(', ')}}`],
        ['queue', started ? `[${queue.join(', ')}]` : '–'],
        ['cur', cur === null ? '–' : String(cur)],
        ['next', next === null ? '–' : String(next)],
      ],
      cap: T(en, ru),
      view: { queue: [...queue], cur, next, hit, done: [...done], mapped: [...lists.keys()], arrows: [...arrows], fresh, look, tree: [...tree], ret },
    });
    fresh = null;
  };

  push(1, `node is ${START}, not none: there is a graph to copy`, `node — это ${START}, а не none: есть что копировать`);
  lists.set(START, []);
  push(2, `copies = {${START}: ${prime(START)}}: the copy of the given node, no neighbours yet`, `copies = {${START}: ${prime(START)}}: копия данного узла, соседей пока нет`);
  queue.push(START);
  started = true;
  push(3, `queue = [${START}]: nodes whose copies still need their neighbours`, `queue = [${START}]: узлы, копиям которых ещё нужны соседи`);
  for (;;) {
    cur = null;
    next = null;
    look = null;
    hit = false;
    if (!queue.length) {
      push(4, 'The queue is empty: every copy has all its neighbours', 'Очередь пуста: у каждой копии все соседи');
      break;
    }
    push(4, `The queue holds ${queue.length === 1 ? 'one node' : `${queue.length} nodes`}: go on`, `В очереди ${queue.length === 1 ? 'один узел' : `${queue.length} узла`}: продолжаем`);
    const x = queue.shift() as Id;
    cur = x;
    push(5, `Take ${x} from the front of the queue: ${prime(x)} gets its neighbours now`, `Берём ${x} из начала очереди: теперь ${prime(x)} получит соседей`);
    for (const y of ADJ[x]) {
      next = y;
      look = undirected(x, y);
      hit = false;
      push(6, `The next neighbour of ${x}: ${y}`, `Следующий сосед ${x}: ${y}`);
      if (!lists.has(y)) {
        push(7, `${y} is not in copies: the walk sees it for the first time`, `${y} нет в copies: обход видит его впервые`);
        lists.set(y, []);
        madeBy.set(y, x);
        tree.push(undirected(x, y));
        push(8, `copies[${y}] = ${prime(y)}, a new node with no neighbours yet`, `copies[${y}] = ${prime(y)}, новый узел, соседей пока нет`);
        queue.push(y);
        push(9, `Put ${y} at the back of the queue: ${prime(y)} gets its neighbours later`, `Ставим ${y} в конец очереди: ${prime(y)} получит соседей потом`);
      } else {
        hit = true;
        const from = madeBy.get(y);
        push(
          7,
          y === START
            ? `${y} is in copies already: it is the node we started from. Without the map the walk would copy it again and go round the triangle forever`
            : `${y} is in copies already: ${prime(y)} was made when ${from} saw it. No second copy`,
          y === START
            ? `${y} уже есть в copies: с него мы начали. Без словаря обход скопировал бы его снова и ходил бы по треугольнику бесконечно`
            : `${y} уже есть в copies: ${prime(y)} сделали, когда его увидел ${from}. Второй копии не делаем`,
        );
      }
      (lists.get(x) ?? []).push(y);
      arrows.push(arrow(x, y));
      fresh = arrow(x, y);
      push(10, `Add ${prime(y)} to the neighbours of ${prime(x)}`, `Добавляем ${prime(y)} в соседи ${prime(x)}`);
    }
    next = null;
    look = null;
    hit = false;
    done.push(x);
    push(6, `${prime(x)} has all its neighbours, [${(lists.get(x) ?? []).map(prime).join(', ')}]`, `У ${prime(x)} все соседи: [${(lists.get(x) ?? []).map(prime).join(', ')}]`);
  }
  ret = prime(START);
  push(
    11,
    `Return copies[${START}] = ${prime(START)}: ${IDS.length} new nodes, one copy each, the same graph as with recursion`,
    `Возвращаем copies[${START}] = ${prime(START)}: ${IDS.length} новых узлов, у каждого одна копия — тот же граф, что и с рекурсией`,
  );
  return f;
}

const R = 15;
const TOP = 30;
const POS: Record<Id, [number, number]> = { 1: [30, 44], 2: [130, 44], 3: [80, 104], 4: [30, 164], 5: [130, 164] };
const SHIFT = 192;
const CPOS = (v: Id): [number, number] => [POS[v][0] + SHIFT, POS[v][1]];
const ROWS_Y = 196;

function render(v: View, lang: ContentLang): string {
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
  const st = (x: Id): CellState =>
    x === v.cur ? 'cur' : x === v.next ? 'alt' : v.queue.includes(x) ? 'fr' : v.done.includes(x) ? 'done' : 'new';
  for (const x of IDS) {
    s += node(...POS[x], R, st(x), x);
    if (v.mapped.includes(x)) s += node(...CPOS(x), R, st(x) === 'new' ? 'fr' : st(x), prime(x));
  }
  s += row(
    'copies',
    v.mapped.map((x): [string, CellState] => [`${x}→${prime(x)}`, x === v.next && v.hit ? 'alt' : 'done']),
    ROWS_Y,
    { x0: 80, w: 52, gap: 4 },
  );
  s += row(
    lang === 'ru' ? 'очередь' : 'queue',
    v.queue.map((x): [string, CellState] => [String(x), 'fr']),
    ROWS_Y + 40,
    { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 124, w: 32 },
  );
  return svg(ROWS_Y + 78, s, 'triangle 1 – 2 – 3 with a tail 3 – 4 – 5, and its copy');
}

const alt: AltRun<View> = {
  example: T(
    'copy the same graph without recursion: a queue walks it breadth-first from node 1, and copies is filled the moment a node is first seen.',
    'скопировать тот же граф без рекурсии: очередь обходит его в ширину от узла 1, а copies заполняется, как только узел впервые увиден.',
  ),
  why: {
    en: [
      'The queue reaches every node of a connected graph from the given one, and each node’s copy is made the first time the walk sees it.',
      'A node seen again, through a cycle or from another side, is found in copies, so its copy is linked and not made twice, and the walk never goes round forever.',
      'Each node taken from the queue links its copy to the copies of its neighbours, in the order of its list, so the copy has the same edges and no link into the old graph.',
    ],
    ru: [
      'Очередь доходит от данного узла до каждого узла связного графа, а копия узла делается, когда обход видит его впервые.',
      'Узел, увиденный снова — по циклу или с другой стороны, — уже есть в copies, поэтому его копию связываем, а не делаем второй раз, и обход не ходит по кругу.',
      'Каждый узел из очереди связывает свою копию с копиями соседей в порядке своего списка, поэтому у копии те же рёбра и ни одной ссылки в старый граф.',
    ],
  },
  complexity: T(
    'Time O(V + E): each node is queued once and each edge is looked at from both ends. Memory O(V) for copies and the queue, and no call stack.',
    'Время O(V + E): каждый узел встаёт в очередь один раз, каждое ребро смотрим с двух концов. Память O(V) на copies и очередь, а стека вызовов нет.',
  ),
  code: [
    'function cloneGraph(node):',
    '    if node is none: return none  // an empty graph',
    '    copies = {node: new node with node.val}',
    '    queue = [node]',
    '    while queue is not empty:',
    '        cur = queue.pop from the front',
    '        for next in cur.neighbors:',
    '            if next not in copies:',
    '                copies[next] = new node with next.val',
    '                queue.push(next)',
    '            copies[cur].neighbors.add(copies[next])',
    '    return copies[node]',
  ],
  legend: [
    ['new', T('not seen yet', 'ещё не видели')],
    ['fr', T('in the queue: its copy waits for neighbours', 'в очереди: его копия ждёт соседей')],
    ['cur', T('node just taken from the queue', 'узел, только что взятый из очереди')],
    ['alt', T('next neighbour; a copy taken from the map', 'следующий сосед; копия из словаря')],
    ['done', T('copied with all its neighbours', 'скопирован со всеми соседями')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.view.ret ?? '–',
  check(fs) {
    const v = fs.at(-1)?.view;
    for (const x of IDS) {
      const got = (v?.arrows ?? []).filter((k) => k.startsWith(`${x}>`)).map((k) => k.split('>')[1]).join(',');
      if (got !== ADJ[x].join(',')) return { ok: false, msg: `${prime(x)} has neighbours [${got}], the original [${ADJ[x].join(',')}]` };
    }
    // Every node reachable from the start, by a plain search, has its copy, and nothing else does.
    const seen = new Set<Id>([START]);
    const todo: Id[] = [START];
    for (let u = todo.pop(); u !== undefined; u = todo.pop())
      for (const w of ADJ[u])
        if (!seen.has(w)) {
          seen.add(w);
          todo.push(w);
        }
    const made = v?.mapped ?? [];
    if (made.length !== seen.size || made.some((x) => !seen.has(x))) return { ok: false, msg: `copies of ${made.join(',')}` };
    return v?.ret === prime(START) ? { ok: true } : { ok: false, msg: `returned ${v?.ret}` };
  },
};

export default alt;
