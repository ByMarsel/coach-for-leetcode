// 121. Best Time to Buy and Sell Stock, on our own prices: one pass that keeps the lowest price so far and the best
// profit of selling today. The best pair is not the lowest and the highest price: 10 comes before 2, and 1 comes too late.
import { T, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const PRICES = [4, 10, 7, 2, 9, 1, 3] as const;
const D = PRICES.length;
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
const ROW = { w: 34, gap: 6, h: 32, x0: 66 };
const PRICE_Y = 26;
const LOW_Y = 70;
const BEST_Y = 114;

type View = {
  low: (number | null)[];
  best: (number | null)[];
  prices: CellState[];
  lowSt: CellState[];
  bestSt: CellState[];
};
// row: which row gets its cell at cur written; read: the cells the step reads; trade: the buy and sell days of the answer.
type Look = { cur?: number | null; row?: 'low' | 'best'; read?: { low?: number; best?: number }; trade?: [number, number] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const lowAt: (number | null)[] = PRICES.map(() => null);
  const bestAt: (number | null)[] = PRICES.map(() => null);
  let i: number | null = null;
  let low: number | null = null;
  let profit: number | null = null;
  let best: number | null = null;
  // The day low was paid on, and the trade behind best.
  let lowDay = 0;
  let buy = 0;
  let sell = 0;
  const scene = ({ cur = null, row, read = {}, trade }: Look): View => ({
    low: [...lowAt],
    best: [...bestAt],
    prices: PRICES.map((_, k): CellState => {
      if (trade) return k === trade[0] || k === trade[1] ? 'done' : 'new';
      if (k === cur) return 'cur';
      if (k === lowDay) return 'fr';
      return 'new';
    }),
    lowSt: PRICES.map((_, k): CellState => (k === read.low ? 'alt' : row === 'low' && k === cur ? 'cur' : 'new')),
    bestSt: PRICES.map((_, k): CellState => (trade && k === D - 1 ? 'done' : k === read.best ? 'alt' : row === 'best' && k === cur ? 'cur' : 'new')),
  });
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({ line, vars: [['i', show(i)], ['low', show(low)], ['profit', show(profit)], ['best', show(best)]], cap: T(en, ru), view: scene(look) });
  };

  low = PRICES[0];
  lowAt[0] = low;
  push(1, `Day 0: the only price to buy at so far is ${low}, low = ${low}`, `День 0: купить пока можно только по ${low}, low = ${low}`, { cur: 0, row: 'low' });
  best = 0;
  bestAt[0] = best;
  push(2, 'Buying and selling on day 0 earns nothing: best = 0', 'Купить и продать в день 0 — ничего не заработать: best = 0', { cur: 0, row: 'best' });
  for (let d = 1; d < D; d++) {
    i = d;
    const p = PRICES[d] ?? 0;
    push(3, `Day ${d}, price ${p}: what if we sell today?`, `День ${d}, цена ${p}: что, если продать сегодня?`, { cur: d });
    profit = p - low;
    push(
      4,
      `Sell at ${p}, bought at the lowest price before it: profit = ${p} - ${low} = ${profit}`,
      `Продаём по ${p}, купив по самой низкой цене до этого: profit = ${p} - ${low} = ${profit}`,
      { cur: d, read: { low: d - 1 } },
    );
    const was = best;
    best = Math.max(best, profit);
    bestAt[d] = best;
    if (profit > was) {
      buy = lowDay;
      sell = d;
    }
    push(
      5,
      profit > was
        ? `best = max(${was}, ${profit}) = ${best}: a new record, buy on day ${buy} at ${PRICES[buy]}, sell on day ${d} at ${p}`
        : `best = max(${was}, ${profit}) = ${best}: no new record`,
      profit > was
        ? `best = max(${was}, ${profit}) = ${best}: новый рекорд, купить в день ${buy} по ${PRICES[buy]}, продать в день ${d} по ${p}`
        : `best = max(${was}, ${profit}) = ${best}: рекорд не побит`,
      { cur: d, row: 'best', read: { best: d - 1 } },
    );
    const before = low;
    low = Math.min(low, p);
    lowAt[d] = low;
    if (p < before) lowDay = d;
    push(
      6,
      p < before
        ? `low = min(${before}, ${p}) = ${low}: a new lowest price, later sales will count from ${low}${best > 0 ? `, while best keeps ${best}` : ''}`
        : `low = min(${before}, ${p}) = ${low}: ${p} is no cheaper, keep ${low}`,
      p < before
        ? `low = min(${before}, ${p}) = ${low}: новая самая низкая цена, следующие продажи считаем от ${low}${best > 0 ? `, а best хранит ${best}` : ''}`
        : `low = min(${before}, ${p}) = ${low}: ${p} не дешевле, оставляем ${low}`,
      { cur: d, row: 'low', read: { low: d - 1 } },
    );
  }
  i = null;
  profit = null;
  push(
    7,
    `Return best = ${best}: buy on day ${buy} at ${PRICES[buy]}, sell on day ${sell} at ${PRICES[sell]}. Not ${Math.max(...PRICES)} - ${Math.min(...PRICES)}: the highest price comes before the lowest`,
    `Возвращаем best = ${best}: купить в день ${buy} по ${PRICES[buy]}, продать в день ${sell} по ${PRICES[sell]}. Не ${Math.max(...PRICES)} - ${Math.min(...PRICES)}: самая высокая цена идёт раньше самой низкой`,
    { trade: [buy, sell] },
  );
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const blank = (a: (number | null)[]): (number | string)[] => a.map((v) => (v === null ? '' : v));
  const prices = array({ ...ROW, y: PRICE_Y, values: PRICES, states: view.prices });
  const low = array({ ...ROW, y: LOW_Y, values: blank(view.low), states: view.lowSt, index: false });
  const best = array({ ...ROW, y: BEST_Y, values: blank(view.best), states: view.bestSt, index: false });
  let s = text(8, PRICE_Y + ROW.h / 2, lang === 'ru' ? 'цена' : 'price', 'th', 'start');
  s += text(8, LOW_Y + ROW.h / 2, 'low', 'th', 'start');
  s += text(8, BEST_Y + ROW.h / 2, 'best', 'th', 'start');
  return svg(BEST_Y + ROW.h + 6, s + prices.svg + low.svg + best.svg, list(PRICES));
}

const walkthrough: Walkthrough<View> = {
  slug: 'best-time-to-buy-and-sell-stock',
  pattern: 'dp',
  titleRu: 'Лучшее время для покупки и продажи акций',
  hook: T('Keep the lowest price so far and try selling today against it: one pass, O(n) time.', 'Помним минимальную цену до сегодня и пробуем продать по сегодняшней — один проход, O(n).'),
  label: T('Lowest price so far', 'Самая низкая цена'),
  retold: T(
    `You get a share's price for each day. Buy it on one day and sell it on a later day, once. Return the largest profit you can make, or 0 if every trade loses. Our example: ${list(PRICES)} — the answer is 7: buy at 2 on day 3, sell at 9 on day 4.`,
    `Даны цены акции по дням. Купи её в один день и продай в какой-то более поздний, один раз. Верни наибольшую прибыль, какую можно получить, или 0, если любая сделка в минус. Наш пример: ${list(PRICES)} — ответ 7: купить по 2 в день 3, продать по 9 в день 4.`,
  ),
  example: T(
    `${list(PRICES)}. Watch day 3: the price drops to 2 after a profit of 6 is already found; selling at 9 the next day beats it.`,
    `${list(PRICES)}. Смотрите на день 3: цена падает до 2, когда прибыль 6 уже найдена; продажа по 9 на следующий день её обгоняет.`,
  ),
  why: {
    en: [
      'If you sell on day i, the best buy is the lowest price before it. low keeps exactly that, so each day needs one subtraction, not a look back over all earlier days.',
      'A new low does not erase best: an earlier sale stays a valid trade. Here best keeps 6 while low drops to 2, and only the sale at 9 replaces it.',
      'The answer is not the highest price minus the lowest: the sale has to come after the buy. 10 comes before 2, and after 1 the price never climbs above 3.',
    ],
    ru: [
      'Если продать в день i, лучше всего купить по самой низкой цене до него. Именно её хранит low, поэтому каждый день — одно вычитание, а не просмотр всех прошлых дней.',
      'Новый минимум не стирает best: прошлая продажа остаётся настоящей сделкой. Здесь best хранит 6, пока low падает до 2, и заменяет его только продажа по 9.',
      'Ответ — не самая высокая цена минус самая низкая: продать можно только после покупки. 10 идёт раньше 2, а после 1 цена не поднимается выше 3.',
    ],
  },
  complexity: T(
    'Time O(n): one pass over the days, constant work per day. Memory O(1): only low and best; the rows in the picture show their history.',
    'Время O(n): один проход по дням, на каждый день постоянная работа. Память O(1): только low и best; строки на рисунке показывают их историю.',
  ),
  code: [
    'function maxProfit(prices):',
    '    low = prices[0]  // lowest price so far',
    '    best = 0',
    '    for i from 1 to len(prices) - 1:',
    '        profit = prices[i] - low  // sell today',
    '        best = max(best, profit)',
    '        low = min(low, prices[i])',
    '    return best',
  ],
  legend: [
    ['cur', T('this step', 'этот шаг')],
    ['fr', T('the day low was paid on', 'день, в который куплено по low')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('answer: buy and sell', 'ответ: покупка и продажа')],
  ],
  frames,
  render,
  check(fs) {
    let brute = 0;
    for (let a = 0; a < D; a++) for (let b = a + 1; b < D; b++) brute = Math.max(brute, (PRICES[b] ?? 0) - (PRICES[a] ?? 0));
    const last = fs.at(-1);
    if (last === undefined) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'best')?.[1]);
    if (got !== brute) return { ok: false, msg: `best ${got}, brute force ${brute}` };
    const days = last.view.prices.flatMap((st, k) => (st === 'done' ? [k] : []));
    const [b, s] = days;
    if (days.length !== 2 || b === undefined || s === undefined || (PRICES[s] ?? 0) - (PRICES[b] ?? 0) !== brute)
      return { ok: false, msg: `drawn days ${days.join()} do not give ${brute}` };
    return { ok: true };
  },
};

export default walkthrough;
