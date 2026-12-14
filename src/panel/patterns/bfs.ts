import { T, svg, text, node, edge, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern, Variant } from './core.ts';
import bfsTree from './bfs-tree.ts';
import type { View as TreeView } from './bfs-tree.ts';
import grid from './bfs-grid.ts';
import states from './bfs-states.ts';
import { ADJ, NAMES, POS, R } from './graph.ts';
import type { Name } from './graph.ts';

type View = { states: Partial<Record<Name, CellState>>; queue: Name[]; tree: string[]; edge: string | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const visited = new Set<Name>();
  const done = new Set<Name>();
  const tree: string[] = [];
  let queue: Name[] | null = null;
  let vis: Set<Name> | null = null;
  let nodeV: Name | null = null;
  let next: Name | null = null;
  let edgeNow: string | null = null;
  const vars = (): [string, string][] => [['queue', show(queue)], ['visited', show(vis)], ['node', show(nodeV)], ['next', show(next)]];
  const states = (): Partial<Record<Name, CellState>> => {
    const o: Partial<Record<Name, CellState>> = {};
    for (const n of visited) o[n] = done.has(n) ? 'done' : 'fr';
    if (nodeV) o[nodeV] = 'cur';
    return o;
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { states: states(), queue: [...(queue ?? [])], tree: [...tree], edge: edgeNow } });
  };

  queue = ['A'];
  push(1, 'Put the start, A, in the queue', 'Кладём старт, A, в очередь');
  vis = visited;
  visited.add('A');
  push(2, 'Mark A as visited', 'Отмечаем A посещённой');
  for (;;) {
    if (nodeV) done.add(nodeV);
    const head = queue.shift();
    if (head === undefined) {
      nodeV = null;
      next = null;
      edgeNow = null;
      push(3, 'The queue is empty: every node is reached', 'Очередь пуста: все вершины пройдены');
      break;
    }
    nodeV = head;
    next = null;
    edgeNow = null;
    const nb = ADJ[nodeV];
    push(
      4,
      nb.length ? `Take ${nodeV} from the front` : `Take ${nodeV} from the front. It has no neighbours`,
      nb.length ? `Берём ${nodeV} из начала очереди` : `Берём ${nodeV} из начала очереди. Соседей нет`,
    );
    for (const v of nb) {
      next = v;
      edgeNow = nodeV + v;
      push(5, `Look at ${nodeV}'s neighbour ${v}`, `Смотрим на соседа ${nodeV}: ${v}`);
      if (visited.has(v)) {
        push(6, `${v} is already visited, skip it`, `${v} уже посещена, пропускаем`);
        continue;
      }
      push(6, `${v} is not visited yet`, `${v} ещё не посещена`);
      visited.add(v);
      tree.push(nodeV + v);
      push(7, `Mark ${v} as visited`, `Отмечаем ${v} посещённой`);
      queue.push(v);
      push(8, `Put ${v} at the back of the queue`, `Кладём ${v} в конец очереди`);
    }
  }
  return f;
}

const graph: Variant<View> = {
  id: 'graph',
  label: T('Graph', 'Граф'),
  example: T(
    "find every node you can reach from A by following the arrows, nearest first: A's neighbours, then their neighbours. Answer, the order of the visit: A, B, C, D, E, F, G, H, I.",
    'найти все вершины, до которых можно дойти из A по стрелкам, по удалённости: сначала соседей A, потом их соседей. Ответ — порядок обхода: A, B, C, D, E, F, G, H, I.',
  ),
  idea: T(
    'The same, but in a graph several paths lead to one vertex, so visited vertices are marked. The first time the wave reaches a vertex is the shortest path to it.',
    'То же, но в графе к одной вершине ведут разные пути, поэтому посещённые вершины отмечаем. Первый раз, когда волна дошла до вершины, — это самый короткий путь до неё.',
  ),
  how: {
    en: [
      'Decide what a node is (a cell, a word, a state) and what its neighbours are.',
      'Put the start in the queue and mark it visited right away.',
      'Take from the front. Put each unvisited neighbour at the back and mark it visited as you add it.',
      'For distances, go level by level or store the distance with each node. Stop when you reach the target.',
    ],
    ru: [
      'Определи, что здесь вершина (клетка, слово, состояние) и кто её соседи.',
      'Положи старт в очередь и сразу отметь посещённым.',
      'Бери из начала. Каждого непосещённого соседа клади в конец и сразу отмечай.',
      'Для расстояний иди по уровням или храни расстояние вместе с вершиной. Остановись, когда дошёл до цели.',
    ],
  },
  code: [
    'function bfs(graph, start):',
    '    queue = [start]',
    '    visited = {start}',
    '    while queue is not empty:',
    '        node = queue.popFront()',
    '        for next in graph[node]:',
    '            if next not in visited:',
    '                visited.add(next)',
    '                queue.pushBack(next)',
  ],
  legend: [
    ['new', T('not reached', 'не достигнута')],
    ['fr', T('waiting in the queue', 'ждёт в очереди')],
    ['cur', T('current', 'текущая')],
    ['done', T('done', 'готова')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    [26, 86, 146].forEach((y, i) => (s += text(8, y, `${lang === 'ru' ? 'уровень' : 'level'} ${i}`, 'ts', 'start')));
    for (const u of NAMES)
      for (const v of ADJ[u]) {
        const kind: EdgeKind = view.edge === u + v ? 'cur' : view.tree.includes(u + v) ? 'tree' : 'new';
        s += edge(...POS[u], ...POS[v], kind, { r1: R, r2: R, arrow: true });
      }
    for (const n of NAMES) s += node(...POS[n], R, view.states[n] || 'new', n);
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, 180, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 112 });
    return svg(218, s);
  },
  check(fs) {
    const order = fs.filter((x) => x.line === 4).map((x) => x.vars.find(([k]) => k === 'node')?.[1]);
    const want = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    return order.join() === want.join() ? { ok: true } : { ok: false, msg: `visit order ${order.join()}` };
  },
};

const pattern: Pattern<TreeView> = {
  ...bfsTree,
  id: 'bfs',
  group: 'graphs',
  order: 2,
  name: T('Breadth-first search (BFS)', 'Поиск в ширину (BFS)'),
  short: T('Shortest paths, tree levels', 'Кратчайшие пути, уровни дерева'),
  recognise: T(
    'the shortest path when every step costs the same, the minimum number of moves, or a tree read level by level.',
    'кратчайший путь, когда каждый шаг стоит одинаково, минимум ходов или дерево по уровням.',
  ),
  variants: [graph, grid, states],
  uses: [
    {
      name: T('Downloading a site', 'Скачивание сайта'),
      text: T(
        'wget --recursive downloads a site in waves: the start page first, then the pages it links to, then the next layer. The -l option limits how many waves to go.',
        'wget --recursive скачивает сайт волнами: сначала стартовую страницу, потом страницы по ссылкам с неё, потом следующий слой. Ключ -l ограничивает, сколько волн пройти.',
      ),
    },
    {
      name: T('Garbage collection', 'Сборка мусора'),
      text: T(
        "A copying collector built on Cheney's algorithm moves live objects to a new area in waves: first the ones the program points to, then the ones they point to. The new area itself serves as the queue.",
        'Копирующий сборщик мусора по алгоритму Чейни переносит живые объекты в новую область волнами: сначала те, на которые ссылается программа, потом те, на которые ссылаются они. Очередью служит сама новая область памяти.',
      ),
    },
  ],
  thumb() {
    return `<svg viewBox="0 0 48 32">${edge(24, 7, 11, 25, 'tree', { r1: 5, r2: 5 })}${edge(24, 7, 37, 25, 'tree', { r1: 5, r2: 5 })}${node(24, 7, 5, 'done', '')}${node(11, 25, 5, 'fr', '')}${node(37, 25, 5, 'cur', '')}</svg>`;
  },
};

export default pattern;
