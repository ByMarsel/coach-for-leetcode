// 188. Best Time to Buy and Sell Stock IV, on our own prices [1, 6, 4, 9, 2, 5] with k = 2: the states of the card's
// States run kept in two arrays, buy[j] and sell[j] for every j up to k, filled by an inner loop over j.
// The prices rise three times but k = 2 allows two trades: on day 4 the 2nd share moves to the one bought at 2 after
// the long trade 1 → 9, and on day 5 that plan (11) overtakes the two biggest rises 1 → 6 and 4 → 9 (10).
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const PRICES = [1, 6, 4, 9, 2, 5] as const;
const K = 2;
const D = PRICES.length;
const price = (d: number): number => PRICES[d] ?? 0;
const nth = (j: number, lang: 'en' | 'ru'): string => (lang === 'en' ? ['', '1st', '2nd', '3rd'][j] ?? `${j}th` : ['', 'первую', 'вторую', 'третью'][j] ?? `${j}-ю`);

// Rows of the table: sell[0], then buy[j] and sell[j] for j = 1..k.
const ROWS = ['sell[0]', ...Array.from({ length: K }, (_, n) => [`buy[${n + 1}]`, `sell[${n + 1}]`]).flat()];
const buyRow = (j: number): number => 2 * j - 1;
const sellRow = (j: number): number => 2 * j;

// The trades behind a state's value: finished trades as [buy day, sell day], and the day of the share held, if any.
type Plan = { trades: [number, number][]; open: number | null };
const trades = (p: Plan): string => p.trades.map(([b, s]) => `${price(b)} → ${price(s)}`).join(', ');

// The most profit from at most `left` trades starting on day `from`, trying every buy and sell day.
const brute = (left: number, from = 0): number => {
  let best = 0;
  if (left === 0) return 0;
  for (let a = from; a < D; a++) for (let b = a + 1; b < D; b++) best = Math.max(best, price(b) - price(a) + brute(left - 1, b));
  return best;
};

// The price rises day to day, joined while they keep rising: 1 → 6, 4 → 9, 2 → 5.
const RISES: [number, number][] = [];
for (let d = 1; d < D; d++)
  if (price(d) > price(d - 1)) {
    const last = RISES.at(-1);
    if (last && last[1] === d - 1) last[1] = d;
    else RISES.push([d - 1, d]);
  }
const ALL = RISES.reduce((a, [b, s]) => a + price(s) - price(b), 0);

type Trade = [number, 'buy' | 'sell'];
// table[r][c]: row r after column c, where column 0 is the start and column d + 1 is day d.
type View = { table: (number | null)[][]; day: number | null; j: number | null; cur: [number, number] | null; read: [number, number] | null; marks: Trade[] };
type Look = { cur?: number; read?: [number, number] | null; marks?: Trade[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const table: (number | null)[][] = ROWS.map(() => Array.from({ length: D + 1 }, (): number | null => null));
  let buy: (number | null)[] | null = null;
  let sell: number[] | null = null;
  const buyPlan: Plan[] = Array.from({ length: K + 1 }, () => ({ trades: [], open: null }));
  const sellPlan: Plan[] = Array.from({ length: K + 1 }, () => ({ trades: [], open: null }));
  let d: number | null = null;
  let p: number | null = null;
  let j: number | null = null;
  const col = (): number => (d === null ? 0 : d + 1);
  const fmt = (a: readonly (number | null)[] | null): string => (a ? `[${a.map((v) => (v === null ? '–' : v)).join(', ')}]` : show(null));
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['buy', fmt(buy)], ['sell', fmt(sell)], ['p', show(p)], ['j', show(j)]],
      cap: T(en, ru),
      view: {
        table: table.map((r) => [...r]),
        day: look.marks ? null : d,
        j: look.marks ? null : j,
        cur: look.cur === undefined ? null : [look.cur, col()],
        read: look.read ?? null,
        marks: look.marks ?? [],
      },
    });
  };
  const put = (r: number, v: number): void => {
    const line = table[r];
    if (line) line[col()] = v;
  };

  sell = Array.from({ length: K + 1 }, () => 0);
  sell.forEach((v, n) => put(sellRow(n), v));
  push(
    1,
    `sell[j]: the most money with j trades finished. Before day 0 nothing is sold: sell = ${fmt(sell)}`,
    `sell[j]: больше всего денег, когда закончено j сделок. До дня 0 ничего не продано: sell = ${fmt(sell)}`,
  );
  const p0 = price(0);
  buy = [null, ...Array.from({ length: K }, () => -p0)];
  for (let n = 1; n <= K; n++) {
    put(buyRow(n), -p0);
    buyPlan[n] = { trades: [], open: 0 };
  }
  push(
    2,
    `buy[j]: the most money while holding the j-th share. Before day 0 that means paying ${p0}: buy[1..${K}] = -${p0}; buy[0] is never used`,
    `buy[j]: больше всего денег, пока держим j-ю акцию. До дня 0 это значит заплатить ${p0}: buy[1..${K}] = -${p0}; buy[0] не нужен`,
  );

  for (let day = 0; day < D; day++) {
    d = day;
    const x = price(day);
    p = x;
    j = null;
    put(sellRow(0), 0);
    push(
      3,
      `Day ${day}, price p = ${x}: update every trade j from 1 to ${K}`,
      `День ${day}, цена p = ${x}: обновляем каждую сделку j от 1 до ${K}`,
    );
    for (let n = 1; n <= K; n++) {
      j = n;
      const prevSell = sell[n - 1] ?? 0;
      push(
        4,
        n === 1
          ? `j = 1: the 1st trade starts from sell[0] = 0, no money made yet`
          : `j = ${n}: the ${nth(n, 'en')} trade starts from sell[${n - 1}] = ${prevSell}, the money after ${n - 1} ${n - 1 === 1 ? 'trade' : 'trades'}`,
        n === 1
          ? `j = 1: первая сделка начинается от sell[0] = 0, денег ещё не заработано`
          : `j = ${n}: ${nth(n, 'ru').replace(/ую$/, 'ая')} сделка начинается от sell[${n - 1}] = ${prevSell}, денег после ${n - 1} ${n - 1 === 1 ? 'сделки' : 'сделок'}`,
      );

      // buy[j]: keep the share held, or buy one today with the money of j - 1 trades.
      const was = buy[n] ?? 0;
      const from = sellPlan[n - 1] ?? { trades: [], open: null };
      const old = buyPlan[n] ?? { trades: [], open: null };
      const cand = prevSell - x;
      const moved = cand > was;
      const v = moved ? cand : was;
      buy[n] = v;
      put(buyRow(n), v);
      if (moved) buyPlan[n] = { trades: [...from.trades], open: day };
      const bf = `buy[${n}] = max(${was}, ${prevSell} - ${x}) = ${v}`;
      let en = 'keep the share held';
      let ru = 'держим прежнюю';
      if (moved) {
        en = `buy the ${nth(n, 'en')} share today at ${x}`;
        ru = `покупаем ${nth(n, 'ru')} акцию сегодня по ${x}`;
        if (prevSell > 0) {
          en += ` out of the profit ${prevSell} of ${trades(from)}`;
          ru += ` на прибыль ${prevSell} от ${trades(from)}`;
        }
        if (old.trades.length > 0 && old.open !== null) {
          en += `, instead of the one bought at ${price(old.open)} after ${trades(old)}`;
          ru += `, а не ту, что куплена по ${price(old.open)} после ${trades(old)}`;
        }
      }
      push(5, `${bf}: ${en}`, `${bf}: ${ru}`, {
        cur: buyRow(n),
        read: moved ? [sellRow(n - 1), day + 1] : [buyRow(n), day],
      });

      // sell[j]: keep the money of j trades, or finish the j-th trade today.
      const had = sell[n] ?? 0;
      const held = buy[n] ?? 0;
      const sold = held + x;
      const better = sold > had;
      const kept = sellPlan[n] ?? { trades: [], open: null };
      const plan = buyPlan[n] ?? { trades: [], open: null };
      const now = better ? sold : had;
      sell[n] = now;
      put(sellRow(n), now);
      const sf = `sell[${n}] = max(${had}, ${held} + ${x}) = ${now}`;
      if (better) {
        sellPlan[n] = { trades: [...plan.trades, [plan.open ?? day, day]], open: null };
        const won = sellPlan[n] ?? kept;
        const many = won.trades.length > 1;
        en = `sell today at ${x}, ${many ? 'trades' : 'the trade'} ${trades(won)}`;
        ru = `продаём сегодня по ${x}, ${many ? 'сделки' : 'сделка'} ${trades(won)}`;
        if (had > 0) {
          en += `, more than ${trades(kept)} (${had})`;
          ru += `, больше, чем ${trades(kept)} (${had})`;
        }
      } else {
        en = 'keep the earlier value';
        ru = 'оставляем прежнее';
      }
      push(6, `${sf}: ${en}`, `${sf}: ${ru}`, {
        cur: sellRow(n),
        read: better ? [buyRow(n), day + 1] : [sellRow(n), day],
      });
    }
  }

  const final = sellPlan[K] ?? { trades: [], open: null };
  const marks: Trade[] = final.trades.flatMap(([b, s]): Trade[] => [
    [b, 'buy'],
    [s, 'sell'],
  ]);
  const rises = RISES.map(([b, s]) => `${price(b)} → ${price(s)}`).join(', ');
  push(
    7,
    `Answer: sell[${K}] = ${sell[K]}: ${trades(final)}. The prices rise ${RISES.length} times (${rises}, ${ALL} in all), but k = ${K} leaves room for ${K} trades, so the long trade rides through the dip ${price(1)} → ${price(2)}`,
    `Ответ: sell[${K}] = ${sell[K]}: ${trades(final)}. Цены растут ${RISES.length} раза (${rises}, всего ${ALL}), но k = ${K} разрешает только ${K} сделки, поэтому длинная сделка пересиживает падение ${price(1)} → ${price(2)}`,
    { marks },
  );
  return f;
}

// The drawing, as on the card's States run: the prices on top, one row per state, a start column, then one per day.
// The rows of the current trade j are named in bold.
const CW = 32;
const GAP = 5;
const X0 = 64;
const PRICE_Y = 22;
const ROW_H = 28;
const ROW0_Y = 62;
const ROW_STEP = 34;
const X = (c: number): number => X0 + c * (CW + GAP);
const Y = (r: number): number => ROW0_Y + r * ROW_STEP;

function render(view: View, lang: 'en' | 'ru'): string {
  let s = text(8, PRICE_Y - 10, lang === 'ru' ? 'день' : 'day', 'ts', 'start');
  s += text(X(0) + CW / 2, PRICE_Y - 10, lang === 'ru' ? 'старт' : 'start', 'ts');
  s += text(8, PRICE_Y + ROW_H / 2, lang === 'ru' ? 'цена' : 'price', 'th', 'start');
  PRICES.forEach((x, d) => {
    const traded = view.marks.some(([td]) => td === d);
    const state: CellState = traded ? 'done' : d === view.day ? 'cur' : 'new';
    s += text(X(d + 1) + CW / 2, PRICE_Y - 10, d, 'ts') + cell(X(d + 1), PRICE_Y, CW, ROW_H, state, x);
  });
  ROWS.forEach((name, r) => {
    const mine = view.j !== null && (r === buyRow(view.j) || r === sellRow(view.j));
    s += text(8, Y(r) + ROW_H / 2, name, mine ? 'th' : 'ts', 'start');
    for (let c = 0; c <= D; c++) {
      const v = view.table[r]?.[c] ?? null;
      const isCur = view.cur !== null && view.cur[0] === r && view.cur[1] === c;
      const isRead = view.read !== null && view.read[0] === r && view.read[1] === c;
      const state: CellState =
        view.marks.length > 0 && r === sellRow(K) && c === D ? 'done' : isCur ? 'cur' : isRead ? 'alt' : v === null ? 'new' : 'fr';
      s += cell(X(c), Y(r), CW, ROW_H, state, v);
    }
  });
  return svg(Y(ROWS.length - 1) + ROW_H + 6, s, `k = ${K}, [${PRICES.join(', ')}]`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'best-time-to-buy-and-sell-stock-iv',
  pattern: 'dp',
  titleRu: 'Лучшее время для покупки и продажи акций IV',
  hook: T('Keep buy[j] and sell[j] per trade, with buy[j] fed from sell[j − 1]: O(n·k) time, O(k) memory.', 'Для каждой сделки j храним buy[j] и sell[j], а buy[j] растёт из sell[j − 1], — O(n·k).'),
  retold: T(
    `You get a number k and the price of one share for each day. Make at most k trades, each a buy and a later sell, holding one share at a time. Find the largest total profit, or 0 if no trade pays. Our example: k = ${K}, prices [${PRICES.join(', ')}] → ${brute(K)}, from 1 → 9 and 2 → 5.`,
    `Дано число k и цена одной акции по дням. Можно сделать не больше k сделок, каждая — покупка и продажа позже, держать можно одну акцию за раз. Нужно найти наибольшую общую прибыль или 0, если ни одна сделка не выгодна. Наш пример: k = ${K}, цены [${PRICES.join(', ')}] → ${brute(K)}, из сделок 1 → 9 и 2 → 5.`,
  ),
  example: T(
    `k = ${K}, prices ${show(PRICES)}: three rises, room for two trades. Watch days 4 and 5: the 2nd share switches to the one bought at 2 after 1 → 9, and that plan overtakes 1 → 6 and 4 → 9.`,
    `k = ${K}, цены ${show(PRICES)}: три подъёма, а сделок можно две. Смотрите на дни 4 и 5: вторая акция меняется на купленную по 2 после 1 → 9, и этот план обгоняет 1 → 6 и 4 → 9.`,
  ),
  why: {
    en: [
      'buy[j] and sell[j] are the states of the j-th trade: holding its share, and done with it. The j-th buy starts from sell[j − 1], the money after j − 1 trades, so trades follow one another and none overlap.',
      `k caps the count because there is no sell[k + 1]. With three rises and k = ${K} the table has to choose: riding through the dip 6 → 4 costs 2, dropping the smallest rise 2 → 5 would cost 3, so 1 → 9 and 2 → 5 (11) beat 1 → 6 and 4 → 9 (10).`,
      'Each day a state keeps yesterday’s value or moves in from the state before it at today’s price, so sell[k] is the best over every way to place at most k trades.',
    ],
    ru: [
      'buy[j] и sell[j] — состояния j-й сделки: держим её акцию и закончили с ней. j-я покупка начинается от sell[j − 1], денег после j − 1 сделок, поэтому сделки идут одна за другой и не пересекаются.',
      `k ограничивает число сделок, потому что sell[k + 1] нет. При трёх подъёмах и k = ${K} таблица выбирает: пересидеть падение 6 → 4 стоит 2, бросить самый маленький подъём 2 → 5 стоило бы 3, поэтому 1 → 9 и 2 → 5 (11) лучше, чем 1 → 6 и 4 → 9 (10).`,
      'Каждый день состояние сохраняет вчерашнее значение или приходит из предыдущего по сегодняшней цене, поэтому sell[k] — лучшее среди всех способов расставить не больше k сделок.',
    ],
  },
  complexity: T(
    'Time O(n·k): on each of n days the inner loop updates two numbers for each of k trades. Memory O(k): the two arrays, overwritten in place day after day.',
    'Время O(n·k): в каждый из n дней внутренний цикл обновляет по два числа для каждой из k сделок. Память O(k): два массива, которые каждый день перезаписываются на месте.',
  ),
  code: [
    'function maxProfit(k, prices):',
    '    sell = array of k + 1 zeros  // j trades done',
    '    buy = array of k + 1, buy[1..k] = -prices[0]',
    '    for each p in prices:',
    '        for j from 1 to k:',
    '            buy[j] = max(buy[j], sell[j - 1] - p)',
    '            sell[j] = max(sell[j], buy[j] + p)',
    '    return sell[k]',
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
    const want = brute(K);
    const last = fs.at(-1);
    if (last === undefined) return { ok: false, msg: 'no steps' };
    const shown = last.vars.find(([n]) => n === 'sell')?.[1];
    const got = shown === undefined ? NaN : (JSON.parse(shown) as number[]).at(-1);
    if (got !== want) return { ok: false, msg: `sell[${K}] ${got}, brute force ${want}` };
    const { marks } = last.view;
    const profit = marks.reduce((a, [d, kind]) => a + (kind === 'sell' ? 1 : -1) * price(d), 0);
    const ordered = marks.every(([d, kind], n) => kind === (n % 2 ? 'sell' : 'buy') && (n === 0 || d >= (marks[n - 1]?.[0] ?? 0)));
    if (profit !== want || !ordered || marks.length > 2 * K) return { ok: false, msg: `drawn trades give ${profit}` };
    return { ok: true };
  },
};

export default walkthrough;
