import { T, svg, text, cell, array, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';

type Ptr = [number | null, string];
type View = { temps: CellState[]; answer: number[]; solved: boolean[]; stack: [number, CellState][]; ptrs: Ptr[] };

const TEMPS = [73, 74, 75, 71, 69, 72, 76];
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

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let answer: number[] | null = null;
  let stack: number[] | null = null;
  let day: number | null = null;
  let prev: number | null = null;
  const solved = new Set<number>();
  const vars = (): [string, string][] => [['answer', show(answer)], ['stack', show(stack)], ['day', show(day)], ['prev', show(prev)]];
  const push = (line: number, en: string, ru: string, mark: '' | 'top' | 'pop' | 'solve' | 'push' = '') => {
    const fin = line === 8;
    const all = stack ?? [];
    const top = all.at(-1) ?? null;
    const prevPtr: Ptr[] = mark === 'pop' || mark === 'solve' ? [[prev, 'prev']] : [];
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        temps: TEMPS.map((_, i): CellState => {
          if (fin) return 'done';
          if (i === day) return 'cur';
          if ((mark === 'top' && i === top) || (mark === 'pop' && i === prev)) return 'alt';
          if (solved.has(i)) return 'done';
          return all.includes(i) ? 'fr' : 'new';
        }),
        answer: [...(answer ?? [])],
        solved: TEMPS.map((_, i) => fin || solved.has(i)),
        stack: all.map((d) => [d, d !== top ? 'fr' : mark === 'top' ? 'alt' : mark === 'push' ? 'cur' : 'fr']),
        ptrs: fin ? [] : [[day, 'day'], ...prevPtr],
      },
    });
  };

  answer = TEMPS.map(() => 0);
  push(1, 'Every answer starts at 0', 'Все ответы пока 0');
  stack = [];
  push(2, 'Start with an empty stack', 'Начинаем с пустого стека');
  for (const [d, today] of TEMPS.entries()) {
    day = d;
    push(3, `Day ${d}: ${today}°`, `День ${d}: ${today}°`);
    for (;;) {
      const top = stack.at(-1);
      if (top === undefined) {
        push(4, 'The stack is empty: nothing to pop', 'Стек пуст: снимать нечего');
        break;
      }
      const onTop = TEMPS[top] ?? Infinity;
      if (today <= onTop) {
        const sign = today < onTop ? '<' : '=';
        push(4, `${today} ${sign} ${onTop}: not warmer than day ${top}`, `${today} ${sign} ${onTop}: не теплее, чем день ${top}`, 'top');
        break;
      }
      push(4, `${today} > ${onTop}: warmer than day ${top}`, `${today} > ${onTop}: теплее, чем день ${top}`, 'top');
      stack.pop();
      prev = top;
      push(5, `Pop day ${prev}`, `Снимаем день ${prev}`, 'pop');
      const wait = d - prev;
      answer[prev] = wait;
      solved.add(prev);
      push(
        6,
        `Day ${prev} waits ${d} − ${prev} = ${wait} ${daysEn(wait)}`,
        `День ${prev} ждёт ${d} − ${prev} = ${wait} ${daysRu(wait)}`,
        'solve',
      );
    }
    stack.push(d);
    push(7, `Push day ${d} onto the stack`, `Кладём день ${d} в стек`, 'push');
  }
  push(8, `Answer: ${show(answer)}`, `Ответ: ${show(answer)}`);
  return f;
}

const pattern: Pattern<View> = {
  id: 'monotonic-stack',
  group: 'arrays',
  order: 8,
  name: T('Monotonic stack', 'Монотонный стек'),
  short: T('The next greater or smaller element', 'Следующий больший или меньший элемент'),
  example: T(
    `daily temperatures: [${TEMPS.join(', ')}]. For each day, how many days until a warmer one; 0 if none comes. Answer: [1, 1, 4, 2, 1, 1, 0].`,
    `температура по дням: [${TEMPS.join(', ')}]. Для каждого дня узнать, сколько дней ждать, пока станет теплее; если не станет — 0. Ответ: [1, 1, 4, 2, 1, 1, 0].`,
  ),
  recognise: T(
    'for each element, the next or previous one that is greater or smaller: the next warmer day, the nearest taller bar.',
    'для каждого элемента ближайший следующий или предыдущий, который больше или меньше: следующий более тёплый день, ближайший столбик выше.',
  ),
  idea: T(
    'Keep the items still waiting for an answer on a pile, from bigger to smaller. A new item takes off the top every item it beats and answers them at once, so no item is compared with everything after it.',
    'Держим в стопке элементы, которые ещё ждут ответа, по порядку от большего к меньшему. Новый элемент снимает сверху всех, кого он больше, и сразу даёт им ответ, поэтому никого не сравнивают со всеми следующими.',
  ),
  how: {
    en: [
      'Name what each element waits for: the next greater one or the next smaller one.',
      'Keep a stack of the indices still waiting. Indices, not values, so you can measure distances.',
      'For each new element, pop while it beats the top (greater, or smaller). Each popped index has found its answer.',
      'Push the new index. Indices left on the stack at the end have no answer: give them the default.',
    ],
    ru: [
      'Определи, чего ждёт каждый элемент: следующего большего или следующего меньшего.',
      'Держи в стеке индексы тех, кто ещё ждёт. Индексы, а не значения, чтобы считать расстояния.',
      'Для каждого нового элемента снимай верх, пока новый его превосходит (больше или меньше — смотря что ищешь). Каждый снятый индекс нашёл ответ.',
      'Положи новый индекс. У индексов, оставшихся в стеке в конце, ответа нет: дай им значение по умолчанию.',
    ],
  },
  code: [
    'function dailyTemperatures(temps):',
    '    answer = list of len(temps) zeros',
    '    stack = empty stack',
    '    for day from 0 to len(temps) - 1:',
    '        while day is warmer than the top:',
    '            prev = pop from stack',
    '            answer[prev] = day - prev',
    '        push day onto stack',
    '    return answer',
  ],
  legend: [
    ['new', T('not reached', 'ещё не дошли')],
    ['cur', T('current day', 'текущий день')],
    ['fr', T('waiting on the stack', 'ждёт в стеке')],
    ['alt', T('top being checked', 'проверяемый верх')],
    ['done', T('answer found', 'ответ найден')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: TEMPS, states: view.temps, y: 24, w: CW, gap: GAP, h: 36, x0: X0, ptrs: view.ptrs });
    let s = a.svg + text(8, 42, ru ? 'градусы' : 'temps', 'th', 'start');
    s += text(8, 117, ru ? 'ответ' : 'answer', 'th', 'start');
    view.answer.forEach((v, i) => (s += cell(a.X(i), 102, CW, 30, view.solved[i] ? 'done' : 'new', v)));
    s += text(8, 173, ru ? 'стек' : 'stack', 'th', 'start');
    if (!view.stack.length) s += text(X0, 173, '—', 'ts', 'start');
    view.stack.forEach(([d, st], k) => {
      const x = X0 + k * (CW + GAP);
      s += text(x + CW / 2, 150, d, 'ts');
      s += cell(x, 158, CW, 30, st, TEMPS[d]);
    });
    if (view.stack.length) s += text(X0 + view.stack.length * (CW + GAP) + 2, 173, ru ? '← верх' : '← top', 'ts', 'start');
    return svg(196, s);
  },
  uses: [
    {
      name: T('Convex hull', 'Выпуклая оболочка'),
      text: T(
        "Graham's scan, which GEOS and PostGIS use for ST_ConvexHull, goes round the points and keeps the hull's border on a stack. A new point pops the points that turned out to be inside, the way a monotonic stack pops the items a new one beats.",
        'Алгоритм Грэхема, которым GEOS и PostGIS считают ST_ConvexHull, обходит точки по кругу и держит границу оболочки в стеке. Новая точка снимает с верха те, что оказались внутри, так же как в монотонном стеке новый элемент снимает тех, кого он побил.',
      ),
    },
    {
      name: T('Reading formulas', 'Разбор формул'),
      text: T(
        'The shunting-yard algorithm keeps operators on a stack in order of priority. A new operator first pops every operator that binds at least as tightly. That is how calculators and formula parsers turn 2 + 3 × 4 into the order of work.',
        'Алгоритм «сортировочная станция» держит операторы в стеке по возрастанию приоритета. Новый оператор сначала снимает с верха всех, кто связывает не слабее его. Так калькуляторы и парсеры формул превращают 2 + 3 × 4 в порядок вычислений.',
      ),
    },
  ],
  thumb() {
    return `<svg viewBox="0 0 48 32">${cell(2, 4, 9, 26, 'fr')}${cell(13, 11, 9, 19, 'fr')}${cell(24, 18, 9, 12, 'alt')}${cell(37, 2, 9, 28, 'cur')}</svg>`;
  },
  check(fs) {
    const want = TEMPS.map((t, i) => {
      const j = TEMPS.findIndex((u, k) => k > i && u > t);
      return j < 0 ? 0 : j - i;
    });
    const got = fs.at(-1)?.vars.find(([k]) => k === 'answer')?.[1];
    return got === show(want) ? { ok: true } : { ok: false, msg: `answer ${got}, brute force ${show(want)}` };
  },
};

export default pattern;
