import { T, svg, text, cell, show } from './core.ts';
import type { CellState, Frame, Text, Variant } from './core.ts';

type Trade = [number, 'buy' | 'sell'];
// table[k][c]: state k after column c, where column 0 is the start and column d + 1 is day d.
type View = { table: (number | null)[][]; day: number | null; cur: [number, number] | null; read: [number, number] | null; trades: Trade[] };
type Look = { cur?: number; read?: [number, number] | null; trades?: Trade[] };

const PRICES = [4, 6, 2, 7, 1, 5, 3] as const;
const D = PRICES.length;
const NAMES = ['buy1', 'sell1', 'buy2', 'sell2'] as const;
const MEANS: Text[] = [
  T('Holding the 1st share', 'Держим первую акцию'),
  T('Sold the 1st', 'Первая продана'),
  T('Holding the 2nd', 'Держим вторую'),
  T('Sold the 2nd', 'Вторая продана'),
];
const CW = 32;
const GAP = 5;
const X0 = 64;
const PRICE_Y = 22;
const ROW_H = 28;
const ROW0_Y = 62;
const ROW_STEP = 34;
const X = (c: number): number => X0 + c * (CW + GAP);
const Y = (k: number): number => ROW0_Y + k * ROW_STEP;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const table: (number | null)[][] = NAMES.map(() => Array.from({ length: D + 1 }, (): number | null => null));
  const vals: (number | null)[] = [null, null, null, null];
  let p: number | null = null;
  let day: number | null = null;
  const push = (line: number, cap: Text, look: Look = {}): void => {
    const [buy1, sell1, buy2, sell2] = vals;
    f.push({
      line,
      vars: [['p', show(p)], ['buy1', show(buy1)], ['sell1', show(sell1)], ['buy2', show(buy2)], ['sell2', show(sell2)]],
      cap,
      view: {
        table: table.map((r) => [...r]),
        day,
        cur: look.cur === undefined ? null : [look.cur, day === null ? 0 : day + 1],
        read: look.read ?? null,
        trades: look.trades ?? [],
      },
    });
  };
  const put = (k: number, v: number): void => {
    vals[k] = v;
    const r = table[k];
    if (r) r[day === null ? 0 : day + 1] = v;
  };

  const p0: number = PRICES[0];
  put(0, -p0);
  push(1, T(`Before day 0, holding the 1st share means paying ${p0}: buy1 = ${-p0}`, `До дня 0 держать первую акцию — значит заплатить ${p0}: buy1 = ${-p0}`), { cur: 0 });
  put(1, 0);
  push(2, T('Nothing sold yet, no profit: sell1 = 0', 'Ещё ничего не продали, прибыли нет: sell1 = 0'), { cur: 1 });
  put(2, -p0);
  push(3, T(`Buy, sell and buy again at ${p0} costs the same: buy2 = ${-p0}`, `Купить, продать и снова купить по ${p0} стоит столько же: buy2 = ${-p0}`), { cur: 2 });
  put(3, 0);
  push(4, T('No second sale yet either: sell2 = 0', 'Второй продажи тоже нет: sell2 = 0'), { cur: 3 });

  const keepEn = 'keep the earlier value';
  const keepRu = 'оставляем прежнее';
  for (let d = 0; d < D; d++) {
    day = d;
    const price = PRICES[d] ?? 0;
    p = price;
    push(5, T(`Day ${d}, price ${price}: each state gets the best money it can have after today`, `День ${d}, цена ${price}: у каждого состояния — лучшие деньги, какие можно иметь после этого дня`));
    const col = d + 1;
    // Each state either stays as it was yesterday or moves in from the state before it today.
    const step = (k: number, line: number, from: number, enAct: string, ruAct: string, formula: (prev: number) => string): void => {
      const prev = vals[k] ?? 0;
      const v = Math.max(prev, from);
      put(k, v);
      const moved = v > prev;
      const read: [number, number] | null = moved ? (k === 0 ? null : [k - 1, col]) : [k, col - 1];
      const head = `${formula(prev)} = ${v}`;
      const mean = MEANS[k] ?? T('', '');
      push(
        line,
        T(`${mean.en} after day ${d}: ${head}, ${moved ? enAct : keepEn}`, `${mean.ru} после дня ${d}: ${head}, ${moved ? ruAct : keepRu}`),
        { cur: k, read },
      );
    };
    step(0, 6, -price, `buy today at ${price}`, `покупаем сегодня по ${price}`, (prev) => `buy1 = max(${prev}, -${price})`);
    const b1 = vals[0] ?? 0;
    step(1, 7, b1 + price, `sell today at ${price}`, `продаём сегодня по ${price}`, (prev) => `sell1 = max(${prev}, ${b1} + ${price})`);
    const s1 = vals[1] ?? 0;
    step(2, 8, s1 - price, `buy again today with profit ${s1}`, `снова покупаем сегодня на прибыль ${s1}`, (prev) => `buy2 = max(${prev}, ${s1} - ${price})`);
    const b2 = vals[2] ?? 0;
    step(3, 9, b2 + price, `sell the 2nd today at ${price}`, `продаём вторую сегодня по ${price}`, (prev) => `sell2 = max(${prev}, ${b2} + ${price})`);
  }

  // The pseudocode returns only the profit; the trades are traced back for the picture.
  // A value never drops, so the first column that holds it is the day it was set.
  const trades: Trade[] = [];
  let t: number = D;
  for (let k = 3; k >= 0; k--) {
    const r = table[k] ?? [];
    const v = r[t];
    const c = r.findIndex((x, n) => n <= t && x === v);
    const sell = k % 2 === 1;
    if (sell && c === 0) break;
    trades.unshift([Math.max(c - 1, 0), sell ? 'sell' : 'buy']);
    t = c;
  }
  const listEn = trades.map(([d, kind]) => `${kind} at ${PRICES[d]}`).join(', ');
  const listRu = trades.map(([d, kind]) => `${kind === 'buy' ? 'покупка' : 'продажа'} по ${PRICES[d]}`).join(', ');
  const answer = vals[3] ?? 0;
  day = null;
  push(
    10,
    T(`Answer: sell2 = ${answer}. The trades behind it: ${listEn || 'none'}`, `Ответ: sell2 = ${answer}. Сделки за ним: ${listRu || 'никаких'}`),
    { trades },
  );
  return f;
}

const variant: Variant<View> = {
  id: 'states',
  label: T('States', 'Состояния'),
  example: T(
    `a share's prices by day are ${show(PRICES)}. You may make at most two trades (buy, then sell) and hold one share at a time. What is the most profit? Answer: 9: buy at 2, sell at 7, buy at 1, sell at 5.`,
    `цены акции по дням — ${show(PRICES)}. Можно сделать не больше двух сделок «купить, потом продать» и держать одну акцию за раз. Какая наибольшая прибыль? Ответ: 9 — купить по 2, продать по 7, купить по 1, продать по 5.`,
  ),
  idea: T(
    "The same, but at each moment you are in one of a few states, such as holding a share or not. Keep the best result for each state, and get today's states from yesterday's.",
    'То же, но в каждый момент ты в одном из нескольких положений, например держишь акцию или нет. Для каждого положения храним лучший результат, а сегодняшние получаем из вчерашних.',
  ),
  how: {
    en: [
      'List the states you can be in at the end of a day, and what moves you from one to the next.',
      'For each state keep one number: the best money you can have in it after today.',
      'Each day, every state takes the larger of staying as it was and coming from the previous state with today’s price.',
      'At most k trades: keep arrays buy[1..k] and sell[1..k] and update them the same way, O(n·k) time.',
      'Unlimited trades: only two states, hold and free. hold = max(hold, free - p), free = max(free, hold + p).',
    ],
    ru: [
      'Перечисли состояния, в которых можно оказаться в конце дня, и что переводит из одного в другое.',
      'Для каждого состояния храни одно число: лучшие деньги, какие можно иметь в нём после этого дня.',
      'Каждый день состояние берёт большее из двух: остаться прежним или прийти из предыдущего состояния по сегодняшней цене.',
      'Не больше k сделок: храни массивы buy[1..k] и sell[1..k] и обновляй их так же, это O(n·k) по времени.',
      'Сделок сколько угодно: всего два состояния, hold и free. hold = max(hold, free - p), free = max(free, hold + p).',
    ],
  },
  code: [
    'function maxProfit(prices):',
    '    buy1 = -prices[0]',
    '    sell1 = 0',
    '    buy2 = -prices[0]',
    '    sell2 = 0',
    '    for each p in prices:',
    '        buy1 = max(buy1, -p)',
    '        sell1 = max(sell1, buy1 + p)',
    '        buy2 = max(buy2, sell1 - p)',
    '        sell2 = max(sell2, buy2 + p)',
    '    return sell2',
  ],
  legend: [
    ['cur', T('today, this step', 'сегодня, этот шаг')],
    ['fr', T('best money in this state after that day', 'лучшие деньги в этом состоянии после того дня')],
    ['alt', T('comes from here', 'берём отсюда')],
    ['done', T('answer and its trades', 'ответ и его сделки')],
  ],
  frames,
  render(view, lang) {
    let s = text(8, PRICE_Y - 10, lang === 'ru' ? 'день' : 'day', 'ts', 'start');
    s += text(X(0) + CW / 2, PRICE_Y - 10, lang === 'ru' ? 'старт' : 'start', 'ts');
    s += text(8, PRICE_Y + ROW_H / 2, lang === 'ru' ? 'цена' : 'price', 'th', 'start');
    PRICES.forEach((price, d) => {
      const traded = view.trades.some(([td]) => td === d);
      const state: CellState = traded ? 'done' : d === view.day ? 'cur' : 'new';
      s += text(X(d + 1) + CW / 2, PRICE_Y - 10, d, 'ts') + cell(X(d + 1), PRICE_Y, CW, ROW_H, state, price);
    });
    NAMES.forEach((name, k) => {
      s += text(8, Y(k) + ROW_H / 2, name, 'th', 'start');
      for (let c = 0; c <= D; c++) {
        const v = view.table[k]?.[c] ?? null;
        const isCur = view.cur !== null && view.cur[0] === k && view.cur[1] === c;
        const isRead = view.read !== null && view.read[0] === k && view.read[1] === c;
        const state: CellState =
          view.trades.length > 0 && k === 3 && c === D ? 'done' : isCur ? 'cur' : isRead ? 'alt' : v === null ? 'new' : 'fr';
        s += cell(X(c), Y(k), CW, ROW_H, state, v);
      }
    });
    return svg(Y(NAMES.length - 1) + ROW_H + 6, s);
  },
  check(fs) {
    // Every way to make zero, one or two trades that do not overlap.
    let brute = 0;
    for (let a = 0; a < D; a++)
      for (let b = a + 1; b < D; b++) {
        const one = (PRICES[b] ?? 0) - (PRICES[a] ?? 0);
        brute = Math.max(brute, one);
        for (let c = b; c < D; c++)
          for (let e = c + 1; e < D; e++) brute = Math.max(brute, one + (PRICES[e] ?? 0) - (PRICES[c] ?? 0));
      }
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'sell2')?.[1]);
    if (last === undefined) return { ok: false, msg: 'no steps' };
    if (got !== brute) return { ok: false, msg: `sell2 ${got}, brute force ${brute}` };
    const { trades } = last.view;
    const profit = trades.reduce((a, [d, kind]) => a + (kind === 'sell' ? 1 : -1) * (PRICES[d] ?? 0), 0);
    const ordered = trades.every(([d, kind], n) => kind === (n % 2 ? 'sell' : 'buy') && (n === 0 || d >= (trades[n - 1]?.[0] ?? 0)));
    if (profit !== brute || !ordered || trades.length > 4) return { ok: false, msg: `drawn trades give ${profit}` };
    return { ok: true };
  },
};

export default variant;
