// 123. Best Time to Buy and Sell Stock III, on our own prices [2, 6, 3, 9, 4, 5]: at most two trades, four states.
// The best single trade 2 → 9 runs through a dip. Two trades 2 → 6 and 3 → 9 split it and earn more: on day 2 the
// second share is bought out of the first trade's profit (buy2 = sell1 - p), and on day 3 that sale beats 2 → 9.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Text, Walkthrough } from '../core.ts';

const PRICES = [2, 6, 3, 9, 4, 5] as const;
const D = PRICES.length;
const NAMES = ['buy1', 'sell1', 'buy2', 'sell2'] as const;
const MEANS: Text[] = [
  T('Holding the 1st share', 'Держим первую акцию'),
  T('Sold the 1st', 'Первая продана'),
  T('Holding the 2nd', 'Держим вторую'),
  T('Sold the 2nd', 'Вторая продана'),
];
const price = (d: number): number => PRICES[d] ?? 0;

// The trades behind a state's value: finished trades as [buy day, sell day], and the day of the share held, if any.
type Plan = { trades: [number, number][]; open: number | null };
const trade = ([b, s]: [number, number]): string => `${price(b)} → ${price(s)}`;
const trades = (p: Plan): string => p.trades.map(trade).join(', ');

type Trade = [number, 'buy' | 'sell'];
// table[k][c]: state k after column c, where column 0 is the start and column d + 1 is day d.
type View = { table: (number | null)[][]; day: number | null; cur: [number, number] | null; read: [number, number] | null; marks: Trade[] };
type Look = { cur?: number; read?: [number, number] | null; marks?: Trade[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const table: (number | null)[][] = NAMES.map(() => Array.from({ length: D + 1 }, (): number | null => null));
  const vals: (number | null)[] = [null, null, null, null];
  const plans: Plan[] = NAMES.map(() => ({ trades: [], open: null }));
  let d: number | null = null;
  let p: number | null = null;
  const col = (): number => (d === null ? 0 : d + 1);
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['d', show(d)], ['p', show(p)], ...NAMES.map((n, k): [string, string] => [n, show(vals[k])])],
      cap: T(en, ru),
      view: {
        table: table.map((r) => [...r]),
        day: look.marks ? null : d,
        cur: look.cur === undefined ? null : [look.cur, col()],
        read: look.read ?? null,
        marks: look.marks ?? [],
      },
    });
  };
  const put = (k: number, v: number): void => {
    vals[k] = v;
    const r = table[k];
    if (r) r[col()] = v;
  };

  const p0 = price(0);
  put(0, -p0);
  plans[0] = { trades: [], open: 0 };
  push(1, `Before day 0, holding the 1st share means paying ${p0}: buy1 = -${p0}`, `До дня 0 держать первую акцию — значит заплатить ${p0}: buy1 = -${p0}`, { cur: 0 });
  put(1, 0);
  push(2, 'Nothing sold yet, no profit: sell1 = 0', 'Ещё ничего не продали, прибыли нет: sell1 = 0', { cur: 1 });
  put(2, -p0);
  plans[2] = { trades: [], open: 0 };
  push(
    3,
    `Buying, selling and buying again at ${p0} costs the same as one buy: buy2 = -${p0}`,
    `Купить, продать и снова купить по ${p0} стоит столько же, сколько одна покупка: buy2 = -${p0}`,
    { cur: 2 },
  );
  put(3, 0);
  push(4, 'No second sale yet either: sell2 = 0', 'Второй продажи тоже нет: sell2 = 0', { cur: 3 });

  for (let day = 0; day < D; day++) {
    d = day;
    push(5, `Day ${day}: each state gets the best money it can have after this day`, `День ${day}: у каждого состояния — лучшие деньги, какие можно иметь после этого дня`);
    const x = price(day);
    p = x;
    push(6, `p = prices[${day}] = ${x}`, `p = prices[${day}] = ${x}`);
    // Each state either stays as it was yesterday or moves in from the state before it, at today's price.
    for (let k = 0; k < 4; k++) {
      const prev = vals[k] ?? 0;
      const before = vals[k - 1] ?? 0;
      const from = plans[k - 1] ?? { trades: [], open: null };
      const cand = k === 0 ? -x : k % 2 ? before + x : before - x;
      const candPlan: Plan =
        k === 0
          ? { trades: [], open: day }
          : k % 2
            ? { trades: [...from.trades, [from.open ?? day, day]], open: null }
            : { trades: [...from.trades], open: day };
      const formula = k === 0 ? `buy1 = max(${prev}, -${x})` : `${NAMES[k]} = max(${prev}, ${before} ${k % 2 ? '+' : '-'} ${x})`;
      const moved = cand > prev;
      const v = moved ? cand : prev;
      put(k, v);
      if (moved) plans[k] = candPlan;
      const plan = plans[k] ?? candPlan;
      let en: string;
      let ru: string;
      if (!moved) {
        en = 'keep the earlier value';
        ru = 'оставляем прежнее';
        // The other way to end two trades today, when it is a real pair of trades that loses.
        const last = candPlan.trades.at(-1);
        if (k === 3 && candPlan.trades.length === 2 && last && last[0] < last[1]) {
          en += `: ${trades(candPlan)} would give only ${cand}`;
          ru += `: ${trades(candPlan)} дали бы только ${cand}`;
        }
      } else if (k === 0) {
        en = `buy today at ${x}`;
        ru = `покупаем сегодня по ${x}`;
      } else if (k === 1) {
        en = `sell today at ${x}: the trade ${trades(plan)}`;
        ru = `продаём сегодня по ${x}: сделка ${trades(plan)}`;
      } else if (k === 2) {
        en = before > 0 ? `buy the 2nd share today at ${x}, paid out of the profit ${before} of ${trades(from)}` : `buy the 2nd share today at ${x}`;
        ru = before > 0 ? `покупаем вторую сегодня по ${x} на прибыль ${before} от ${trades(from)}` : `покупаем вторую сегодня по ${x}`;
      } else {
        en = `sell the 2nd today at ${x}: ${plan.trades.length === 2 ? 'trades' : 'the trade'} ${trades(plan)}`;
        ru = `продаём вторую сегодня по ${x}: ${plan.trades.length === 2 ? 'сделки' : 'сделка'} ${trades(plan)}`;
        const single = vals[1] ?? 0;
        if (plan.trades.length === 2 && v > single) {
          en += `, more than the best single trade so far, ${trades(plans[1] ?? plan)} = ${single}`;
          ru += `, больше, чем лучшая одна сделка на сейчас, ${trades(plans[1] ?? plan)} = ${single}`;
        }
      }
      const mean = MEANS[k] ?? T('', '');
      const read: [number, number] | null = moved ? (k === 0 ? null : [k - 1, day + 1]) : [k, day];
      push(7 + k, `${mean.en} after day ${day}: ${formula} = ${v}, ${en}`, `${mean.ru} после дня ${day}: ${formula} = ${v}, ${ru}`, { cur: k, read });
    }
  }

  const final = plans[3] ?? { trades: [], open: null };
  const marks: Trade[] = final.trades.flatMap(([b, s]): Trade[] => [
    [b, 'buy'],
    [s, 'sell'],
  ]);
  const listEn = final.trades.map(([b, s]) => `buy at ${price(b)}, sell at ${price(s)}`).join(', then ');
  const listRu = final.trades.map(([b, s]) => `покупка по ${price(b)}, продажа по ${price(s)}`).join(', затем ');
  const single = plans[1] ?? final;
  push(
    11,
    `Answer: sell2 = ${vals[3]}: ${listEn}. The best single trade, ${trades(single)}, gives only ${vals[1]}`,
    `Ответ: sell2 = ${vals[3]}: ${listRu}. Лучшая одна сделка, ${trades(single)}, даёт только ${vals[1]}`,
    { marks },
  );
  return f;
}

// The drawing, as on the card's States run: the prices on top, one row per state, a start column, then one per day.
const CW = 32;
const GAP = 5;
const X0 = 64;
const PRICE_Y = 22;
const ROW_H = 28;
const ROW0_Y = 62;
const ROW_STEP = 34;
const X = (c: number): number => X0 + c * (CW + GAP);
const Y = (k: number): number => ROW0_Y + k * ROW_STEP;

function render(view: View, lang: 'en' | 'ru'): string {
  let s = text(8, PRICE_Y - 10, lang === 'ru' ? 'день' : 'day', 'ts', 'start');
  s += text(X(0) + CW / 2, PRICE_Y - 10, lang === 'ru' ? 'старт' : 'start', 'ts');
  s += text(8, PRICE_Y + ROW_H / 2, lang === 'ru' ? 'цена' : 'price', 'th', 'start');
  PRICES.forEach((x, d) => {
    const traded = view.marks.some(([td]) => td === d);
    const state: CellState = traded ? 'done' : d === view.day ? 'cur' : 'new';
    s += text(X(d + 1) + CW / 2, PRICE_Y - 10, d, 'ts') + cell(X(d + 1), PRICE_Y, CW, ROW_H, state, x);
  });
  NAMES.forEach((name, k) => {
    s += text(8, Y(k) + ROW_H / 2, name, 'th', 'start');
    for (let c = 0; c <= D; c++) {
      const v = view.table[k]?.[c] ?? null;
      const isCur = view.cur !== null && view.cur[0] === k && view.cur[1] === c;
      const isRead = view.read !== null && view.read[0] === k && view.read[1] === c;
      const state: CellState = view.marks.length > 0 && k === 3 && c === D ? 'done' : isCur ? 'cur' : isRead ? 'alt' : v === null ? 'new' : 'fr';
      s += cell(X(c), Y(k), CW, ROW_H, state, v);
    }
  });
  return svg(Y(NAMES.length - 1) + ROW_H + 6, s, `[${PRICES.join(', ')}]`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'best-time-to-buy-and-sell-stock-iii',
  pattern: 'dp',
  titleRu: 'Лучшее время для покупки и продажи акций III',
  hook: T('Track four states, buy1, sell1, buy2, sell2, each fed by the one before: O(n) time, O(1) memory.', 'Четыре состояния buy1, sell1, buy2, sell2, каждое растёт из предыдущего, — O(n) и O(1) памяти.'),
  retold: T(
    `You get the price of one share for each day. Make at most two trades, each a buy and a later sell; you hold one share at a time, so the second buy comes after the first sale (the same day is fine). Find the largest total profit, or 0 if no trade pays. Our example: [${PRICES.join(', ')}] → 10, from 2 → 6 and 3 → 9.`,
    `Дана цена одной акции по дням. Можно сделать не больше двух сделок, каждая — покупка и продажа позже; держать можно одну акцию за раз, поэтому вторая покупка идёт после первой продажи (можно в тот же день). Нужно найти наибольшую общую прибыль или 0, если ни одна сделка не выгодна. Наш пример: [${PRICES.join(', ')}] → 10, из сделок 2 → 6 и 3 → 9.`,
  ),
  example: T(
    `prices ${show(PRICES)}, at most two trades. Watch day 2: the second share is bought at 3 out of the profit of 2 → 6, and on day 3 that pair earns more than the single trade 2 → 9.`,
    `цены ${show(PRICES)}, не больше двух сделок. Смотрите на день 2: вторая акция покупается по 3 на прибыль от 2 → 6, и в день 3 эта пара сделок приносит больше, чем одна сделка 2 → 9.`,
  ),
  why: {
    en: [
      'Four states cover every moment: holding the 1st share, after the 1st sale, holding the 2nd, after the 2nd sale. Each day a state either stays as it was or is entered from the state before it at today’s price, so its number is the best over every history that ends in it.',
      'buy2 = sell1 − p pays for the second share out of the first trade’s profit. That is how 2 → 6 and 3 → 9 (10) beat the single trade 2 → 9 (7): the dip from 6 to 3 is sold out of instead of sat through.',
      'The states are updated one after another on the same day, so a later one may read a value set today. That only adds a buy and a sell at the same price, which earn 0, so no profit is counted that is not there.',
    ],
    ru: [
      'Четыре состояния описывают любой момент: держим первую акцию, первая продана, держим вторую, вторая продана. Каждый день состояние либо остаётся прежним, либо в него приходят из предыдущего по сегодняшней цене, поэтому его число — лучшее среди всех историй, которые в нём кончаются.',
      'buy2 = sell1 − p оплачивает вторую акцию из прибыли первой сделки. Так 2 → 6 и 3 → 9 (10) обгоняют одну сделку 2 → 9 (7): из падения с 6 до 3 мы выходим, а не пересиживаем его.',
      'Состояния обновляются одно за другим в тот же день, так что следующее может прочитать значение, записанное сегодня. Это лишь добавляет покупку и продажу по одной цене, которые дают 0, поэтому лишняя прибыль не появляется.',
    ],
  },
  complexity: T(
    'Time O(n): one pass over the days, four updates on each. Memory O(1): four numbers, whatever the number of days.',
    'Время O(n): один проход по дням, на каждом четыре обновления. Память O(1): четыре числа при любом числе дней.',
  ),
  code: [
    'function maxProfit(prices):',
    '    buy1 = -prices[0]  // holding the 1st share',
    '    sell1 = 0  // the 1st trade is closed',
    '    buy2 = -prices[0]  // holding the 2nd share',
    '    sell2 = 0  // the 2nd trade is closed',
    '    for d from 0 to len(prices) - 1:',
    '        p = prices[d]',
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
  render,
  check(fs) {
    // Every way to make zero, one or two trades that do not overlap.
    let brute = 0;
    for (let a = 0; a < D; a++)
      for (let b = a + 1; b < D; b++) {
        const one = price(b) - price(a);
        brute = Math.max(brute, one);
        for (let c = b; c < D; c++) for (let e = c + 1; e < D; e++) brute = Math.max(brute, one + price(e) - price(c));
      }
    const last = fs.at(-1);
    if (last === undefined) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'sell2')?.[1]);
    if (got !== brute) return { ok: false, msg: `sell2 ${got}, brute force ${brute}` };
    const { marks } = last.view;
    const profit = marks.reduce((a, [d, kind]) => a + (kind === 'sell' ? 1 : -1) * price(d), 0);
    const ordered = marks.every(([d, kind], n) => kind === (n % 2 ? 'sell' : 'buy') && (n === 0 || d >= (marks[n - 1]?.[0] ?? 0)));
    if (profit !== brute || !ordered || marks.length > 4) return { ok: false, msg: `drawn trades give ${profit}` };
    return { ok: true };
  },
};

export default walkthrough;
