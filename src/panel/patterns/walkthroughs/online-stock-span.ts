// 901. Online Stock Span, on our own calls: the stack keeps pairs (price, span), and every earlier day sits in exactly
// one pair. A new price pops each pair that is not higher and adds its span, so the second 4 takes in the equal 4,
// and 9 takes in (4, 3) — three days at once — without looking at them one by one.
import { T, array, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const PRICES = [7, 3, 4, 4, 2, 9];
const X0 = 84;
const CW = 34;
const GAP = 5;
const X = (i: number): number => X0 + i * (CW + GAP);
const daysEn = (n: number): string => (n === 1 ? 'day' : 'days');
const daysRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'день';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'дня';
  return 'дней';
};
const daysOf = (from: number, to: number): string => (from === to ? `${from}` : `${from}–${to}`);

// A pair on the stack, with the day it was pushed on: it stands for the days day − span + 1 .. day.
type Pair = { price: number; span: number; day: number };
type View = {
  days: [number | null, CellState][];
  today: number | null;
  stack: [number, number, CellState][];
};
type Mark = '' | 'top' | 'push';

const showPairs = (s: Pair[] | null): string => (s ? `[${s.map((p) => `(${p.price}, ${p.span})`).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let stack: Pair[] | null = null;
  let price: number | null = null;
  let span: number | null = null;
  let today: number | null = null;
  const vars = (): [string, string][] => [
    ['stack', showPairs(stack)],
    ['price', show(price)],
    ['span', show(span)],
  ];
  const push = (line: number, en: string, ru: string, mark: Mark = ''): void => {
    const all = stack ?? [];
    const top = all.at(-1);
    const covers = (p: Pair | undefined, k: number): boolean => p !== undefined && k > p.day - p.span && k <= p.day;
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        days: PRICES.map((v, k): [number | null, CellState] => {
          if (today === null || k > today) return [null, 'new'];
          if (k === today) return [v, mark === 'push' ? 'done' : 'cur'];
          if (mark === 'top' && covers(top, k)) return [v, 'alt'];
          // Days already taken into today's span; once today's pair is pushed, it holds them.
          if (span !== null && k > today - span) return [v, 'done'];
          return [v, 'fr'];
        }),
        today,
        stack: all.map((p): [number, number, CellState] => [p.price, p.span, p !== top ? 'fr' : mark === 'top' ? 'alt' : mark === 'push' ? 'cur' : 'fr']),
      },
    });
  };

  push(1, 'StockSpanner() is created: init runs once', 'Создаём StockSpanner(): init выполняется один раз');
  stack = [];
  push(2, 'An empty stack: no days yet', 'Стек пуст: дней ещё нет');
  for (const [d, p] of PRICES.entries()) {
    today = d;
    price = p;
    span = null;
    push(3, `next(${p}): day ${d}, price ${p}`, `next(${p}): день ${d}, цена ${p}`);
    span = 1;
    push(4, 'span = 1: today counts itself', 'span = 1: сегодняшний день считается сам');
    for (;;) {
      const top = stack.at(-1);
      if (top === undefined) {
        push(
          5,
          d === 0 ? 'The stack is empty: there are no earlier days' : 'The stack is empty: every earlier day is in the span',
          d === 0 ? 'Стек пуст: прошлых дней нет' : 'Стек пуст: все прошлые дни вошли в размах',
        );
        break;
      }
      const days = daysOf(top.day - top.span + 1, top.day);
      if (top.price > p) {
        push(
          5,
          `${top.price} > ${p}: day ${top.day} was higher, the span stops here`,
          `${top.price} > ${p}: день ${top.day} был выше, размах кончается здесь`,
          'top',
        );
        break;
      }
      const sign = top.price < p ? '<' : '=';
      push(
        5,
        `${top.price} ${sign} ${p}: not higher. The pair (${top.price}, ${top.span}) stands for day${top.span > 1 ? 's' : ''} ${days}`,
        `${top.price} ${sign} ${p}: не выше. Пара (${top.price}, ${top.span}) — это ${top.span > 1 ? 'дни' : 'день'} ${days}`,
        'top',
      );
      stack.pop();
      const before = span;
      span += top.span;
      push(
        6,
        top.span > 1
          ? `span = ${before} + ${top.span} = ${span}: ${top.span} ${daysEn(top.span)} at once, merged into (${top.price}, ${top.span}) before`
          : `span = ${before} + ${top.span} = ${span}`,
        top.span > 1
          ? `span = ${before} + ${top.span} = ${span}: сразу ${top.span} ${daysRu(top.span)} — раньше их уже собрали в (${top.price}, ${top.span})`
          : `span = ${before} + ${top.span} = ${span}`,
      );
    }
    stack.push({ price: p, span, day: d });
    push(7, `Push (${p}, ${span}): it stands for day${span > 1 ? 's' : ''} ${daysOf(d - span + 1, d)}`, `Кладём (${p}, ${span}): это ${span > 1 ? 'дни' : 'день'} ${daysOf(d - span + 1, d)}`, 'push');
    push(
      8,
      `Return ${span}: ${span} ${daysEn(span)} in a row at most ${p}`,
      `Возвращаем ${span}: ${span} ${daysRu(span)} подряд цена не выше ${p}`,
      'push',
    );
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'online-stock-span',
  pattern: 'monotonic-stack',
  titleRu: 'Онлайн-размах цены акции',
  hook: T('A stack of (price, span) pairs absorbs every lower day into today: O(1) amortized per call.', 'Стек пар (цена, размах) поглощает все дни не выше сегодняшнего — O(1) в среднем на вызов.'),
  label: T('Price and span', 'Цена и размах'),
  retold: T(
    `Build a class that gets a stock's price one day at a time. Each call next(price) returns today's span: how many days in a row, counting back from today and including it, the price was not higher than today's. Our example: ${PRICES.map((p) => `next(${p})`).join(', ')} return 1, 1, 2, 3, 1, 6.`,
    `Нужно написать класс, который получает цену акции по одному дню. Каждый вызов next(price) возвращает размах сегодняшнего дня: сколько дней подряд, считая назад от сегодня и включая его, цена была не выше сегодняшней. Наш пример: ${PRICES.map((p) => `next(${p})`).join(', ')} возвращают 1, 1, 2, 3, 1, 6.`,
  ),
  example: T(
    `${PRICES.map((p) => `next(${p})`).join(', ')}. On top are the prices by day; the stack keeps pairs (price, span), and each earlier day belongs to exactly one of them.`,
    `${PRICES.map((p) => `next(${p})`).join(', ')}. Сверху цены по дням; в стеке пары (цена, размах), и каждый прошлый день входит ровно в одну из них.`,
  ),
  why: {
    en: [
      'A popped pair is not higher than today, and neither are the days it stands for: they were all at most its price. So today’s span takes in all of them at once.',
      'Pairs on the stack rise towards the bottom: a pair that was not higher would have been popped. The first higher pair ends the span, and nothing under it can be reached.',
      'A popped day is never needed again: today is at least as high and comes later, so any later day either stops at today or goes past both.',
    ],
    ru: [
      'Снятая пара не выше сегодняшнего дня, и все её дни тоже: они не выше её цены. Поэтому размах сегодня забирает их все сразу.',
      'Цены в стеке растут к низу: пару не выше сняли бы. Первая более высокая пара кончает размах, а под неё не заглянуть.',
      'Снятый день больше не нужен: сегодняшний не ниже и ближе, поэтому любой следующий день остановится на сегодняшнем или пройдёт оба.',
    ],
  },
  complexity: T(
    'Each next is O(1) on average: every price is pushed once and popped at most once, so n calls do at most 2n stack steps in all. Memory O(n) for the stack.',
    'Каждый next в среднем O(1): каждая цена кладётся один раз и снимается не больше одного раза, поэтому n вызовов делают всего не больше 2n шагов со стеком. Память O(n) на стек.',
  ),
  code: [
    'class StockSpanner:',
    '    function init():',
    '        stack = empty stack  // pairs (price, span)',
    '    function next(price):',
    '        span = 1',
    '        while stack not empty and top.price <= price:',
    '            span = span + (pop from stack).span',
    '        push (price, span) onto stack',
    '        return span',
  ],
  legend: [
    ['new', T('no price yet', 'цены ещё нет')],
    ['cur', T('today', 'сегодня')],
    ['fr', T('kept in a pair on the stack', 'хранится в паре в стеке')],
    ['alt', T('the top pair being checked', 'проверяемая верхняя пара')],
    ['done', T('in today’s span', 'в размахе сегодня')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({
      values: view.days.map(([v]) => v ?? ''),
      states: view.days.map(([, st]) => st),
      y: 24,
      w: CW,
      gap: GAP,
      h: 34,
      x0: X0,
      ptrs: [[view.today, ru ? 'сегодня' : 'today']],
    });
    let s = a.svg + text(8, 41, ru ? 'цены' : 'prices', 'th', 'start');
    s += text(8, 100, 'stack', 'th', 'start');
    s += text(8, 125, 'price', 'ts', 'start') + text(8, 157, 'span', 'ts', 'start');
    if (!view.stack.length) s += text(X0, 125, '—', 'ts', 'start');
    view.stack.forEach(([p, sp, st], k) => (s += cell(X(k), 110, CW, 30, st, p) + cell(X(k), 144, CW, 26, st, sp)));
    if (view.stack.length) s += text(X(view.stack.length) + 2, 140, ru ? '← верх' : '← top', 'ts', 'start');
    return svg(178, s, PRICES.map((p) => `next(${p})`).join(', '));
  },
  check(fs) {
    const got = fs.filter((fr) => fr.line === 8).map((fr) => Number(fr.vars.find(([k]) => k === 'span')?.[1]));
    const want = PRICES.map((p, d) => {
      let n = 0;
      while (d - n >= 0 && (PRICES[d - n] ?? Infinity) <= p) n++;
      return n;
    });
    return JSON.stringify(got) === JSON.stringify(want) ? { ok: true } : { ok: false, msg: `returned ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
