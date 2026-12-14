import { T, svg, node, edge, cell, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern } from './core.ts';

const NODES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
type Course = (typeof NODES)[number];
type View = {
  states: Partial<Record<Course, CellState>>;
  deg: Partial<Record<Course, number>> | null;
  queue: Course[];
  order: Course[];
  arrow: string | null;
  removed: string[];
};

const ADJ: Record<Course, Course[]> = { A: ['C'], B: ['C', 'E'], C: ['D'], D: ['F'], E: ['F'], F: [] };
const POS: Record<Course, [number, number]> = { A: [44, 42], B: [44, 106], C: [136, 42], D: [228, 42], E: [136, 106], F: [320, 74] };
const R = 15;
const coursesEn = (n: number): string => `${n} ${n === 1 ? 'course' : 'courses'}`;
const coursesRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? 'курс' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'курса' : 'курсов';
  return `${n} ${word}`;
};
const joinWith = (items: readonly string[], and: string): string => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items.at(-1)}`);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const deg: Partial<Record<Course, number>> = {};
  const removed = new Set<string>();
  let counted = false;
  let queue: Course[] | null = null;
  let order: Course[] | null = null;
  let course: Course | null = null;
  let next: Course | null = null;
  let arrow: string | null = null;
  const degText = (): string => `{${NODES.map((n) => `${n}: ${deg[n]}`).join(', ')}}`;
  const vars = (): [string, string][] => [['indegree', show(counted ? degText() : null)], ['queue', show(queue)], ['order', show(order)], ['course', show(course)], ['next', show(next)]];
  const states = (): Partial<Record<Course, CellState>> => {
    const o: Partial<Record<Course, CellState>> = {};
    for (const n of NODES) o[n] = 'new';
    for (const n of queue ?? []) o[n] = 'fr';
    for (const n of order ?? []) o[n] = 'done';
    if (course) o[course] = 'cur';
    if (next && !(queue ?? []).includes(next)) o[next] = 'alt';
    return o;
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: { states: states(), deg: counted ? { ...deg } : null, queue: [...(queue ?? [])], order: [...(order ?? [])], arrow, removed: [...removed] },
    });
  };

  for (const n of NODES) deg[n] = 0;
  for (const n of NODES) for (const m of ADJ[n]) deg[m] = (deg[m] ?? 0) + 1;
  counted = true;
  push(1, 'Count the arrows into each course', 'Считаем стрелки, входящие в каждый курс');
  queue = NODES.filter((n) => deg[n] === 0);
  push(
    2,
    `${joinWith(queue, 'and')} ${queue.length === 1 ? 'has' : 'have'} in-degree 0: queue ${queue.length === 1 ? 'it' : 'them'}`,
    `У ${joinWith(queue, 'и')} входящая степень 0: в очередь`,
  );
  order = [];
  push(3, 'The order starts empty', 'Порядок пока пуст');
  for (;;) {
    const head = queue.shift();
    if (head === undefined) {
      course = null;
      next = null;
      arrow = null;
      const all = order.length === NODES.length;
      push(
        4,
        all ? 'The queue is empty: every course is placed' : 'The queue is empty, but some courses still wait',
        all ? 'Очередь пуста: все курсы расставлены' : 'Очередь пуста, но какие-то курсы всё ещё ждут',
      );
      break;
    }
    course = head;
    next = null;
    arrow = null;
    const leaves = ADJ[course].length > 0;
    push(
      5,
      leaves ? `Take ${course} from the front` : `Take ${course} from the front. No arrows leave it`,
      leaves ? `Берём ${course} из начала очереди` : `Берём ${course} из начала очереди. Из него стрелок нет`,
    );
    order.push(course);
    push(6, `Add ${course} to the order`, `Добавляем ${course} в порядок`);
    for (const v of ADJ[course]) {
      next = v;
      arrow = course + v;
      push(7, `Follow the arrow ${course} → ${v}`, `Идём по стрелке ${course} → ${v}`);
      const left = (deg[v] ?? 0) - 1;
      deg[v] = left;
      push(8, `${v}'s in-degree is now ${left}`, `Входящая степень ${v} теперь ${left}`);
      if (left !== 0) {
        push(9, `${v} still waits for ${coursesEn(left)}`, `${v} ещё ждёт ${coursesRu(left)}`);
      } else {
        push(9, `${v} waits for nothing: ready`, `${v} больше ничего не ждёт: готов`);
        queue.push(v);
        push(10, `Put ${v} at the back of the queue`, `Кладём ${v} в конец очереди`);
      }
      removed.add(arrow);
    }
  }
  push(11, `The answer: ${order.join(', ')}`, `Ответ: ${order.join(', ')}`);
  return f;
}

const pattern: Pattern<View> = {
  id: 'topological-sort',
  group: 'graphs',
  order: 5,
  name: T('Topological sort', 'Топологическая сортировка'),
  short: T('Order tasks that depend on each other', 'Порядок задач с зависимостями'),
  example: T(
    `courses ${NODES[0]} to ${NODES[NODES.length - 1]}, where an arrow X → Y means X must be taken before Y: ${NODES.flatMap((a) => ADJ[a].map((b) => `${a} → ${b}`)).join(', ')}. In what order can you take them all? Answer: A, B, C, E, D, F.`,
    `курсы ${NODES[0]}–${NODES[NODES.length - 1]}; стрелка X → Y значит, что X нужно пройти раньше Y: ${NODES.flatMap((a) => ADJ[a].map((b) => `${a} → ${b}`)).join(', ')}. В каком порядке пройти все курсы? Ответ: A, B, C, E, D, F.`,
  ),
  recognise: T(
    'tasks with dependencies, such as prerequisites, a build order or "a must come before b", or a cycle check in a directed graph.',
    'задачи с зависимостями, например курсы, которые надо пройти раньше других, порядок сборки или «a должно идти раньше b», а также поиск цикла в ориентированном графе.',
  ),
  idea: T(
    "First take what waits for nothing and strike it from the others' dependencies, which frees the next ones. The order comes out in one pass, and if at some point nothing is free, the dependencies form a loop.",
    'Сначала берём то, что ничего не ждёт, и вычёркиваем его из чужих зависимостей: от этого освобождается следующее. Порядок складывается за один проход, а если в какой-то момент свободного нет, значит, зависимости зациклились.',
  ),
  how: {
    en: [
      "Draw an arrow from each task to the tasks that depend on it. Count each node's in-degree: the arrows coming in.",
      'Queue every node with in-degree 0: nothing holds it back.',
      'Take from the front and add it to the order. Lower the in-degree of each node it points to, and queue those that reach 0.',
      'If the order ends up shorter than the number of nodes, there is a cycle and no valid order.',
    ],
    ru: [
      'Проведи стрелку от каждой задачи к задачам, которые от неё зависят. Посчитай входящую степень каждой вершины: сколько стрелок в неё входит.',
      'Положи в очередь все вершины со степенью 0: их ничто не держит.',
      'Бери из начала очереди и добавляй в порядок. Уменьшай степень каждой вершины, на которую она указывает, и клади в очередь те, у кого стало 0.',
      'Если порядок вышел короче, чем число вершин, в графе есть цикл и правильного порядка нет.',
    ],
  },
  code: [
    'function courseOrder(graph):',
    '    indegree = arrows into each course',
    '    queue = courses with indegree 0',
    '    order = []',
    '    while queue is not empty:',
    '        course = queue.popFront()',
    '        order.pushBack(course)',
    '        for next in graph[course]:',
    '            decrease indegree[next] by 1',
    '            if indegree[next] is 0:',
    '                queue.pushBack(next)',
    '    return order',
  ],
  legend: [
    ['new', T('waits for other courses', 'ждёт другие курсы')],
    ['fr', T('in the queue', 'в очереди')],
    ['cur', T('current course', 'текущий курс')],
    ['alt', T('where the arrow leads', 'куда ведёт стрелка')],
    ['done', T('in the order', 'в порядке')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    for (const u of NODES)
      for (const v of ADJ[u]) {
        const kind: EdgeKind = view.arrow === u + v ? 'cur' : view.removed.includes(u + v) ? 'out' : 'new';
        s += edge(...POS[u], ...POS[v], kind, { r1: R, r2: R, arrow: true });
      }
    for (const n of NODES) {
      const [x, y] = POS[n];
      s += node(x, y, R, view.states[n] ?? 'new', n);
      if (view.deg) s += cell(x - 9, y - 35, 18, 16, 'new', view.deg[n]);
    }
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, 134, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 112 });
    s += row(lang === 'ru' ? 'порядок' : 'order', view.order, 172, { x0: 112, state: 'done' });
    return svg(210, s);
  },
  uses: [
    {
      name: T('Building programs', 'Сборка программ'),
      text: T(
        'make and Bazel build files in an order where everything a file depends on is ready first. If the dependencies loop, make warns about a circular dependency.',
        'make и Bazel собирают файлы в таком порядке, чтобы всё, от чего файл зависит, было готово раньше. Если зависимости замкнулись, make предупреждает о цикле.',
      ),
    },
    {
      name: T('Excel', 'Excel'),
      text: T(
        'Excel recalculates cells in dependency order: first the cells others refer to, then the cells that refer to them. If formulas refer to each other in a circle, it reports a circular reference.',
        'Excel пересчитывает ячейки в порядке зависимостей: сначала те, на которые ссылаются, потом те, что ссылаются на них. Если формулы ссылаются друг на друга по кругу, он сообщает о циклической ссылке.',
      ),
    },
    {
      name: T('Python', 'Python'),
      text: T(
        'The standard library has graphlib.TopologicalSorter: it hands out tasks whose dependencies are all done and raises an error on a cycle.',
        'В стандартной библиотеке есть graphlib.TopologicalSorter: он выдаёт задачи, у которых готовы все зависимости, и сообщает об ошибке, если есть цикл.',
      ),
    },
  ],
  thumb() {
    const e = (x1: number, y1: number, x2: number, y2: number, kind: EdgeKind): string => edge(x1, y1, x2, y2, kind, { r1: 5, r2: 5 });
    return `<svg viewBox="0 0 48 32">${e(7, 8, 24, 16, 'tree')}${e(7, 24, 24, 16, 'tree')}${e(24, 16, 41, 16, 'new')}${node(7, 8, 5, 'done', '')}${node(7, 24, 5, 'done', '')}${node(24, 16, 5, 'cur', '')}${node(41, 16, 5, 'new', '')}</svg>`;
  },
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'order')?.[1] ?? '';
    const got = shown.slice(1, -1).split(', ');
    const valid = new Set<string>();
    const place = (done: Course[], rest: readonly Course[]): void => {
      if (!rest.length) {
        if (NODES.every((u) => ADJ[u].every((v) => done.indexOf(u) < done.indexOf(v)))) valid.add(done.join());
        return;
      }
      rest.forEach((n, i) => place([...done, n], rest.filter((_, j) => j !== i)));
    };
    place([], NODES);
    return valid.has(got.join()) ? { ok: true } : { ok: false, msg: `order ${got.join()} is not among the ${valid.size} valid orders` };
  },
};

export default pattern;
