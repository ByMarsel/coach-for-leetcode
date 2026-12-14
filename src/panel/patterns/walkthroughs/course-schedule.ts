// 207. Course Schedule, on our own example: the card's queue of free courses, but this time it runs dry early.
// Course 0 frees 4, 4 cannot free 5 alone, and 1, 2, 3 wait on each other in a loop, so only 2 of 6 courses get taken.
import { T, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { coursesEn, coursesRu, drawGraph, joinWith, key } from './course-graph.ts';
import type { Arrow } from './course-graph.ts';

const N = 6;
// [a, b]: course b comes before course a.
const PAIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [2, 1],
  [3, 2],
  [1, 3],
  [4, 0],
  [5, 4],
  [5, 3],
];
const ARROWS: Arrow[] = PAIRS.map(([a, b]) => [b, a]);
const GRAPH: number[][] = Array.from({ length: N }, (_, u) => ARROWS.filter(([b]) => b === u).map(([, a]) => a));
const POS: [number, number][] = [
  [36, 96],
  [126, 50],
  [236, 50],
  [181, 122],
  [96, 158],
  [306, 150],
];
const ROWS_Y = 186;

type View = {
  states: CellState[];
  deg: number[] | null;
  kinds: Record<string, EdgeKind>;
  queue: number[];
  taken: number[];
  result: boolean | null;
};

const pairText = ([a, b]: readonly [number, number]): string => `[${a}, ${b}]`;

// The courses on a loop: each waits, through its arrows, on itself.
const onLoop = (deg: readonly number[]): number[] => {
  const left = (u: number): boolean => (deg[u] ?? 0) > 0;
  const reaches = (from: number, to: number): boolean => {
    const seen = new Set<number>();
    const stack = [...(GRAPH[from] ?? [])];
    while (stack.length) {
      const u = stack.pop() as number;
      if (u === to) return true;
      if (seen.has(u) || !left(u)) continue;
      seen.add(u);
      stack.push(...(GRAPH[u] ?? []));
    }
    return false;
  };
  return Array.from({ length: N }, (_, u) => u).filter((u) => left(u) && reaches(u, u));
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const deg: number[] = new Array(N).fill(0);
  const used = new Set<string>();
  let counted = false;
  let queue: number[] | null = null;
  let taken: number[] | null = null;
  let course: number | null = null;
  let next: number | null = null;
  let arrow: string | null = null;
  let loop: number[] = [];
  let result: boolean | null = null;
  const vars = (): [string, string][] => [
    ['n', String(N)],
    ['indegree', show(counted ? deg : null)],
    ['queue', show(queue)],
    ['taken', show(taken ? taken.length : null)],
    ['course', show(course)],
    ['next', show(next)],
  ];
  const push = (line: number, en: string, ru: string): void => {
    const states: CellState[] = Array.from({ length: N }, () => 'new');
    for (const u of queue ?? []) states[u] = 'fr';
    for (const u of taken ?? []) states[u] = 'done';
    for (const u of loop) states[u] = 'alt';
    if (course !== null) states[course] = 'cur';
    if (next !== null && !(queue ?? []).includes(next)) states[next] = 'alt';
    const kinds: Record<string, EdgeKind> = {};
    for (const k of used) kinds[k] = 'out';
    for (const a of ARROWS) if (loop.includes(a[0]) && loop.includes(a[1])) kinds[key(a)] = 'alt';
    if (arrow) kinds[arrow] = 'cur';
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: { states, deg: counted ? [...deg] : null, kinds, queue: [...(queue ?? [])], taken: [...(taken ?? [])], result },
    });
  };

  for (const [a] of PAIRS) deg[a] = (deg[a] ?? 0) + 1;
  counted = true;
  push(
    1,
    `Each pair [a, b] puts b before a: ${PAIRS.map(pairText).join(', ')} give the arrows ${ARROWS.map(([b, a]) => `${b} → ${a}`).join(', ')}. Count the arrows into each course`,
    `Пара [a, b] ставит b раньше a: ${PAIRS.map(pairText).join(', ')} дают стрелки ${ARROWS.map(([b, a]) => `${b} → ${a}`).join(', ')}. Считаем стрелки, входящие в каждый курс`,
  );
  queue = Array.from({ length: N }, (_, u) => u).filter((u) => deg[u] === 0);
  push(
    2,
    `Only ${joinWith(queue, 'and')} ${queue.length === 1 ? 'has' : 'have'} in-degree 0: queue ${queue.length === 1 ? 'it' : 'them'}`,
    `Входящая степень 0 только у ${joinWith(queue, 'и')}: в очередь`,
  );
  taken = [];
  push(3, 'No course taken yet', 'Пока не пройден ни один курс');
  for (;;) {
    const head = queue.shift();
    if (head === undefined) {
      course = null;
      next = null;
      arrow = null;
      loop = onLoop(deg);
      const waiting = Array.from({ length: N }, (_, u) => u).filter((u) => (deg[u] ?? 0) > 0);
      const behind = waiting.filter((u) => !loop.includes(u));
      const chain = loop.map((u) => {
        const from = ARROWS.find(([b, a]) => a === u && loop.includes(b))?.[0];
        return [u, from] as const;
      });
      push(
        4,
        `The queue is empty, but ${joinWith(waiting, 'and')} still wait. ${chain.map(([u, from]) => `${u} waits for ${from}`).join(', ')}: a loop, none of them can go first. ${behind.length ? `${joinWith(behind, 'and')} ${behind.length === 1 ? 'waits' : 'wait'} behind it` : ''}`.trim(),
        `Очередь пуста, а ${joinWith(waiting, 'и')} всё ещё ждут. ${chain.map(([u, from]) => `${u} ждёт ${from}`).join(', ')}: цикл, никто из них не может быть первым. ${behind.length ? `${joinWith(behind, 'и')} ${behind.length === 1 ? 'ждёт' : 'ждут'} за ним` : ''}`.trim(),
      );
      break;
    }
    course = head;
    next = null;
    arrow = null;
    push(5, `Take ${course} from the front`, `Берём ${course} из начала очереди`);
    taken.push(course);
    push(6, `Course ${course} is taken: ${taken.length} of ${N}`, `Курс ${course} пройден: ${taken.length} из ${N}`);
    for (const v of GRAPH[course] ?? []) {
      next = v;
      arrow = key([course, v]);
      push(7, `Follow the arrow ${course} → ${v}`, `Идём по стрелке ${course} → ${v}`);
      const left = (deg[v] ?? 0) - 1;
      deg[v] = left;
      push(8, `${v}'s in-degree is now ${left}`, `Входящая степень ${v} теперь ${left}`);
      if (left !== 0) {
        const from = ARROWS.filter(([b, a]) => a === v && !used.has(key([b, a])) && b !== course).map(([b]) => b);
        push(
          9,
          `${v} still waits for ${coursesEn(left)}: ${joinWith(from, 'and')}`,
          `${v} ещё ждёт ${coursesRu(left)}: ${joinWith(from, 'и')}`,
        );
      } else {
        push(9, `${v} waits for nothing: ready`, `${v} больше ничего не ждёт: готов`);
        queue.push(v);
        push(10, `Put ${v} at the back of the queue`, `Кладём ${v} в конец очереди`);
      }
      used.add(arrow);
    }
  }
  result = taken.length === N;
  push(
    11,
    result ? `${taken.length} == ${N}: true, every course can be taken` : `${taken.length} == ${N} is false: the loop keeps ${N - taken.length} courses from ever being taken`,
    result ? `${taken.length} == ${N}: true, все курсы можно пройти` : `${taken.length} == ${N} — false: из-за цикла ${coursesRu(N - taken.length)} не пройти никогда`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'course-schedule',
  pattern: 'topological-sort',
  titleRu: 'Расписание курсов',
  hook: T('Take courses as their in-degree hits 0; if all n are taken, there is no loop: O(n + p).', 'Снимаем курсы с входящей степенью 0; если взяты все n, цикла нет, O(n + p).'),
  retold: T(
    `There are n courses, numbered from 0 to n − 1, and a list of pairs [a, b]: course b has to be taken before course a. Find out whether all the courses can be taken. Our example: 6 courses and the pairs ${PAIRS.map(pairText).join(', ')}. The answer is false: courses 1, 2 and 3 each wait for another one of them.`,
    `Есть n курсов с номерами от 0 до n − 1 и список пар [a, b]: курс b нужно пройти раньше курса a. Нужно понять, можно ли пройти все курсы. Наш пример: 6 курсов и пары ${PAIRS.map(pairText).join(', ')}. Ответ false: курсы 1, 2 и 3 ждут друг друга по кругу.`,
  ),
  example: T(
    `6 courses; an arrow b → a for each pair [a, b]. The number above a course is its in-degree: how many courses it still waits for.`,
    `6 курсов; для каждой пары [a, b] — стрелка b → a. Число над курсом — его входящая степень: сколько курсов он ещё ждёт.`,
  ),
  why: {
    en: [
      'A course enters the queue only when every course before it is taken, so the courses come out of the queue in an order that keeps every pair.',
      'On a loop each course waits for the one before it on the loop. None of them ever reaches in-degree 0, so none is taken, and neither is any course after the loop.',
      'So all n courses are taken exactly when there is no loop: counting the taken courses answers the question.',
    ],
    ru: [
      'Курс попадает в очередь, только когда пройдены все курсы перед ним, поэтому курсы выходят из очереди в порядке, который соблюдает каждую пару.',
      'В цикле каждый курс ждёт предыдущий по кругу. Ни у одного из них степень не дойдёт до 0, поэтому ни один не будет пройден — как и курсы, которые идут после цикла.',
      'Значит, все n курсов пройдены ровно тогда, когда цикла нет: достаточно посчитать пройденные курсы.',
    ],
  },
  complexity: T(
    'Time O(n + p) for n courses and p pairs: each course enters the queue at most once and each arrow is followed at most once. Memory O(n + p) for the arrows, the in-degrees and the queue.',
    'Время O(n + p) для n курсов и p пар: каждый курс попадает в очередь не больше одного раза, и по каждой стрелке проходим не больше одного раза. Память O(n + p) на стрелки, степени и очередь.',
  ),
  code: [
    'function canFinish(n, prerequisites):',
    '    graph, indegree = an arrow b → a for each [a, b]',
    '    queue = courses with indegree 0',
    '    taken = 0',
    '    while queue is not empty:',
    '        course = queue.popFront()',
    '        taken += 1',
    '        for next in graph[course]:',
    '            decrease indegree[next] by 1',
    '            if indegree[next] is 0:',
    '                queue.pushBack(next)',
    '    return taken == n',
  ],
  legend: [
    ['new', T('waits for other courses', 'ждёт другие курсы')],
    ['fr', T('in the queue', 'в очереди')],
    ['cur', T('current course', 'текущий курс')],
    ['alt', T('where the arrow leads; at the end, the loop', 'куда ведёт стрелка; в конце — цикл')],
    ['done', T('taken', 'пройден')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = drawGraph({ pos: POS, arrows: ARROWS, states: view.states, counts: view.deg, kinds: view.kinds });
    s += row(ru ? 'очередь' : 'queue', view.queue, ROWS_Y, { sub: ru ? 'начало слева' : 'front on the left', x0: 112 });
    s += row(ru ? 'пройдены' : 'taken', view.taken, ROWS_Y + 38, { x0: 112, state: 'done' });
    if (view.result !== null) s += text(352, ROWS_Y + 53, `return ${view.result}`, 'th', 'end');
    return svg(ROWS_Y + 72, s, ru ? '6 курсов и стрелки между ними' : '6 courses and the arrows between them');
  },
  check(fs) {
    // Brute force: the courses can all be taken unless some course reaches itself by following arrows.
    const reachesItself = (s: number): boolean => {
      const seen = new Set<number>();
      const stack = [...(GRAPH[s] ?? [])];
      while (stack.length) {
        const u = stack.pop() as number;
        if (u === s) return true;
        if (seen.has(u)) continue;
        seen.add(u);
        stack.push(...(GRAPH[u] ?? []));
      }
      return false;
    };
    const want = !Array.from({ length: N }, (_, u) => u).some(reachesItself);
    const got = fs.at(-1)?.view.result;
    return got === want ? { ok: true } : { ok: false, msg: `answer ${show(got)}, brute force ${want}` };
  },
};

export default walkthrough;
