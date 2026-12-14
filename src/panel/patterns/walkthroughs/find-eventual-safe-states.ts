// 802. Find Eventual Safe States, on our own example: the card's queue run backwards. Start from the dead ends,
// walk each arrow against its direction and count down how many exits a node still has that are not known safe.
// 6 has an exit to the dead end 5, but its other arrow goes round the loop 3 → 4 → 6, so it stays at 1; so does 0.
import { T, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { drawGraph, joinWith, key } from './course-graph.ts';
import type { Arrow } from './course-graph.ts';

// graph[u]: the nodes u has arrows to.
const GRAPH: readonly (readonly number[])[] = [[1, 3], [2, 5], [], [4], [6], [], [3, 5]];
const N = GRAPH.length;
const ARROWS: Arrow[] = GRAPH.flatMap((to, u) => to.map((v): Arrow => [u, v]));
// back[v]: the nodes with an arrow into v, in the order of the nodes.
const BACK: number[][] = Array.from({ length: N }, (_, v) => ARROWS.filter(([, w]) => w === v).map(([u]) => u));
const POS: [number, number][] = [
  [36, 120],
  [126, 70],
  [216, 40],
  [126, 175],
  [284, 185],
  [326, 90],
  [236, 130],
];
const ROWS_Y = 220;

type View = {
  states: CellState[];
  out: number[] | null;
  kinds: Record<string, EdgeKind>;
  queue: number[];
  safe: number[];
  result: number[] | null;
};

const exitsEn = (n: number): string => `${n} ${n === 1 ? 'exit' : 'exits'}`;
const exitsRu = (n: number): string => `${n} ${n === 1 ? 'выход' : n >= 2 && n <= 4 ? 'выхода' : 'выходов'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const out: number[] = GRAPH.map((to) => to.length);
  const used = new Set<string>();
  let counted = false;
  let queue: number[] | null = null;
  let safe: number[] | null = null;
  let current: number | null = null;
  let prev: number | null = null;
  let arrow: string | null = null;
  let stuck: number[] = [];
  let result: number[] | null = null;
  const vars = (): [string, string][] => [
    ['outdegree', show(counted ? out : null)],
    ['queue', show(queue)],
    ['safe', show(safe)],
    ['node', show(current)],
    ['prev', show(prev)],
  ];
  const push = (line: number, en: string, ru: string): void => {
    const states: CellState[] = Array.from({ length: N }, () => 'new');
    for (const u of stuck) states[u] = 'out';
    for (const u of queue ?? []) states[u] = 'fr';
    for (const u of safe ?? []) states[u] = 'done';
    if (current !== null) states[current] = 'cur';
    if (prev !== null && !(queue ?? []).includes(prev)) states[prev] = 'alt';
    const kinds: Record<string, EdgeKind> = {};
    for (const k of used) kinds[k] = 'out';
    if (arrow) kinds[arrow] = 'cur';
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: { states, out: counted ? [...out] : null, kinds, queue: [...(queue ?? [])], safe: [...(safe ?? [])], result: result && [...result] },
    });
  };

  push(
    1,
    `Reverse every arrow to know who leads into each node: ${BACK.map((from, v) => (from.length ? `${v} ← ${from.join(', ')}` : '')).filter(Boolean).join('; ')}`,
    `Разворачиваем стрелки, чтобы знать, кто ведёт в каждую вершину: ${BACK.map((from, v) => (from.length ? `${v} ← ${from.join(', ')}` : '')).filter(Boolean).join('; ')}`,
  );
  counted = true;
  push(
    2,
    "Count each node's exits: the arrows out of it, not yet known to lead somewhere safe",
    'Считаем выходы каждой вершины: стрелки из неё, про которые ещё неизвестно, что они ведут в безопасное место',
  );
  queue = Array.from({ length: N }, (_, u) => u).filter((u) => out[u] === 0);
  push(
    3,
    `${joinWith(queue, 'and')} ${queue.length === 1 ? 'is a dead end' : 'are dead ends'}: no arrows out, every path from there has already ended. Queue them`,
    `${joinWith(queue, 'и')} — тупики: стрелок из них нет, любой путь оттуда уже закончился. В очередь`,
  );
  safe = [];
  push(4, 'No node is known safe yet', 'Пока ни одна вершина не признана безопасной');
  for (;;) {
    const head = queue.shift();
    if (head === undefined) {
      current = null;
      prev = null;
      arrow = null;
      stuck = Array.from({ length: N }, (_, u) => u).filter((u) => (out[u] ?? 0) > 0);
      push(
        5,
        `The queue is empty. ${joinWith(stuck, 'and')} still have an exit each: 3 → 4 → 6 → 3 is a loop, and 0 leads into it. A walk from them can go round forever`,
        `Очередь пуста. У ${joinWith(stuck, 'и')} остаётся по выходу: 3 → 4 → 6 → 3 — цикл, а 0 ведёт в него. Путь из них может ходить по кругу бесконечно`,
      );
      break;
    }
    current = head;
    prev = null;
    arrow = null;
    push(6, `Take ${current} from the front`, `Берём ${current} из начала очереди`);
    safe.push(current);
    push(
      7,
      `${current} is safe: every way out of it ends at a dead end`,
      `${current} безопасна: любой путь из неё заканчивается в тупике`,
    );
    for (const u of BACK[current] ?? []) {
      prev = u;
      arrow = key([u, current]);
      push(8, `Walk back along ${u} → ${current}`, `Идём назад по стрелке ${u} → ${current}`);
      const left = (out[u] ?? 0) - 1;
      out[u] = left;
      push(9, `${u} has one more safe exit: ${exitsEn(left)} left to check`, `У ${u} на один безопасный выход больше: проверить осталось ${exitsRu(left)}`);
      if (left !== 0) {
        const rest = (GRAPH[u] ?? []).filter((v) => !used.has(key([u, v])) && v !== current);
        push(
          10,
          `${u} still has an exit to ${joinWith(rest, 'and')}, not known safe: not yet`,
          `У ${u} ещё есть выход в ${joinWith(rest, 'и')}, про который неизвестно, что он безопасен: пока нет`,
        );
      } else {
        push(10, `Every exit of ${u} leads somewhere safe: ${u} is safe too`, `Все выходы ${u} ведут в безопасное место: ${u} тоже безопасна`);
        queue.push(u);
        push(11, `Put ${u} at the back of the queue`, `Кладём ${u} в конец очереди`);
      }
      used.add(arrow);
    }
  }
  result = [...safe].sort((x, y) => x - y);
  push(
    12,
    `Safe nodes came out as ${safe.join(', ')}; sorted, the answer is [${result.join(', ')}]`,
    `Безопасные вершины вышли в порядке ${safe.join(', ')}; по возрастанию ответ — [${result.join(', ')}]`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-eventual-safe-states',
  pattern: 'topological-sort',
  titleRu: 'Безопасные состояния графа',
  hook: T('Walk arrows back from dead ends; a node is safe once its out-count hits 0: O(n + e + n log n).', 'Идём по рёбрам назад от тупиков; вершина безопасна, когда её выходы кончились, O(n + e + n log n).'),
  label: T('From the dead ends back', 'От тупиков назад'),
  retold: T(
    `You get a directed graph: for each node, the list of nodes it has arrows to. A node with no arrows out is a dead end. A node is safe if every walk from it, whichever arrows it follows, ends at a dead end. Return all safe nodes in increasing order. Our example: ${GRAPH.map((to, u) => `${u} → [${to.join(', ')}]`).join(', ')}. The answer is [1, 2, 5].`,
    `Дан ориентированный граф: для каждой вершины — список вершин, в которые из неё идут стрелки. Вершина без исходящих стрелок — тупик. Вершина безопасна, если любой путь из неё, по каким бы стрелкам он ни шёл, заканчивается в тупике. Нужно вернуть все безопасные вершины по возрастанию. Наш пример: ${GRAPH.map((to, u) => `${u} → [${to.join(', ')}]`).join(', ')}. Ответ — [1, 2, 5].`,
  ),
  example: T(
    `${N} nodes. The number above a node is its out-degree: its exits not yet known to lead somewhere safe. The run walks the arrows backwards, from the dead ends.`,
    `${N} вершин. Число над вершиной — её исходящая степень: выходы, про которые ещё неизвестно, что они безопасны. Прогон идёт по стрелкам назад, от тупиков.`,
  ),
  why: {
    en: [
      'A dead end is safe. A node is safe exactly when all its arrows lead to safe nodes, so it joins the queue once its count of exits not known safe reaches 0.',
      'A node on a loop always keeps the arrow that goes on round the loop, and so does a node with an arrow into a loop: their count never reaches 0.',
      'The card counts arrows in and starts from what waits for nothing; here the arrows are walked backwards, so the count is of arrows out and the start is the dead ends.',
    ],
    ru: [
      'Тупик безопасен. Вершина безопасна ровно тогда, когда все её стрелки ведут в безопасные вершины, поэтому она попадает в очередь, как только число непроверенных выходов станет 0.',
      'У вершины в цикле всегда остаётся стрелка, которая идёт дальше по кругу, как и у вершины, из которой есть стрелка в цикл: их счётчик никогда не станет 0.',
      'Карточка считает входящие стрелки и начинает с того, что ничего не ждёт; здесь стрелки проходятся назад, поэтому считаем исходящие, а начинаем с тупиков.',
    ],
  },
  complexity: T(
    'Time O(n + e + n log n) for n nodes and e arrows: each arrow is reversed and walked back once, each node enters the queue at most once, and the safe nodes are sorted at the end. Memory O(n + e) for the reversed arrows, the counts and the queue.',
    'Время O(n + e + n log n) для n вершин и e стрелок: каждую стрелку разворачиваем и проходим назад один раз, каждая вершина попадает в очередь не больше одного раза, а в конце безопасные вершины сортируются. Память O(n + e) на развёрнутые стрелки, счётчики и очередь.',
  ),
  code: [
    'function eventualSafeNodes(graph):',
    '    back = every arrow of graph reversed',
    '    outdegree = arrows out of each node',
    '    queue = nodes with outdegree 0',
    '    safe = []',
    '    while queue is not empty:',
    '        node = queue.popFront()',
    '        safe.pushBack(node)',
    '        for prev in back[node]:',
    '            decrease outdegree[prev] by 1',
    '            if outdegree[prev] is 0:',
    '                queue.pushBack(prev)',
    '    return sorted(safe)',
  ],
  legend: [
    ['new', T('has exits not known safe', 'есть непроверенные выходы')],
    ['fr', T('in the queue', 'в очереди')],
    ['cur', T('current node', 'текущая вершина')],
    ['alt', T('where the reversed arrow leads', 'куда ведёт развёрнутая стрелка')],
    ['done', T('safe', 'безопасна')],
    ['out', T('never safe: a walk from it can loop', 'небезопасна: путь из неё может зациклиться')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = drawGraph({ pos: POS, arrows: ARROWS, states: view.states, counts: view.out, kinds: view.kinds });
    s += row(ru ? 'очередь' : 'queue', view.queue, ROWS_Y, { sub: ru ? 'начало слева' : 'front on the left', x0: 112 });
    s += row(ru ? 'безопасны' : 'safe', view.safe, ROWS_Y + 38, { x0: 112, state: 'done' });
    if (view.result !== null) s += text(352, ROWS_Y + 15, `return [${view.result.join(', ')}]`, 'th', 'end');
    return svg(ROWS_Y + 72, s, ru ? `Граф из ${N} вершин` : `A graph of ${N} nodes`);
  },
  check(fs) {
    // Brute force: a node is unsafe when it can reach a node that reaches itself, that is, a loop.
    const reach = (s: number): Set<number> => {
      const seen = new Set<number>();
      const stack = [...(GRAPH[s] ?? [])];
      while (stack.length) {
        const u = stack.pop() as number;
        if (seen.has(u)) continue;
        seen.add(u);
        stack.push(...(GRAPH[u] ?? []));
      }
      return seen;
    };
    const looped = Array.from({ length: N }, (_, u) => u).filter((u) => reach(u).has(u));
    const want = Array.from({ length: N }, (_, u) => u).filter((u) => !looped.includes(u) && ![...reach(u)].some((v) => looped.includes(v)));
    const got: number[] | null | undefined = fs.at(-1)?.view.result;
    return got && got.join() === want.join() ? { ok: true } : { ok: false, msg: `answer [${got?.join(', ')}], brute force [${want.join(', ')}]` };
  },
};

export default walkthrough;
