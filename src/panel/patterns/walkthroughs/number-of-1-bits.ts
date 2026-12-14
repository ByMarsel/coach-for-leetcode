// 191. Number of 1 Bits, on our own example and not the card's bit-by-bit loop: n & (n - 1) clears the lowest 1 in one go.
// 90 has 7 bits but only 4 ones, so the loop runs 4 times and never visits a 0.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const N = 90;
const BITS = N.toString(2).length;
const bin = (n: number): string => n.toString(2).padStart(BITS, '0');
const both = (n: number): string => `${n} = ${bin(n)}`;
// Position, counted from the left as drawn, of the lowest 1 of n.
const lowestOne = (n: number): number => BITS - 1 - Math.log2(n & -n);

const X0 = 80;
const CW = 28;
const GAP = 4;
const bitX = (k: number): number => X0 + k * (CW + GAP);

type View = {
  n: number;
  m: number | null;
  // The lowest 1 of n before this round's &: it is about to go, or (once cleared) just went.
  low: number | null;
  cleared: boolean;
  count: number;
  final: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let n = N;
  let m: number | null = null;
  let count: number | null = null;
  let low: number | null = null;
  let cleared = false;
  let final = false;
  const vars = (): [string, string][] => [
    ['n', both(n)],
    ['m', m === null ? show(null) : both(m)],
    ['count', show(count)],
  ];
  // The m row is drawn only within the round that computed it.
  let shown = false;
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { n, m: shown ? m : null, low, cleared, count: count ?? 0, final } });
  };

  count = 0;
  push(1, `n = ${both(N)}: ${BITS} bits. No ones counted yet`, `n = ${both(N)}: ${BITS} битов. Единиц пока не насчитали`);
  for (;;) {
    shown = false;
    low = null;
    cleared = false;
    if (n === 0) {
      push(2, `n = 0: no ones are left. The loop ran ${count} times for ${BITS} bits: the zeros were never visited`, `n = 0: единиц не осталось. Цикл прошёл ${count} раза на ${BITS} битов: нули мы ни разу не посещали`);
      break;
    }
    push(2, `n = ${n} is not 0: it still has a 1`, `n = ${n} не 0: в нём ещё есть 1`);
    m = n - 1;
    shown = true;
    low = lowestOne(n);
    const flipped = BITS - low;
    push(
      3,
      flipped === 1
        ? `n - 1 = ${bin(m)}: the lowest bit was the 1, so only it turns into 0`
        : flipped === 2
          ? `n - 1 = ${bin(m)}: the lowest 1 turns into 0, and the 0 under it turns into 1`
          : `n - 1 = ${bin(m)}: the lowest 1 turns into 0, and the ${flipped - 1} zeros under it turn into 1s`,
      flipped === 1
        ? `n - 1 = ${bin(m)}: младший бит и был единицей, только он становится 0`
        : flipped === 2
          ? `n - 1 = ${bin(m)}: младшая 1 становится 0, а 0 под ней — единицей`
          : `n - 1 = ${bin(m)}: младшая 1 становится 0, а ${flipped - 1} ${flipped - 1 < 5 ? 'нуля' : 'нулей'} под ней — единицами`,
    );
    const before = n;
    n = n & m;
    cleared = true;
    push(
      4,
      `n & m keeps only the bits that are 1 in both: ${bin(before)} & ${bin(m)} = ${bin(n)}. ${n ? 'The lowest 1 is gone, the bits above it stay' : 'That was the last 1'}`,
      `n & m оставляет только биты, равные 1 в обоих: ${bin(before)} & ${bin(m)} = ${bin(n)}. ${n ? 'Младшая 1 ушла, биты выше остались' : 'Это была последняя 1'}`,
    );
    count++;
    push(5, `One 1 cleared, so count it: count = ${count}`, `Сбросили одну 1 — считаем её: count = ${count}`);
  }
  final = true;
  push(6, `Return ${count}: ${N} has ${count} ones`, `Возвращаем ${count}: столько единиц в числе ${N}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'number-of-1-bits',
  pattern: 'bits',
  titleRu: 'Количество единичных битов',
  hook: T('n & (n - 1) clears the lowest 1, so the loop runs once per set bit: O(k).', 'n & (n - 1) гасит младшую единицу, и цикл идёт по разу на каждую единицу — O(k).'),
  retold: T(
    `You get a positive integer. Count how many of its bits are 1. Our example: n = ${both(N)} — the answer is 4.`,
    `Дано положительное целое число. Нужно посчитать, сколько его битов равны 1. Наш пример: n = ${both(N)} — ответ 4.`,
  ),
  example: T(
    `n = ${both(N)}. Each round clears the lowest 1 of n with n & (n - 1) and counts it.`,
    `n = ${both(N)}. Каждый раунд сбрасывает младшую 1 в n через n & (n - 1) и считает её.`,
  ),
  why: {
    en: [
      'Subtracting 1 borrows from the lowest 1: that 1 becomes 0, the zeros under it become 1s, and every bit above it stays the same. So n & (n - 1) is n with exactly its lowest 1 cleared.',
      'Each round clears one 1 and counts it, and the loop stops at 0, when no ones are left. So count ends equal to the number of ones.',
      `The loop runs once per 1, not once per bit: ${N} has ${BITS} bits, but the run takes 4 rounds. Reading the bits one by one would take ${BITS}, and 32 on LeetCode.`,
    ],
    ru: [
      'Вычитание 1 занимает у младшей 1: эта 1 становится 0, нули под ней — единицами, а все биты выше не меняются. Поэтому n & (n - 1) — это n, в котором сброшена ровно младшая 1.',
      'Каждый раунд сбрасывает одну 1 и считает её, а цикл кончается на 0, когда единиц не осталось. Значит, count в конце равен числу единиц.',
      `Цикл идёт по разу на каждую 1, а не на каждый бит: в ${N} ${BITS} битов, а раундов 4. Чтение по одному биту заняло бы ${BITS} шагов, а на LeetCode — 32.`,
    ],
  },
  complexity: T(
    'Time O(k), where k is the number of ones: one round per 1, at most 32 on LeetCode. Memory O(1): two numbers and the count.',
    'Время O(k), где k — число единиц: по раунду на каждую 1, на LeetCode не больше 32. Память O(1): два числа и счётчик.',
  ),
  code: [
    'function hammingWeight(n):',
    '    count = 0',
    '    while n != 0:',
    '        m = n - 1',
    '        n = n & m  // clears the lowest 1',
    '        count = count + 1',
    '    return count',
  ],
  legend: [
    ['fr', T('a 1 bit', 'бит 1')],
    ['new', T('a 0 bit', 'бит 0')],
    ['cur', T('the lowest 1 of n', 'младшая 1 в n')],
    ['alt', T('a bit that n - 1 flipped', 'бит, который перевернуло n - 1')],
    ['out', T('the 1 that & just cleared', '1, которую только что сбросило &')],
    ['done', T('a counted one', 'посчитанная единица')],
  ],
  frames,
  render(view, lang) {
    const right = bitX(BITS) + 2;
    let s = text(8, 23, 'n', 'th', 'start') + text(right, 23, `= ${view.n}`, 't', 'start');
    [...bin(view.n)].forEach((b, k) => {
      const st: CellState =
        view.low === k ? (view.cleared ? 'out' : 'cur') : b === '1' ? (view.final ? 'done' : 'fr') : 'new';
      s += cell(bitX(k), 8, CW, 30, st, b);
    });
    s += text(8, 54, 'm', 'th', 'start') + text(8, 70, 'n - 1', 'ts', 'start');
    if (view.m === null) s += text(X0, 61, '—', 'ts', 'start');
    else {
      s += text(right, 61, `= ${view.m}`, 't', 'start');
      [...bin(view.m)].forEach((b, k) => {
        const st: CellState = view.low !== null && k >= view.low ? 'alt' : b === '1' ? 'fr' : 'new';
        s += cell(bitX(k), 46, CW, 30, st, b);
      });
    }
    s += text(8, 107, 'count', 'th', 'start') + text(8, 123, lang === 'ru' ? 'найдено' : 'found', 'ts', 'start');
    for (let k = 0; k < view.count; k++) s += cell(bitX(k), 100, CW, 30, 'done', 1);
    s += text(view.count ? bitX(view.count) + 2 : X0, 115, view.count ? `= ${view.count}` : '—', view.count ? 't' : 'ts', 'start');
    return svg(140, s, `n = ${both(N)}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'count')?.[1]);
    const want = [...N.toString(2)].filter((b) => b === '1').length;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
