// 502. IPO, on our own example: projects sorted by the capital they need, and a max-heap of the profits we can already
// afford. Each round unlocks what the capital now covers and takes the best profit. Capital only grows, so a project
// that waits in the heap stays affordable: the 5 that was locked at the start is taken in the last round.
import { T, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { R, heapPop, heapPush, tree, treeBottom, treePos } from './heap-tree.ts';
import type { Slot } from './heap-tree.ts';

const K = 3;
const W0 = 1;
const PROFITS = [4, 2, 5, 1, 3, 1];
const CAPITAL = [3, 0, 6, 1, 2, 4];
// The projects sorted by the capital they need: line 1 of the pseudocode.
const SORTED = PROFITS.map((p, n) => ({ capital: CAPITAL[n] ?? 0, profit: p })).sort((a, b) => a.capital - b.capital);
const X0 = 96;
const ROOT_Y = 160;

const profit = (i: number): number => SORTED[i]?.profit ?? 0;
const capital = (i: number): number => SORTED[i]?.capital ?? 0;
const before = (a: number, b: number): boolean => profit(a) > profit(b);
const list = (xs: number[], and: string): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${and} ${xs.at(-1)}`);

type View = { cap: CellState[]; prof: CellState[]; at: number | null; heap: Slot[]; w: number };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let w = W0;
  let heap: number[] | null = null;
  let i: number | null = null;
  const taken = new Set<number>();
  const vars = (): [string, string][] => [
    ['w', show(w)],
    ['i', show(i)],
    ['heap', show(heap && heap.map(profit))],
  ];
  const view = ({ fresh = null, root = null }: { fresh?: number | null; root?: 'alt' | null } = {}): View => {
    const h = heap ?? [];
    const st = (n: number): CellState => (n === fresh ? 'cur' : taken.has(n) ? 'done' : h.includes(n) ? 'fr' : 'new');
    return {
      cap: SORTED.map((_, n) => st(n)),
      prof: SORTED.map((_, n) => st(n)),
      at: i,
      heap: h.map((n, p): Slot => ({ label: profit(n), state: n === fresh ? 'cur' : p === 0 && root ? root : 'fr' })),
      w,
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  push(
    1,
    view(),
    `Sort the projects by the capital they need: ${SORTED.map((p) => p.capital).join(', ')}`,
    `Сортируем проекты по нужному капиталу: ${SORTED.map((p) => p.capital).join(', ')}`,
  );
  heap = [];
  push(2, view(), 'The heap will hold the profits of the projects we can already start', 'В куче будут прибыли проектов, которые уже можно начать');
  i = 0;
  push(3, view(), 'i points at the first project that is still locked', 'i указывает на первый проект, который ещё закрыт');
  for (let round = 0; round < K; round++) {
    push(
      4,
      view(),
      `Project ${round + 1} of ${K}: the capital is w = ${w}`,
      `Проект ${round + 1} из ${K}: капитал w = ${w}`,
    );
    for (;;) {
      if (i >= SORTED.length) {
        push(5, view(), `i = ${i}: every project is unlocked`, `i = ${i}: все проекты открыты`);
        break;
      }
      const need = capital(i);
      if (need > w) {
        push(
          5,
          view(),
          `projects[${i}] needs ${need} > ${w}: locked for now`,
          `projects[${i}] требует ${need} > ${w}: пока закрыт`,
        );
        break;
      }
      push(5, view(), `projects[${i}] needs ${need} ≤ ${w}: we can afford it`, `projects[${i}] требует ${need} ≤ ${w}: он нам по силам`);
      heapPush(heap, i, before);
      push(6, view({ fresh: i }), `Push its profit, ${profit(i)}, into the heap`, `Кладём его прибыль, ${profit(i)}, в кучу`);
      i++;
      push(7, view(), `i = ${i}`, `i = ${i}`);
    }
    push(
      8,
      view({ root: 'alt' }),
      `The heap is not empty: the best profit we can afford is ${profit(heap[0] ?? 0)}`,
      `Куча не пуста: лучшая доступная прибыль — ${profit(heap[0] ?? 0)}`,
    );
    const best = heapPop(heap, before) ?? 0;
    taken.add(best);
    const was = w;
    w += profit(best);
    const waiting = heap.map(profit).sort((a, b) => b - a);
    const p = profit(best);
    const locked = capital(best) > W0;
    push(
      10,
      view({ fresh: best }),
      `Take the best, ${p}${locked ? ` (its project needs ${capital(best)}, so it was locked while w was ${W0})` : ''}: w = ${was} + ${p} = ${w}` +
        (waiting.length ? `. ${list(waiting, 'and')} ${waiting.length === 1 ? 'waits' : 'wait'} in the heap` : ''),
      `Берём лучшую прибыль, ${p}${locked ? ` (её проекту нужно ${capital(best)}, поэтому при w = ${W0} он был закрыт)` : ''}: w = ${was} + ${p} = ${w}` +
        (waiting.length ? `. ${list(waiting, 'и')} ${waiting.length === 1 ? 'ждёт' : 'ждут'} в куче` : ''),
    );
  }
  push(4, view(), `All ${K} projects are done`, `Все ${K} проекта сделаны`);
  push(11, view(), `Return w = ${w}`, `Возвращаем w = ${w}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'ipo',
  pattern: 'heap',
  titleRu: 'Максимизация капитала перед IPO',
  hook: T('Unlock projects by capital into a max-heap of profits, take the top: O(n log n + k log n).', 'Открываем проекты по капиталу в max-кучу прибылей и берём верх — O(n log n + k log n).'),
  label: T('Best of the affordable', 'Лучший из доступных'),
  retold: T(
    `You start with capital w and may finish at most k projects, one after another. Project n needs capital[n] to start, and once finished it adds profits[n] to the capital; nothing is spent. Return the largest capital you can end with. Our example: k = ${K}, w = ${W0}, profits [${PROFITS.join(', ')}], capital [${CAPITAL.join(', ')}] — the answer is 12: the projects with profits 2, 4 and 5, in that order.`,
    `Вначале капитал w, и можно выполнить не больше k проектов, один за другим. Проекту n для старта нужен капитал capital[n], а после него капитал растёт на profits[n]; ничего не тратится. Нужно вернуть наибольший капитал, с которым можно закончить. Наш пример: k = ${K}, w = ${W0}, profits [${PROFITS.join(', ')}], capital [${CAPITAL.join(', ')}] — ответ 12: проекты с прибылью 2, 4 и 5, в таком порядке.`,
  ),
  example: T(
    `k = ${K}, w = ${W0}, profits [${PROFITS.join(', ')}], capital [${CAPITAL.join(', ')}]. On top the projects sorted by the capital they need; below, the max-heap of the profits we can afford.`,
    `k = ${K}, w = ${W0}, profits [${PROFITS.join(', ')}], capital [${CAPITAL.join(', ')}]. Сверху — проекты, отсортированные по нужному капиталу; ниже — макс-куча доступных прибылей.`,
  ),
  why: {
    en: [
      'Capital only grows, so a project we can afford now stays affordable. Taking the largest profit first never closes a door: it only opens more projects for the next round.',
      'The projects are sorted by the capital they need, so i only moves forward: each round unlocks the next few, and every project enters the heap once.',
      'The heap keeps every unlocked project that is not taken yet, so its top is the best choice of the round, like the 5 taken last here.',
    ],
    ru: [
      'Капитал только растёт, поэтому проект, доступный сейчас, останется доступным. Взять сначала самую большую прибыль ничего не закрывает — это только открывает больше проектов на следующий шаг.',
      'Проекты отсортированы по нужному капиталу, поэтому i идёт только вперёд: каждый шаг открывает следующие несколько, и каждый проект попадает в кучу один раз.',
      'В куче лежат все открытые и ещё не взятые проекты, поэтому её верх — лучший выбор шага, как 5, взятая последней здесь.',
    ],
  },
  complexity: T(
    'Time O(n log n + k log n): sorting n projects, then each enters and leaves the heap at most once. Memory O(n) for the sorted projects and the heap.',
    'Время O(n log n + k log n): сортировка n проектов, затем каждый не больше одного раза входит в кучу и выходит из неё. Память O(n) на отсортированные проекты и кучу.',
  ),
  code: [
    'function findMaximizedCapital(k, w, profits, capital):',
    '    projects = pairs (capital, profit), sorted by capital',
    '    heap = empty max-heap  // profits we can afford',
    '    i = 0',
    '    repeat k times:',
    '        while i < len(projects) and projects[i].capital <= w:',
    '            push projects[i].profit into heap',
    '            i = i + 1',
    '        if heap is empty:',
    '            return w',
    '        w = w + pop max from heap',
    '    return w',
  ],
  legend: [
    ['new', T('locked: needs more than w', 'закрыт: нужно больше w')],
    ['cur', T('just pushed or taken', 'только что положили или взяли')],
    ['fr', T('in the heap, can be started', 'в куче, можно начать')],
    ['alt', T('root: the best profit we can afford', 'корень: лучшая доступная прибыль')],
    ['done', T('done, its profit added to w', 'сделан, прибыль добавлена к w')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = text(8, 25, 'capital', 'th', 'start') + text(8, 61, 'profit', 'th', 'start');
    s += array({ values: SORTED.map((p) => p.capital), states: view.cap, y: 10, w: 36, h: 30, index: false, x0: X0 }).svg;
    s += array({
      values: SORTED.map((p) => p.profit),
      states: view.prof,
      y: 46,
      w: 36,
      h: 30,
      index: false,
      x0: X0,
      ptrs: view.at === null ? [] : [[view.at, 'i']],
    }).svg;
    s += text(8, 128, `w = ${view.w}`, 'th', 'start');
    s += text(8, ROOT_Y, ru ? 'макс-куча' : 'max-heap', 'th', 'start');
    s += text(8, ROOT_Y + 16, ru ? 'прибылей' : 'of profits', 'ts', 'start');
    s += tree(view.heap, ROOT_Y);
    if (view.heap.length) s += text(treePos(0, ROOT_Y)[0] + R + 8, ROOT_Y, ru ? '← лучшая прибыль' : '← best profit', 'ts', 'start');
    return svg(treeBottom(4, ROOT_Y) + 8, s, `k = ${K}, w = ${W0}, profits [${PROFITS.join(', ')}], capital [${CAPITAL.join(', ')}]`);
  },
  check(fs) {
    // Every order of at most k distinct projects that can each be afforded when started.
    const best = (w: number, used: number, left: number): number => {
      let top = w;
      if (!left) return top;
      PROFITS.forEach((p, n) => {
        if (!(used & (1 << n)) && (CAPITAL[n] ?? 0) <= w) top = Math.max(top, best(w + p, used | (1 << n), left - 1));
      });
      return top;
    };
    const want = best(W0, 0, K);
    const got = fs.at(-1)?.view.w;
    return got === want ? { ok: true } : { ok: false, msg: `capital ${got}, brute force ${want}` };
  },
};

export default walkthrough;
