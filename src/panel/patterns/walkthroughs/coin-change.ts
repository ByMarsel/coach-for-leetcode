// 322. Coin Change, on our own coins 3, 5 and 6 and the amount 10. dp[a] is the fewest coins that pay exactly a, and ∞
// marks an amount these coins cannot pay. The run shows the trap of grabbing the largest coin: at a = 10 the coin 6
// leaves 4, which stays ∞, while 5 + 5 pays it with two coins.
import { T, array, edge, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const COINS = [3, 5, 6] as const;
const AMOUNT = 10;
const INF = Number.POSITIVE_INFINITY;
const num = (v: number): string => (v === INF ? '∞' : String(v));
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const coinsEn = (n: number): string => `${n} ${n === 1 ? 'coin' : 'coins'}`;
const coinsRu = (n: number): string => `${n} ${ruPlural(n, 'монета', 'монеты', 'монет')}`;

// Brute force: every count of each coin that adds up to the amount; the fewest coins, or -1 if none does.
const BRUTE = (() => {
  let fewest = INF;
  const go = (k: number, left: number, used: number): void => {
    if (k === COINS.length) {
      if (left === 0) fewest = Math.min(fewest, used);
      return;
    }
    const c = COINS[k] ?? 1;
    for (let n = 0; n * c <= left; n++) go(k + 1, left - n * c, used + n);
  };
  go(0, AMOUNT, 0);
  return fewest === INF ? -1 : fewest;
})();

// The largest coin that still fits, again and again: where it gets stuck.
const GREEDY = (() => {
  const taken: number[] = [];
  let left = AMOUNT;
  for (;;) {
    const c = [...COINS].reverse().find((x) => x <= left);
    if (c === undefined || left === 0) return { taken, left };
    taken.push(c);
    left -= c;
  }
})();

type Arrow = [number, EdgeKind];
type View = { dp: (number | null)[]; cur: number | null; coin: number | null; arrows: Arrow[]; path: number[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let dp: number[] | null = null;
  let a: number | null = null;
  let c: number | null = null;
  const fmt = (t: readonly number[] | null): string => (t ? `[${t.map(num).join(', ')}]` : show(null));
  const push = (line: number, en: string, ru: string, look: Partial<Omit<View, 'dp'>> = {}): void => {
    f.push({
      line,
      vars: [['dp', fmt(dp)], ['a', show(a)], ['c', show(c)]],
      cap: T(en, ru),
      view: { dp: dp ? [...dp] : Array.from({ length: AMOUNT + 1 }, () => null), cur: a, coin: c, arrows: [], path: [], ...look },
    });
  };

  dp = Array.from({ length: AMOUNT + 1 }, () => INF);
  push(1, `dp[a]: the fewest coins that pay exactly a. At first every amount is ∞, not payable yet`, `dp[a]: наименьшее число монет, чтобы заплатить ровно a. Сначала все суммы — ∞, пока не оплачиваются`);
  dp[0] = 0;
  push(2, 'dp[0] = 0: paying nothing takes no coins', 'dp[0] = 0: чтобы ничего не платить, монеты не нужны', { cur: 0 });
  for (let x = 1; x <= AMOUNT; x++) {
    a = x;
    c = null;
    push(3, `Amount ${x}: try each coin as the last one paid`, `Сумма ${x}: пробуем каждую монету как последнюю`);
    for (const coin of COINS) {
      c = coin;
      if (coin > x) {
        push(5, `Coin ${coin} > ${x}: it does not fit`, `Монета ${coin} > ${x}: не помещается`);
        continue;
      }
      const was = dp[x] ?? INF;
      const rest = dp[x - coin] ?? INF;
      const now = Math.min(was, rest + 1);
      dp[x] = now;
      const formula = `dp[${x}] = min(${num(was)}, dp[${x - coin}] + 1) = ${num(now)}`;
      const greedyTrap = x === AMOUNT && coin === Math.max(...COINS) && rest === INF;
      const en =
        rest === INF
          ? greedyTrap
            ? `${formula}: the largest coin ${coin} leaves ${x - coin}, and ${x - coin} cannot be paid. Grabbing the biggest coin first is a dead end here`
            : `${formula}: ${x - coin} cannot be paid, so coin ${coin} does not help`
          : now < was
            ? x === coin
              ? `${formula}: the coin ${coin} alone pays it`
              : `${formula}: pay ${x - coin} with ${coinsEn(rest)}, then the ${coin}`
            : `${formula}: ${x - coin} and the ${coin} take ${rest + 1}, no better`;
      const ru =
        rest === INF
          ? greedyTrap
            ? `${formula}: самая крупная монета ${coin} оставляет ${x - coin}, а ${x - coin} не оплатить. Брать сначала самую крупную здесь — тупик`
            : `${formula}: ${x - coin} не оплатить, монета ${coin} не помогает`
          : now < was
            ? x === coin
              ? `${formula}: одна монета ${coin} и есть вся сумма`
              : `${formula}: ${x - coin} уже оплачивается (${coinsRu(rest)}), плюс ${coin}`
            : `${formula}: ${x - coin} и ${coin} — это ${rest + 1}, не лучше`;
      push(6, en, ru, { arrows: [[x - coin, rest === INF ? 'out' : 'alt']] });
    }
  }
  c = null;
  const answer = dp[AMOUNT] ?? INF;
  push(7, `dp[${AMOUNT}] = ${num(answer)}: ${answer === INF ? 'the amount cannot be paid' : 'the amount can be paid'}`, `dp[${AMOUNT}] = ${num(answer)}: ${answer === INF ? 'сумму не оплатить' : 'сумму можно оплатить'}`);
  // The pseudocode returns only the count; the coins are traced back for the picture.
  const path = [AMOUNT];
  const used: number[] = [];
  for (let x = AMOUNT; x > 0; ) {
    const cur = dp[x] ?? INF;
    const coin = COINS.find((k) => k <= x && (dp[x - k] ?? INF) === cur - 1);
    if (coin === undefined) break;
    used.push(coin);
    x -= coin;
    path.push(x);
  }
  a = null;
  push(
    9,
    `Answer: ${coinsEn(answer)}, ${used.join(' + ')}. Taking the largest coin first gives ${GREEDY.taken.join(' + ')} and is stuck with ${GREEDY.left} left`,
    `Ответ: ${coinsRu(answer)}, ${used.join(' + ')}. Если брать сначала самую крупную, выйдет ${GREEDY.taken.join(' + ')}, и остаток ${GREEDY.left} уже не оплатить`,
    { path },
  );
  return f;
}

// The drawing: the coins on top, the table dp under them, and arrows under the table from dp[a - c] to dp[a].
const CW = 24;
const GAP = 4;
const CH = 30;
const X0 = 48;
const COINS_Y = 8;
const DP_Y = 70;
const ARROW_Y = DP_Y + CH + 8;
const X = (k: number): number => X0 + k * (CW + GAP);

function render(view: View, lang: 'en' | 'ru'): string {
  let s = row(lang === 'ru' ? 'монеты' : 'coins', COINS.map((k): [number, CellState] => [k, k === view.coin ? 'cur' : 'new']), COINS_Y, { x0: 80 });
  const { cur } = view;
  const table = array({
    values: view.dp.map((v) => (v === null ? '' : num(v))),
    states: view.dp.map((_, k): CellState =>
      view.path.includes(k) ? 'done' : k === cur ? 'cur' : view.arrows.some(([x, kind]) => x === k && kind === 'alt') ? 'alt' : 'fr',
    ),
    y: DP_Y,
    w: CW,
    gap: GAP,
    h: CH,
    x0: X0,
  });
  s += text(8, DP_Y + CH / 2, 'dp', 'th', 'start') + table.svg;
  const mid = (k: number): number => X(k) + CW / 2;
  if (cur !== null)
    for (const [k, kind] of view.arrows) s += edge(mid(k), ARROW_Y, mid(cur) - 4, ARROW_Y, kind, { arrow: true, curve: 8 + (cur - k) * 4 });
  if (view.path.length > 1)
    for (let n = 1; n < view.path.length; n++) {
      const from = view.path[n] ?? 0;
      const to = view.path[n - 1] ?? 0;
      s += edge(mid(from), ARROW_Y, mid(to) - 4, ARROW_Y, 'alt', { arrow: true, curve: 8 + (to - from) * 4 });
    }
  return svg(ARROW_Y + 40, s, `${list(COINS)}, ${AMOUNT}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'coin-change',
  pattern: 'dp',
  titleRu: 'Размен монет',
  hook: T('dp[a] is the smallest dp[a − c] + 1 over all coins c, filled from 1 up: O(amount × coins).', 'dp[a] — наименьшее dp[a − c] + 1 по всем монетам c, считаем от 1 вверх, — O(amount × coins).'),
  retold: T(
    `You get coin values, as many coins of each as you like, and an amount. Pay the amount exactly with as few coins as possible, or return -1 if it cannot be done. Our example: coins ${list(COINS)}, amount ${AMOUNT} — ${coinsEn(BRUTE)}, 5 + 5.`,
    `Даны номиналы монет, каждой сколько угодно, и сумма. Нужно набрать ровно эту сумму как можно меньшим числом монет или вернуть -1, если это невозможно. Наш пример: монеты ${list(COINS)}, сумма ${AMOUNT} — ${coinsRu(BRUTE)}, 5 + 5.`,
  ),
  example: T(
    `coins ${list(COINS)}, amount ${AMOUNT}. Watch amount ${AMOUNT}: the largest coin 6 leads nowhere.`,
    `монеты ${list(COINS)}, сумма ${AMOUNT}. Смотрите на сумму ${AMOUNT}: самая крупная монета 6 никуда не ведёт.`,
  ),
  why: {
    en: [
      'Whatever coins pay a, one of them is paid last. If it is c, the rest pays a − c, and in the best case with dp[a − c] coins. So dp[a] is the smallest dp[a − c] + 1 over all coins.',
      '∞ keeps the amounts that cannot be paid out of the minimum: ∞ + 1 is still ∞. That is why the coin 6 gives nothing at 10 — the 4 left over is ∞ — and the largest coin is not always the right one.',
      'The amounts go up from 1, and a − c is always smaller than a, so every cell a cell reads is already final.',
    ],
    ru: [
      'Какими бы монетами ни платили a, одна из них идёт последней. Если это c, остальные платят a − c, в лучшем случае за dp[a − c] монет. Значит, dp[a] — наименьшее dp[a − c] + 1 по всем монетам.',
      '∞ не даёт суммам, которые не оплатить, попасть в минимум: ∞ + 1 — всё ещё ∞. Поэтому монета 6 на 10 ничего не даёт — остаток 4 равен ∞, — и самая крупная монета не всегда правильная.',
      'Суммы идут вверх от 1, а a − c всегда меньше a, так что всё, что читает клетка, уже посчитано окончательно.',
    ],
  },
  complexity: T(
    'Time O(amount × coins): every amount tries every coin once. Memory O(amount): one cell per amount from 0 up.',
    'Время O(сумма × монеты): каждая сумма один раз пробует каждую монету. Память O(сумма): по клетке на каждую сумму от 0.',
  ),
  code: [
    'function coinChange(coins, amount):',
    '    dp = array of size amount + 1, all ∞',
    '    dp[0] = 0  // nothing to pay',
    '    for a from 1 to amount:',
    '        for each c in coins:',
    '            if c <= a:',
    '                dp[a] = min(dp[a], dp[a - c] + 1)',
    '    if dp[amount] == ∞:',
    '        return -1',
    '    return dp[amount]',
  ],
  legend: [
    ['cur', T('this amount, this coin', 'эта сумма, эта монета')],
    ['fr', T('filled, ∞ if not payable', 'заполнено, ∞ — не оплатить')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('answer and its coins', 'ответ и его монеты')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'dp')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no dp in the last step' };
    const cells = shown.slice(1, -1).split(', ');
    const got = cells.at(-1) === '∞' ? -1 : Number(cells.at(-1));
    if (got !== BRUTE) return { ok: false, msg: `dp ${got}, brute force ${BRUTE}` };
    const { path } = last.view;
    const steps = path.slice(1).map((x, n) => (path[n] ?? 0) - x);
    const fine = path[0] === AMOUNT && path.at(-1) === 0 && steps.length === BRUTE && steps.every((x) => (COINS as readonly number[]).includes(x));
    return fine ? { ok: true } : { ok: false, msg: `drawn coins ${steps.join(' + ')}` };
  },
};

export default walkthrough;
