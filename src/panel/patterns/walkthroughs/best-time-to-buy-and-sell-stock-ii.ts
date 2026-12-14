// 122. Best Time to Buy and Sell Stock II, on our own example: add up every rise from one day to the next. The climb
// 2 → 4 → 7 is counted as two rises, 2 + 3, which is the same as buying at 2 and selling at 7: selling and buying back
// on the same day changes nothing. The drops are never paid for.
import { T, W, edge, pointer, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const PRICES = [5, 2, 4, 7, 6, 3, 8];
const N = PRICES.length;
const price = (d: number): number => PRICES[d] ?? 0;

type View = {
  bars: CellState[];
  // The line between the tops of days d - 1 and d, for d = 1..N-1 (index 0 is unused).
  links: EdgeKind[];
  // The days whose rise is already in profit: the part of the bar above the day before is marked.
  gained: number[];
  i: number | null;
  rises: number[];
  done: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let profit: number | null = null;
  let i: number | null = null;
  let rise: number | null = null;
  const gained: number[] = [];
  const rises: number[] = [];
  const counted = new Set<number>();
  let done = false;
  const vars = (): [string, string][] => [
    ['profit', profit === null ? '–' : String(profit)],
    ['i', i === null ? '–' : String(i)],
    ['rise', rise === null ? '–' : String(rise)],
  ];
  const view = (): View => ({
    bars: PRICES.map((_, d): CellState => {
      if (done) return 'done';
      if (i === null) return 'new';
      if (d === i) return 'cur';
      if (d === i - 1) return 'fr';
      return d < i ? 'done' : 'new';
    }),
    links: PRICES.map((_, d): EdgeKind => {
      if (d === 0 || i === null || d > i) return 'new';
      if (counted.has(d)) return 'tree';
      if (d === i) return 'cur';
      return 'out';
    }),
    gained: [...gained],
    i: done ? null : i,
    rises: [...rises],
    done,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  profit = 0;
  push(1, 'Nothing earned yet: profit = 0', 'Пока ничего не заработали: profit = 0');
  for (let d = 1; d < N; d++) {
    i = d;
    rise = null;
    push(2, `Day ${d}: compare it with day ${d - 1}`, `День ${d}: сравниваем с днём ${d - 1}`);
    const a = price(d - 1);
    const b = price(d);
    rise = b - a;
    push(3, `rise = ${b} − ${a} = ${rise}`, `rise = ${b} − ${a} = ${rise}`);
    if (rise <= 0) {
      push(
        4,
        `${rise} ≤ 0: the price ${rise < 0 ? 'falls' : 'stays'}, so we hold no share from day ${d - 1} to day ${d}`,
        `${rise} ≤ 0: цена ${rise < 0 ? 'падает' : 'не растёт'}, поэтому со дня ${d - 1} на день ${d} акцию не держим`,
      );
      continue;
    }
    push(4, `${rise} > 0: the price goes up`, `${rise} > 0: цена растёт`);
    const old = profit;
    profit += rise;
    counted.add(d);
    gained.push(d);
    rises.push(rise);
    // The second rise in a row: the key moment, two small trades are one long one.
    if (counted.has(d - 1)) {
      let from = d - 1;
      while (counted.has(from)) from--;
      push(
        5,
        `profit = ${old} + ${rise} = ${profit}. The climb ${from}..${d} gives ${price(d)} − ${price(from)} = ${price(d) - price(from)}, as if bought on day ${from} and sold on day ${d}: selling and buying back on day ${d - 1} changes nothing`,
        `profit = ${old} + ${rise} = ${profit}. Подъём ${from}..${d} даёт ${price(d)} − ${price(from)} = ${price(d) - price(from)}, как покупка в день ${from} и продажа в день ${d}: продать и тут же купить в день ${d - 1} ничего не меняет`,
      );
    } else
      push(
        5,
        `Buy on day ${d - 1}, sell on day ${d}: profit = ${old} + ${rise} = ${profit}`,
        `Купить в день ${d - 1}, продать в день ${d}: profit = ${old} + ${rise} = ${profit}`,
      );
  }
  i = null;
  rise = null;
  done = true;
  push(
    6,
    `Every rise is taken and no drop is paid for: return ${profit}`,
    `Все подъёмы взяты, ни за одно падение не заплатили: возвращаем ${profit}`,
  );
  return f;
}

// The drawing: a bar per day on a floor line, its price above and its day below; the tops are joined by a line.
// A rise already in profit marks the part of its bar above the day before.
const FLOOR = 124;
const UNIT = 12;
const BAR = 30;
const GAP = 14;
const X0 = (W - (N * BAR + (N - 1) * GAP)) / 2;
const X = (d: number): number => X0 + d * (BAR + GAP);
const top = (d: number): number => FLOOR - price(d) * UNIT;

function render(v: View, lang: string): string {
  const ru = lang === 'ru';
  let s = '';
  PRICES.forEach((p, d) => {
    s += `<g class="st-${v.bars[d] ?? 'new'}"><rect x="${X(d)}" y="${top(d)}" width="${BAR}" height="${p * UNIT}" rx="3"/></g>`;
  });
  for (const d of v.gained) {
    const h = (price(d) - price(d - 1)) * UNIT;
    s += `<g class="st-alt"><rect x="${X(d)}" y="${top(d)}" width="${BAR}" height="${h}" rx="3"/></g>`;
  }
  for (let d = 1; d < N; d++) s += edge(X(d - 1) + BAR / 2, top(d - 1), X(d) + BAR / 2, top(d), v.links[d] ?? 'new');
  PRICES.forEach((p, d) => {
    s += text(X(d) + BAR / 2, top(d) - 10, p, 'th sm');
    s += text(X(d) + BAR / 2, FLOOR + 12, d, 'ts');
  });
  s += `<line class="ed-new" x1="${X0 - 6}" y1="${FLOOR}" x2="${W - X0 + 6}" y2="${FLOOR}"/>`;
  if (v.i !== null) s += pointer(X(v.i) + BAR / 2, FLOOR + 22, 'i');
  const sum = v.rises.length ? `${v.rises.join(' + ')} = ${v.rises.reduce((a, b) => a + b, 0)}` : '0';
  s += text(8, 186, 'profit', 'th', 'start') + text(64, 186, sum, 't', 'start');
  return svg(200, s, ru ? `цены [${PRICES.join(', ')}]` : `prices [${PRICES.join(', ')}]`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'best-time-to-buy-and-sell-stock-ii',
  pattern: 'greedy',
  titleRu: 'Лучшее время для покупки и продажи акций II',
  hook: T('Add up every day-to-day price rise and skip every drop: one pass, O(n) time, O(1) memory.', 'Складываем каждый рост цены от дня ко дню и пропускаем падения — один проход, O(n).'),
  label: T('Every rise', 'Каждый подъём'),
  retold: T(
    `You get the price of a share for each day. You may buy and sell as many times as you like, but hold at most one share at a time; selling and buying again on the same day is allowed. Find the largest total profit. Our example: [${PRICES.join(', ')}] — the answer is 10: buy at 2 and sell at 7, then buy at 3 and sell at 8.`,
    `Даны цены акции по дням. Покупать и продавать можно сколько угодно раз, но держать не больше одной акции сразу; продать и снова купить в тот же день можно. Найдите наибольшую общую прибыль. Наш пример: [${PRICES.join(', ')}] — ответ 10: купить за 2 и продать за 7, потом купить за 3 и продать за 8.`,
  ),
  example: T(
    `[${PRICES.join(', ')}], a bar per day. Each rise from one day to the next is added to profit; its part of the bar is marked.`,
    `[${PRICES.join(', ')}], столбик на каждый день. Каждый подъём от дня к следующему добавляется в profit; его часть столбика отмечена.`,
  ),
  why: {
    en: [
      'Any trade from day a to day b earns prices[b] − prices[a], which is the sum of the day-to-day changes in between. So one long trade over a climb earns exactly what its rises add up to.',
      'A trade that spans a drop pays for that drop. Leaving out every negative change and keeping every positive one is the largest sum the changes can give.',
      'Each rise is one trade of one day, and those never overlap, so this sum can really be earned with one share at a time.',
    ],
    ru: [
      'Сделка со дня a до дня b приносит prices[b] − prices[a], а это сумма изменений цены по дням между ними. Поэтому одна длинная сделка на подъёме приносит ровно сумму его шагов вверх.',
      'Сделка поверх падения платит за это падение. Выбросить все отрицательные изменения и оставить все положительные — наибольшая сумма, какую они могут дать.',
      'Каждый подъём — сделка на один день, и такие сделки не пересекаются, поэтому эту сумму правда можно заработать, держа одну акцию за раз.',
    ],
  },
  complexity: T(
    'Time O(n): one pass over the days. Memory O(1): only profit and the current rise.',
    'Время O(n): один проход по дням. Память O(1): только profit и текущий rise.',
  ),
  code: [
    'function maxProfit(prices):',
    '    profit = 0',
    '    for i from 1 to len(prices) - 1:',
    '        rise = prices[i] - prices[i - 1]',
    '        if rise > 0:',
    '            profit = profit + rise',
    '    return profit',
  ],
  legend: [
    ['new', T('day not reached', 'день ещё впереди')],
    ['fr', T('day i − 1', 'день i − 1')],
    ['cur', T('day i', 'день i')],
    ['alt', T('rise taken into profit', 'подъём, взятый в прибыль')],
    ['done', T('passed', 'пройден')],
  ],
  frames,
  render,
  check(fs) {
    // Every way to act on each day: hold or not, buy, sell.
    const best = (d: number, holding: boolean): number => {
      if (d === N) return holding ? -Infinity : 0;
      const p = price(d);
      const stay = best(d + 1, holding);
      // Selling and buying back on the same day is the same as staying, so one move per day is enough.
      const move = holding ? p + best(d + 1, false) : -p + best(d + 1, true);
      return Math.max(stay, move);
    };
    const want = best(0, false);
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'profit')?.[1]);
    return last?.line === 6 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
