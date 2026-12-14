// 210. Course Schedule II, on our own example: build the arrows from the pairs first, where the trap is the
// direction (the pair [0, 3] is the arrow 3 → 0), then take free courses from a queue. Course 0 is not first:
// it waits for both 3 and 5, and only 5, the second of them, sets it free.
import { T, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { coursesEn, coursesRu, drawGraph, joinWith, key } from './course-graph.ts';
import type { Arrow } from './course-graph.ts';

const N = 6;
// [a, b]: course b comes before course a.
const PAIRS: readonly (readonly [number, number])[] = [
  [0, 3],
  [0, 5],
  [1, 0],
  [2, 5],
  [4, 1],
  [4, 2],
];
const POS: [number, number][] = [
  [130, 50],
  [230, 50],
  [180, 140],
  [36, 50],
  [320, 95],
  [70, 140],
];
const ROWS_Y = 178;

type View = {
  states: CellState[];
  deg: number[];
  arrows: Arrow[];
  kinds: Record<string, EdgeKind>;
  queue: number[] | null;
  order: number[] | null;
  result: number[] | null;
};

const pairText = ([a, b]: readonly [number, number]): string => `[${a}, ${b}]`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const graph: number[][] = Array.from({ length: N }, () => []);
  const deg: number[] = new Array(N).fill(0);
  const arrows: Arrow[] = [];
  const used = new Set<string>();
  let started = false;
  let a: number | null = null;
  let b: number | null = null;
  let queue: number[] | null = null;
  let order: number[] | null = null;
  let course: number | null = null;
  let next: number | null = null;
  let arrow: string | null = null;
  let result: number[] | null = null;
  const vars = (): [string, string][] => [
    ['a', show(a)],
    ['b', show(b)],
    ['indegree', show(started ? deg : null)],
    ['queue', show(queue)],
    ['order', show(order)],
    ['course', show(course)],
    ['next', show(next)],
  ];
  const push = (line: number, en: string, ru: string): void => {
    const states: CellState[] = Array.from({ length: N }, () => 'new');
    for (const u of queue ?? []) states[u] = 'fr';
    for (const u of order ?? []) states[u] = 'done';
    if (course !== null) states[course] = 'cur';
    if (next !== null && !(queue ?? []).includes(next)) states[next] = 'alt';
    if (a !== null && b !== null) {
      states[b] = 'cur';
      states[a] = 'alt';
    }
    const kinds: Record<string, EdgeKind> = {};
    for (const k of used) kinds[k] = 'out';
    if (arrow) kinds[arrow] = 'cur';
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states,
        deg: [...deg],
        arrows: [...arrows],
        kinds,
        queue: queue && [...queue],
        order: order && [...order],
        result: result && [...result],
      },
    });
  };

  push(1, 'No arrows yet: an empty list of next courses for each course', 'Стрелок пока нет: у каждого курса пустой список следующих');
  started = true;
  push(2, 'Every in-degree starts at 0', 'Все входящие степени сначала 0');
  for (const [pa, pb] of PAIRS) {
    a = pa;
    b = pb;
    graph[pb]?.push(pa);
    arrows.push([pb, pa]);
    arrow = key([pb, pa]);
    push(
      4,
      `${pairText([pa, pb])}: ${pb} comes before ${pa}, so the arrow goes ${pb} → ${pa}, not the other way`,
      `${pairText([pa, pb])}: ${pb} идёт раньше ${pa}, поэтому стрелка ${pb} → ${pa}, а не наоборот`,
    );
    deg[pa] = (deg[pa] ?? 0) + 1;
    push(5, `${pa} now waits for ${coursesEn(deg[pa] ?? 0)}`, `${pa} теперь ждёт ${coursesRu(deg[pa] ?? 0)}`);
  }
  a = null;
  b = null;
  arrow = null;
  queue = Array.from({ length: N }, (_, u) => u).filter((u) => deg[u] === 0);
  push(
    6,
    `${joinWith(queue, 'and')} ${queue.length === 1 ? 'has' : 'have'} in-degree 0: queue ${queue.length === 1 ? 'it' : 'them'}. Course 0 is not among them`,
    `У ${joinWith(queue, 'и')} входящая степень 0: в очередь. Курса 0 среди них нет`,
  );
  order = [];
  push(7, 'The order starts empty', 'Порядок пока пуст');
  for (;;) {
    const head = queue.shift();
    if (head === undefined) {
      course = null;
      next = null;
      arrow = null;
      push(8, 'The queue is empty', 'Очередь пуста');
      break;
    }
    course = head;
    next = null;
    arrow = null;
    const leaves = (graph[course] ?? []).length > 0;
    push(
      9,
      leaves ? `Take ${course} from the front` : `Take ${course} from the front. No arrows leave it`,
      leaves ? `Берём ${course} из начала очереди` : `Берём ${course} из начала очереди. Из него стрелок нет`,
    );
    order.push(course);
    push(10, `Add ${course} to the order`, `Добавляем ${course} в порядок`);
    for (const v of graph[course] ?? []) {
      next = v;
      arrow = key([course, v]);
      push(11, `Follow the arrow ${course} → ${v}`, `Идём по стрелке ${course} → ${v}`);
      const left = (deg[v] ?? 0) - 1;
      deg[v] = left;
      push(12, `${v}'s in-degree is now ${left}`, `Входящая степень ${v} теперь ${left}`);
      if (left !== 0) {
        const from = PAIRS.filter(([pa, pb]) => pa === v && !used.has(key([pb, pa])) && pb !== course).map(([, pb]) => pb);
        push(13, `${v} still waits for ${coursesEn(left)}: ${joinWith(from, 'and')}`, `${v} ещё ждёт ${coursesRu(left)}: ${joinWith(from, 'и')}`);
      } else {
        push(
          13,
          v === 0 ? `${v} waits for nothing now: both 3 and 5 are in the order. Ready` : `${v} waits for nothing: ready`,
          v === 0 ? `${v} больше ничего не ждёт: и 3, и 5 уже в порядке. Готов` : `${v} больше ничего не ждёт: готов`,
        );
        queue.push(v);
        push(14, `Put ${v} at the back of the queue`, `Кладём ${v} в конец очереди`);
      }
      used.add(arrow);
    }
  }
  const all = order.length === N;
  push(
    15,
    all ? `All ${N} courses are in the order: the pairs hold no loop` : `Only ${order.length} of ${N} courses are in the order: there is a loop`,
    all ? `В порядке все ${N} курсов: цикла в парах нет` : `В порядке только ${order.length} из ${N} курсов: есть цикл`,
  );
  result = all ? [...order] : [];
  if (all) push(17, `Return the order: ${order.join(', ')}`, `Возвращаем порядок: ${order.join(', ')}`);
  else push(16, 'Return an empty list: no order exists', 'Возвращаем пустой список: порядка нет');
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'course-schedule-ii',
  pattern: 'topological-sort',
  titleRu: 'Расписание курсов II',
  hook: T('Queue the courses with in-degree 0 and append them to the order as they leave: O(n + p).', 'Курсы, у которых входящая степень стала 0, идут в очередь и в ответ по порядку, O(n + p).'),
  retold: T(
    `There are n courses, numbered from 0 to n − 1, and a list of pairs [a, b]: course b has to be taken before course a. Return an order in which all the courses can be taken; any such order will do. If there is none, return an empty list. Our example: 6 courses and the pairs ${PAIRS.map(pairText).join(', ')}. One answer is [3, 5, 0, 2, 1, 4].`,
    `Есть n курсов с номерами от 0 до n − 1 и список пар [a, b]: курс b нужно пройти раньше курса a. Нужно вернуть порядок, в котором можно пройти все курсы; подойдёт любой такой. Если его нет, вернуть пустой список. Наш пример: 6 курсов и пары ${PAIRS.map(pairText).join(', ')}. Один из ответов — [3, 5, 0, 2, 1, 4].`,
  ),
  example: T(
    `6 courses and ${PAIRS.length} pairs. The arrows are drawn as the pairs are read, b → a for [a, b]; the number above a course is how many courses it still waits for.`,
    `6 курсов и ${PAIRS.length} пар. Стрелки появляются по мере чтения пар: b → a для [a, b]; число над курсом — сколько курсов он ещё ждёт.`,
  ),
  why: {
    en: [
      'A pair [a, b] is an arrow b → a, so the in-degree of a course is the number of courses that must come before it.',
      'A course is added to the order only after every course with an arrow into it, so the order keeps every pair.',
      'If there is a loop, the courses on it never reach in-degree 0: the order comes out shorter than n, and the answer is an empty list.',
    ],
    ru: [
      'Пара [a, b] — это стрелка b → a, поэтому входящая степень курса — это число курсов, которые должны идти раньше него.',
      'Курс попадает в порядок только после всех курсов, от которых в него идут стрелки, поэтому порядок соблюдает каждую пару.',
      'Если есть цикл, у курсов в нём степень никогда не станет 0: порядок выйдет короче n, и ответ — пустой список.',
    ],
  },
  complexity: T(
    'Time O(n + p) for n courses and p pairs: each pair is read once, each course enters the queue at most once and each arrow is followed once. Memory O(n + p) for the arrows, the in-degrees, the queue and the order.',
    'Время O(n + p) для n курсов и p пар: каждую пару читаем один раз, каждый курс попадает в очередь не больше одного раза, по каждой стрелке проходим один раз. Память O(n + p) на стрелки, степени, очередь и порядок.',
  ),
  code: [
    'function findOrder(n, prerequisites):',
    '    graph = an empty list for each course',
    '    indegree = 0 for each course',
    '    for each [a, b] in prerequisites:',
    '        graph[b].pushBack(a)',
    '        increase indegree[a] by 1',
    '    queue = courses with indegree 0',
    '    order = []',
    '    while queue is not empty:',
    '        course = queue.popFront()',
    '        order.pushBack(course)',
    '        for next in graph[course]:',
    '            decrease indegree[next] by 1',
    '            if indegree[next] is 0:',
    '                queue.pushBack(next)',
    '    if length(order) < n:',
    '        return []',
    '    return order',
  ],
  legend: [
    ['new', T('waits for other courses', 'ждёт другие курсы')],
    ['fr', T('in the queue', 'в очереди')],
    ['cur', T('current course; b of the pair', 'текущий курс; b из пары')],
    ['alt', T('where the arrow leads', 'куда ведёт стрелка')],
    ['done', T('in the order', 'в порядке')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = drawGraph({ pos: POS, arrows: view.arrows, states: view.states, counts: view.deg, kinds: view.kinds });
    s += row(ru ? 'очередь' : 'queue', view.queue ?? [], ROWS_Y, { sub: ru ? 'начало слева' : 'front on the left', x0: 112 });
    s += row(ru ? 'порядок' : 'order', view.order ?? [], ROWS_Y + 38, { x0: 112, state: 'done' });
    if (view.result !== null) s += text(352, ROWS_Y + 15, `return [${view.result.join(', ')}]`, 'th', 'end');
    return svg(ROWS_Y + 72, s, ru ? '6 курсов и стрелки между ними' : '6 courses and the arrows between them');
  },
  check(fs) {
    // Brute force: an order is right when it holds every course once and puts b before a for every pair.
    const got: number[] | null | undefined = fs.at(-1)?.view.result;
    if (!got) return { ok: false, msg: 'no answer' };
    const at = (c: number): number => got.indexOf(c);
    const each = got.length === N && new Set(got).size === N && got.every((c) => c >= 0 && c < N);
    const kept = PAIRS.every(([pa, pb]) => at(pb) < at(pa));
    return each && kept ? { ok: true } : { ok: false, msg: `order [${got.join(', ')}] breaks a pair or misses a course` };
  },
};

export default walkthrough;
