// 172. Factorial Trailing Zeroes, on our own example: 30! ends in 7 zeros, not 6. Every multiple of 5 up to 30 gives one 5,
// and 25 = 5 × 5 gives a second one: the loop counts them as 30 / 5 = 6 and then 6 / 5 = 1.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const N = 30;
const COLS = 10;

// The power of 5 in k: how many 5s k adds to the product 1 × 2 × … × N.
const fives = (k: number): number => {
  let c = 0;
  for (let m = k; m % 5 === 0 && m > 0; m /= 5) c++;
  return c;
};

// level: the power of 5 being counted (1 for 5, 2 for 25), 0 before and after the loop; final: the count is complete.
type View = { level: number; done: number; final: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let n: number | null = N;
  let count: number | null = null;
  let level = 0;
  let done = 0;
  let final = false;
  const vars = (): [string, string][] => [['n', show(n)], ['count', show(count)]];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { level, done, final } });
  };

  count = 0;
  push(
    1,
    `Each 0 at the end of ${N}! is a factor 10 = 2 × 5. Factors 2 are plenty, so count the factors 5`,
    `Каждый 0 в конце ${N}! — это множитель 10 = 2 × 5. Двоек с избытком, поэтому считаем пятёрки`,
  );
  let power = 1;
  for (;;) {
    if (!(n >= 5)) {
      level = 0;
      push(2, `n = ${n} < 5: no number up to ${N} is a multiple of ${power * 5}`, `n = ${n} < 5: среди чисел до ${N} нет кратных ${power * 5}`);
      break;
    }
    power *= 5;
    level++;
    push(
      2,
      `n = ${n} ≥ 5: some numbers up to ${N} are multiples of ${power}`,
      `n = ${n} ≥ 5: среди чисел до ${N} есть кратные ${power}`,
    );
    const prev: number = n;
    n = Math.floor(n / 5);
    const list = Array.from({ length: n }, (_, k) => (k + 1) * power);
    const same = power > 5 ? `, as ${N} / ${power}` : '';
    const sameRu = power > 5 ? `, как и ${N} / ${power}` : '';
    push(
      3,
      `${prev} / 5 = ${n}${same}: that many multiples of ${power} up to ${N}, ${list.join(', ')}`,
      `${prev} / 5 = ${n}${sameRu}: столько чисел до ${N} кратны ${power} — ${list.join(', ')}`,
    );
    const before = count;
    count += n;
    done = level;
    push(
      4,
      level === 1
        ? `Each of them gives one 5: count = ${before} + ${n} = ${count}`
        : `Each of them has one more 5 on top of the one already counted: count = ${before} + ${n} = ${count}`,
      level === 1
        ? `Каждое даёт по одной пятёрке: count = ${before} + ${n} = ${count}`
        : `В каждом есть ещё одна пятёрка сверх уже посчитанной: count = ${before} + ${n} = ${count}`,
    );
  }
  final = true;
  push(5, `${N}! ends in ${count} zeros`, `${N}! кончается на ${count} нулей`);
  return f;
}

const CW = 30;
const GAP = 4;
const X0 = (360 - COLS * CW - (COLS - 1) * GAP) / 2;

const walkthrough: Walkthrough<View> = {
  slug: 'factorial-trailing-zeroes',
  pattern: 'divisors',
  label: T('Factors of 5', 'Множители 5'),
  titleRu: 'Нули в конце факториала',
  hook: T(
    'Each end zero is a 2 × 5 and 2s are plenty, so count the 5s: n / 5 + n / 25 + …, O(log n).',
    'Каждый нуль в конце — это 2 × 5, двоек с избытком, считаем пятёрки: n / 5 + n / 25 + …, O(log n).',
  ),
  retold: T(
    `You get an integer n. Return how many zeros the number n! = 1 × 2 × … × n ends in, without computing n! itself; the follow-up asks for logarithmic time. Our example: n = ${N} — the answer is 7.`,
    `Дано целое n. Нужно вернуть, сколькими нулями кончается число n! = 1 × 2 × … × n, не вычисляя сам n!; дополнительно просят логарифмическое время. Наш пример: n = ${N} — ответ 7.`,
  ),
  example: T(
    `n = ${N}. The numbers 1…${N}: under each, the 5s it puts into ${N}! as they are counted.`,
    `n = ${N}. Числа 1…${N}: под каждым — пятёрки, которые оно вносит в ${N}!, по мере подсчёта.`,
  ),
  why: {
    en: [
      'A zero at the end is a factor 10 = 2 × 5, so their number is the smaller of the counts of 2s and 5s in the product. Every other number is even, so 2s are always more, and the answer is the number of 5s.',
      `Multiples of 5 give one 5 each, multiples of 25 one more, of 125 one more again: the count is n / 5 + n / 25 + n / 125 + …, rounded down. In our example 25 = 5 × 5 is why the answer is 7, not ${N} / 5 = 6.`,
      'Dividing n by 5 again and again gives exactly those terms: floor(floor(n / 5) / 5) = floor(n / 25). n! itself is never computed: 30! already has 33 digits.',
    ],
    ru: [
      'Нуль в конце — это множитель 10 = 2 × 5, поэтому нулей столько, сколько меньше из двух чисел: двоек и пятёрок в произведении. Каждое второе число чётное, двоек всегда больше, и ответ — число пятёрок.',
      `Кратные 5 дают по одной пятёрке, кратные 25 — ещё по одной, кратные 125 — ещё: всего n / 5 + n / 25 + n / 125 + … с округлением вниз. В нашем примере из-за 25 = 5 × 5 ответ 7, а не ${N} / 5 = 6.`,
      'Деление n на 5 раз за разом даёт ровно эти слагаемые: floor(floor(n / 5) / 5) = floor(n / 25). Сам n! не вычисляем: в 30! уже 33 цифры.',
    ],
  },
  complexity: T(
    'Time O(log n): n shrinks five times on every step. Memory O(1): two numbers.',
    'Время O(log n): n уменьшается в пять раз на каждом шаге. Память O(1): два числа.',
  ),
  code: [
    'function trailingZeroes(n):',
    '    count = 0',
    '    while n >= 5:',
    '        n = floor(n / 5)',
    '        count = count + n',
    '    return count',
  ],
  legend: [
    ['fr', T('no factor 5', 'без множителя 5')],
    ['cur', T('a multiple of the power of 5 being counted', 'кратное степени 5, которую сейчас считаем')],
    ['alt', T('its 5s already counted', 'его пятёрки уже посчитаны')],
    ['done', T('a 5 in the answer', 'пятёрка в ответе')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    const ROW = CW + 16;
    for (let k = 1; k <= N; k++) {
      const x = X0 + ((k - 1) % COLS) * (CW + GAP);
      const y = 6 + Math.floor((k - 1) / COLS) * ROW;
      const own = fives(k);
      const counting = view.level > 0 && own >= view.level;
      const st: CellState = own === 0 ? 'fr' : view.final ? 'done' : counting ? 'cur' : view.done > 0 ? 'alt' : 'fr';
      s += cell(x, y, CW, CW, st, k);
      // One dot per 5 counted so far.
      const shown = Math.min(own, view.final ? own : view.done);
      for (let d = 0; d < shown; d++) s += cell(x + CW / 2 - shown * 4 + d * 8 + 1, y + CW + 3, 6, 6, view.final ? 'done' : 'alt');
    }
    const y = 6 + Math.ceil(N / COLS) * ROW + 12;
    const counted = Array.from({ length: N }, (_, k) => Math.min(fives(k + 1), view.final ? 9 : view.done)).reduce((a, b) => a + b, 0);
    s += text(180, y, lang === 'ru' ? `пятёрок: ${counted}` : `fives: ${counted}`, 'th');
    return svg(y + 14, s, `${N}!`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'count')?.[1]);
    // Brute force: the 5s and 2s in the product, the smaller count is the number of 10s.
    let five = 0;
    let two = 0;
    for (let k = 1; k <= N; k++) {
      five += fives(k);
      for (let m = k; m % 2 === 0; m /= 2) two++;
    }
    const want = Math.min(five, two);
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
