// 739. Daily Temperatures, on our own example: the stack keeps the days still waiting for a warmer one. An equal
// temperature is not warmer, so day 1 stays under day 2; then 66 answers four waiting days at once.
import { T, array, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const TEMPS = [64, 61, 61, 59, 66, 62, 63];
const X0 = 84;
const CW = 34;
const GAP = 5;
const daysEn = (n: number): string => (n === 1 ? 'day' : 'days');
const daysRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'день';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'дня';
  return 'дней';
};

type Ptr = [number | null, string];
type View = { temps: CellState[]; wait: number[] | null; solved: boolean[]; stack: [number, CellState][]; ptrs: Ptr[] };
type Mark = '' | 'top' | 'pop' | 'solve' | 'push';

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let wait: number[] | null = null;
  let stack: number[] | null = null;
  let day: number | null = null;
  let prev: number | null = null;
  const solved = new Set<number>();
  const vars = (): [string, string][] => [
    ['wait', show(wait)],
    ['stack', show(stack)],
    ['day', show(day)],
    ['prev', show(prev)],
  ];
  const push = (line: number, en: string, ru: string, mark: Mark = ''): void => {
    const end = line === 8;
    const all = stack ?? [];
    const top = all.at(-1) ?? null;
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        temps: TEMPS.map((_, i): CellState => {
          if (end) return solved.has(i) ? 'done' : 'fr';
          if (i === day) return 'cur';
          if ((mark === 'top' && i === top) || (mark === 'pop' && i === prev)) return 'alt';
          if (solved.has(i)) return 'done';
          return all.includes(i) ? 'fr' : 'new';
        }),
        wait: wait ? [...wait] : null,
        solved: TEMPS.map((_, i) => solved.has(i)),
        stack: all.map((d): [number, CellState] => [d, d !== top ? 'fr' : mark === 'top' ? 'alt' : mark === 'push' ? 'cur' : 'fr']),
        ptrs: end ? [] : [[day, 'day'], ...(mark === 'pop' || mark === 'solve' ? ([[prev, 'prev']] as Ptr[]) : [])],
      },
    });
  };

  wait = TEMPS.map(() => 0);
  push(1, 'Every wait starts at 0: the answer for a day that never gets warmer', 'Все ожидания пока 0: это ответ для дня, после которого теплее не будет');
  stack = [];
  push(2, 'An empty stack: no day is waiting yet', 'Стек пуст: ещё никто не ждёт');
  for (const [d, today] of TEMPS.entries()) {
    day = d;
    push(3, `Day ${d}: ${today}°`, `День ${d}: ${today}°`);
    let answered = 0;
    for (;;) {
      const top = stack.at(-1);
      if (top === undefined) {
        if (answered > 1)
          push(
            4,
            `The stack is empty: day ${d} answered all ${answered} waiting days at once`,
            `Стек пуст: день ${d} ответил сразу всем ${answered} ждавшим дням`,
          );
        else push(4, 'The stack is empty: nobody to answer', 'Стек пуст: отвечать некому');
        break;
      }
      const onTop = TEMPS[top] ?? 0;
      if (today === onTop) {
        push(
          4,
          `${today} = ${onTop}: the same is not warmer, day ${top} keeps waiting`,
          `${today} = ${onTop}: столько же — не теплее, день ${top} ждёт дальше`,
          'top',
        );
        break;
      }
      if (today < onTop) {
        push(4, `${today} < ${onTop}: colder than day ${top}, stop`, `${today} < ${onTop}: холоднее, чем день ${top}, стоп`, 'top');
        break;
      }
      push(4, `${today} > ${onTop}: warmer than day ${top}`, `${today} > ${onTop}: теплее, чем день ${top}`, 'top');
      stack.pop();
      prev = top;
      push(5, `Pop day ${prev}: its warmer day has come`, `Снимаем день ${prev}: тёплый день для него настал`, 'pop');
      const w = d - prev;
      wait[prev] = w;
      solved.add(prev);
      answered++;
      push(6, `wait[${prev}] = ${d} − ${prev} = ${w} ${daysEn(w)}`, `wait[${prev}] = ${d} − ${prev} = ${w} ${daysRu(w)}`, 'solve');
    }
    stack.push(d);
    push(7, `Push day ${d}: it waits for a day warmer than ${today}°`, `Кладём день ${d}: он ждёт дня теплее ${today}°`, 'push');
  }
  const left = stack.join(' and ');
  push(
    8,
    `Days ${left} are still on the stack: nothing warmer came, their 0 stays. Return ${show(wait)}`,
    `Дни ${stack.join(' и ')} остались в стеке: теплее не стало, у них 0. Возвращаем ${show(wait)}`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'daily-temperatures',
  pattern: 'monotonic-stack',
  titleRu: 'Ежедневные температуры',
  hook: T('A stack holds days still waiting; a warmer day pops them and writes their waits: O(n).', 'В стеке ждут дни без ответа; более тёплый день снимает их и записывает ожидание, O(n).'),
  retold: T(
    `You get the temperature of each day in a row. For every day, say how many days you have to wait for a strictly warmer one; if no warmer day ever comes, the answer is 0. Our example: [${TEMPS.join(', ')}] gives [4, 3, 2, 1, 0, 1, 0].`,
    `Дана температура за каждый день подряд. Для каждого дня нужно сказать, сколько дней ждать, пока станет строго теплее; если теплее так и не станет, ответ 0. Наш пример: [${TEMPS.join(', ')}] даёт [4, 3, 2, 1, 0, 1, 0].`,
  ),
  example: T(
    `[${TEMPS.join(', ')}]: for each day, how many days until a warmer one. Under the temperatures are the waits; the stack keeps the days still waiting, their temperatures falling or equal towards the top.`,
    `[${TEMPS.join(', ')}]: для каждого дня — сколько ждать потепления. Под температурами — ожидания; в стеке дни, которые ещё ждут, температуры к верху не растут.`,
  ),
  why: {
    en: [
      'A day waits on the stack until the first warmer day comes. That day pops it at once, so the distance between the two is exactly its wait.',
      'Every day on the stack is not warmer than the one under it: a warmer day would have popped it. So when today is not warmer than the top, it is not warmer than anything below it either, and the loop can stop.',
      'An equal temperature does not pop: the problem asks for a strictly warmer day. Days still on the stack at the end never got one and keep their 0.',
    ],
    ru: [
      'День ждёт в стеке, пока не придёт первый день теплее. Тот снимает его сразу, поэтому расстояние между ними и есть ожидание.',
      'Каждый день в стеке не теплее того, что под ним: более тёплый снял бы его. Поэтому если сегодня не теплее верха, то и всех ниже не теплее, и цикл можно остановить.',
      'Равная температура не снимает: нужен строго более тёплый день. Дни, оставшиеся в стеке в конце, его не дождались, и у них остаётся 0.',
    ],
  },
  complexity: T(
    'Time O(n): each day is pushed once and popped at most once, so the inner loop runs at most n times in all. Memory O(n) for the stack and the answer.',
    'Время O(n): каждый день кладётся в стек один раз и снимается не больше одного раза, поэтому внутренний цикл за всё время делает не больше n шагов. Память O(n) на стек и ответ.',
  ),
  code: [
    'function dailyTemperatures(temps):',
    '    wait = list of len(temps) zeros',
    '    stack = empty stack  // days still waiting',
    '    for day from 0 to len(temps) - 1:',
    '        while stack not empty and day is warmer than top:',
    '            prev = pop from stack',
    '            wait[prev] = day - prev',
    '        push day onto stack',
    '    return wait',
  ],
  legend: [
    ['new', T('not reached', 'ещё не дошли')],
    ['cur', T('today', 'сегодня')],
    ['fr', T('waiting on the stack', 'ждёт в стеке')],
    ['alt', T('top being checked', 'проверяемый верх')],
    ['done', T('warmer day found', 'тёплый день найден')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: TEMPS, states: view.temps, y: 24, w: CW, gap: GAP, h: 36, x0: X0, ptrs: view.ptrs });
    let s = a.svg + text(8, 42, 'temps', 'th', 'start');
    s += text(8, 117, 'wait', 'th', 'start');
    TEMPS.forEach((_, i) => (s += cell(a.X(i), 102, CW, 30, view.solved[i] ? 'done' : 'new', view.wait ? view.wait[i] : undefined)));
    s += text(8, 173, 'stack', 'th', 'start');
    if (!view.stack.length) s += text(X0, 173, '—', 'ts', 'start');
    view.stack.forEach(([d, st], k) => {
      const x = X0 + k * (CW + GAP);
      s += text(x + CW / 2, 150, d, 'ts');
      s += cell(x, 158, CW, 30, st, TEMPS[d]);
    });
    if (view.stack.length) s += text(X0 + view.stack.length * (CW + GAP) + 2, 173, ru ? '← верх' : '← top', 'ts', 'start');
    return svg(196, s, `[${TEMPS.join(', ')}]`);
  },
  check(fs) {
    const want = TEMPS.map((t, i) => {
      const j = TEMPS.findIndex((u, k) => k > i && u > t);
      return j < 0 ? 0 : j - i;
    });
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'wait')?.[1];
    return last?.line === 8 && got === show(want) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${show(want)}` };
  },
};

export default walkthrough;
