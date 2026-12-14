import { T, callStack, edge, node, row, show, svg } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';
import { ADJ, NAMES, POS, R } from './graph.ts';
import type { Name } from './graph.ts';

type View = { stack: Name[]; done: Name[]; tree: string[]; skipped: string[]; edge: string | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: { node: Name; next: Name | null }[] = [];
  const visited = new Set<Name>();
  const done: Name[] = [];
  const tree: string[] = [];
  const skipped: string[] = [];
  let edgeNow: string | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const top = stack[stack.length - 1];
    f.push({
      line,
      vars: [['visited', show(visited)], ['node', show(top?.node)], ['next', show(top?.next)]],
      cap: T(en, ru),
      view: { stack: stack.map((c) => c.node), done: [...done], tree: [...tree], skipped: [...skipped], edge: edgeNow },
      calls: calls.snapshot(),
    });
  };

  const dfs = (u: Name): void => {
    const me = { node: u, next: null as Name | null };
    stack.push(me);
    calls.enter('dfs', u);
    edgeNow = null;
    visited.add(u);
    push(1, `Enter dfs(${u}) and mark ${u} as visited`, `Входим в dfs(${u}) и отмечаем ${u} посещённой`);
    for (const v of ADJ[u]) {
      me.next = v;
      edgeNow = u + v;
      push(2, `Look at ${u}'s neighbour ${v}`, `Смотрим на соседа ${u}: ${v}`);
      if (visited.has(v)) {
        skipped.push(u + v);
        push(3, `${v} is already visited, skip it`, `${v} уже посещена, пропускаем`);
        continue;
      }
      push(3, `${v} is not visited yet`, `${v} ещё не посещена`);
      tree.push(u + v);
      push(4, `Go deeper: dfs(${v})`, `Идём глубже: dfs(${v})`);
      dfs(v);
      edgeNow = u + v;
      push(4, `dfs(${v}) is done: back in dfs(${u})`, `dfs(${v}) закончил: вернулись в dfs(${u})`);
    }
    me.next = null;
    edgeNow = null;
    push(
      2,
      stack.length === 1
        ? `No neighbours of ${u} left: every node reachable from ${u} is visited`
        : ADJ[u].length === 0 ? `${u} has no neighbours: return` : `No neighbours of ${u} left: return`,
      stack.length === 1
        ? `Соседи ${u} закончились: все вершины, достижимые из ${u}, посещены`
        : ADJ[u].length === 0 ? `У ${u} нет соседей: возвращаемся` : `Соседи ${u} закончились: возвращаемся`,
    );
    done.push(u);
    stack.pop();
    calls.leave();
  };

  dfs('A');
  return f;
}

const variant: Variant<View> = {
  id: 'graph',
  label: T('Graph', 'Граф'),
  example: T(
    'find every node you can reach from A by following the arrows. DFS follows one road to its end before it turns back. The same graph as on the BFS card. Answer, the order of the visit: A, B, E, F, C, G, D, H, I.',
    'найти все вершины, до которых можно дойти из A по стрелкам. DFS идёт по одной дороге до упора и только потом возвращается. Граф тот же, что в карточке BFS. Ответ — порядок обхода: A, B, E, F, C, G, D, H, I.',
  ),
  idea: T(
    'The same, but in a graph several paths can lead to one vertex and there can be cycles. So visited vertices are marked, so as not to enter them again.',
    'То же, но в графе к одной вершине могут вести разные пути и бывают циклы. Поэтому посещённые вершины отмечаем, чтобы не зайти в них снова.',
  ),
  how: {
    en: [
      'Decide what a node is (a vertex, a cell, a state) and what its neighbours are.',
      'Write dfs(node): add it to visited first, then call dfs on every neighbour that is not visited yet.',
      'Start dfs from every node nobody has visited yet. Each start is a new connected part.',
      'To compute something, return it from dfs and combine what the calls below return: a size, a path, whether a target was found.',
    ],
    ru: [
      'Определи, что здесь вершина (узел, клетка, состояние) и кто её соседи.',
      'Напиши dfs(вершина): сначала добавь её в visited, потом вызови dfs для каждого соседа, которого там ещё нет.',
      'Запускай dfs из каждой вершины, которую ещё никто не посетил. Каждый такой запуск — новая компонента связности.',
      'Чтобы что-то посчитать, возвращай это из dfs и собирай ответы вызовов ниже: размер, путь, нашлась ли цель.',
    ],
  },
  code: ['function dfs(node):', '    visited.add(node)', '    for next in graph[node]:', '        if next not in visited:', '            dfs(next)'],
  legend: [
    ['new', T('not visited', 'не посещена')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['done', T('finished', 'пройдена')],
  ],
  frames,
  render(view, lang) {
    const top = view.stack[view.stack.length - 1];
    const state = (n: Name): CellState => (n === top ? 'cur' : view.stack.includes(n) ? 'fr' : view.done.includes(n) ? 'done' : 'new');
    let s = '';
    for (const u of NAMES)
      for (const v of ADJ[u]) {
        const kind: EdgeKind = view.edge === u + v ? 'cur' : view.tree.includes(u + v) ? 'tree' : view.skipped.includes(u + v) ? 'out' : 'new';
        s += edge(...POS[u], ...POS[v], kind, { r1: R, r2: R, arrow: true });
      }
    for (const n of NAMES) s += node(...POS[n], R, state(n), n);
    s += row(
      lang === 'ru' ? 'стек вызовов' : 'call stack',
      view.stack.map((n, i): [string, CellState] => [n, i === view.stack.length - 1 ? 'cur' : 'fr']),
      180,
      { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 112 },
    );
    return svg(218, s);
  },
  check(fs) {
    const want: Name[] = [];
    const seen = new Set<Name>();
    const walk = (u: Name): void => {
      seen.add(u);
      want.push(u);
      for (const v of ADJ[u]) if (!seen.has(v)) walk(v);
    };
    walk('A');
    const order = fs.filter((x) => x.line === 1).map((x) => x.vars.find(([k]) => k === 'node')?.[1]);
    return order.join() === want.join() ? { ok: true } : { ok: false, msg: `visit order ${order.join()}` };
  },
};

export default variant;
