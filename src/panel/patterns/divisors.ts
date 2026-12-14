import { T, svg, cell, text, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import sieve from './divisors-sieve.ts';

const A = 21;
const B = 15;

// a and b of the step; split: a laid out in pieces of b, with the remainder at its end.
type View = { a: number; b: number; split: boolean; final: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let a = A;
  let b = B;
  const vars = (): [string, string][] => [['a', show(a)], ['b', show(b)]];
  const push = (line: number, split: boolean, final: boolean, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { a, b, split, final } });
  };

  push(0, false, false, `Find the largest number that divides both ${A} and ${B}`, `Ищем наибольшее число, на которое делятся и ${A}, и ${B}`);
  for (;;) {
    if (b === 0) {
      push(1, false, false, 'b = 0: nothing is left over, the loop ends', 'b = 0: остатка нет, цикл закончен');
      break;
    }
    push(
      1,
      true,
      false,
      `${a} = ${Math.floor(a / b)} × ${b} + ${a % b}. A number that divides ${a} and ${b} also divides the remainder ${a % b}`,
      `${a} = ${Math.floor(a / b)} × ${b} + ${a % b}. Число, которое делит ${a} и ${b}, делит и остаток ${a % b}`,
    );
    const r = a % b;
    const was = [a, b];
    a = b;
    b = r;
    push(
      2,
      false,
      false,
      `So gcd(${was[0]}, ${was[1]}) = gcd(${a}, ${b}): the same answer from smaller numbers`,
      `Значит, НОД(${was[0]}, ${was[1]}) = НОД(${a}, ${b}): тот же ответ на меньших числах`,
    );
  }
  push(3, false, true, `gcd(${A}, ${B}) = ${a}: pieces of ${a} fill both numbers exactly`, `НОД(${A}, ${B}) = ${a}: отрезки по ${a} ровно укладываются в оба числа`);
  return f;
}

const X0 = 34;
// Pixels per unit: the numbers keep one scale, so the pair visibly shrinks.
const U = 13;
const GAP = 3;

// A number drawn as a bar of its length, cut into pieces: [length, state].
const bar = (pieces: [number, CellState][], y: number): string => {
  let s = '';
  let x = X0;
  for (const [len, st] of pieces) {
    if (!len) continue;
    s += cell(x, y, len * U - GAP, 30, st, len);
    x += len * U;
  }
  return s;
};

const pattern: Pattern<View> = {
  id: 'divisors',
  group: 'math',
  order: 3,
  name: T('Divisors and primes', 'Делители и простые числа'),
  short: T('When the answer is in what divides what', 'Когда ответ в том, что на что делится'),
  label: T('GCD', 'НОД'),
  variants: [sieve],
  example: T(
    `what is the largest number that divides both ${A} and ${B}? Answer: 3.`,
    `какое наибольшее число делит и ${A}, и ${B}? Ответ: 3.`,
  ),
  recognise: T(
    'a common divisor or multiple, simplifying a fraction or a slope, primes up to n, trailing zeros, numbers made of given factors, "divides evenly".',
    'общий делитель или кратное, сократить дробь или наклон, простые числа до n, нули в конце, числа только из заданных множителей, «делится нацело».',
  ),
  idea: T(
    'A number that divides two others also divides their difference, and so the remainder of one by the other. So the greatest common divisor can be found by swapping a pair for a smaller one again and again, in a few steps even for huge numbers.',
    'Число, которое делит два других, делит и их разность, а значит, остаток от деления одного на другое. Поэтому наибольший общий делитель ищется заменой пары на меньшую снова и снова, за несколько шагов даже для огромных чисел.',
  ),
  how: {
    en: [
      'gcd(a, b): replace the pair with (b, a % b) until b is 0; a is the answer.',
      'The least common multiple is a / gcd(a, b) × b; divide first so it does not overflow.',
      'To compare fractions or slopes, divide both parts by the gcd of their absolute values, give opposite directions the same sign (say, the first part positive) and use the pair as a key.',
      'To count a factor, such as the 5s that give the zeros at the end of n!, keep dividing by it.',
    ],
    ru: [
      'НОД(a, b): заменяй пару на (b, a % b), пока b не станет 0; ответ — a.',
      'Наименьшее общее кратное — a / НОД(a, b) × b; дели первым, чтобы не было переполнения.',
      'Чтобы сравнивать дроби или наклоны, дели обе части на НОД их модулей, приводи противоположные направления к одному знаку (скажем, первая часть положительна) и используй пару как ключ.',
      'Чтобы посчитать множитель, например пятёрки, дающие нули в конце n!, дели на него, пока делится.',
    ],
  },
  code: ['function gcd(a, b):', '    while b > 0:', '        a, b = b, a % b', '    return a'],
  legend: [
    ['fr', T('a', 'a')],
    ['alt', T('b, and the pieces of b that fit in a', 'b и отрезки длины b, которые укладываются в a')],
    ['cur', T('the remainder a % b', 'остаток a % b')],
    ['done', T('the greatest common divisor', 'наибольший общий делитель')],
  ],
  frames,
  render(view, lang) {
    const { a, b, split, final } = view;
    const fits = b ? Math.floor(a / b) * b : a;
    // While a is split, its pieces of b alternate so they can be counted; the remainder after them is blue.
    const q = b ? Math.floor(a / b) : 0;
    // While a is split, it is cut into pieces of b (orange, then white, so they can be counted) and the remainder (blue).
    const aPieces: [number, CellState][] = final
      ? [[a, 'done']]
      : split && b
        ? [...Array.from({ length: q }, (_, k): [number, CellState] => [b, k % 2 === 0 ? 'alt' : 'fr']), [a % b, 'cur']]
        : [[a, 'fr']];
    let s = text(8, 23, 'a', 'th', 'start') + bar(aPieces, 8);
    s += text(8, 69, 'b', 'th', 'start');
    s += b ? bar([[b, final ? 'new' : 'alt']], 54) : text(X0, 69, '0', 't', 'start');
    if (split && b) {
      const rem = a % b;
      s += text(
        8,
        108,
        lang === 'ru' ? `${a} = ${Math.floor(a / b)} × ${b} + ${rem}: остаток ${rem} — новое b` : `${a} = ${Math.floor(a / b)} × ${b} + ${rem}: the remainder ${rem} is the new b`,
        'ts',
        'start',
      );
    }
    if (final) s += text(8, 108, lang === 'ru' ? `НОД = ${a}` : `gcd = ${a}`, 'th', 'start');
    return svg(122, s);
  },
  uses: [
    {
      name: T('RSA keys', 'Ключи RSA'),
      text: T(
        'To make a key pair, RSA picks an exponent whose gcd with a number built from two large primes is 1, and finds the secret key with the extended Euclid algorithm.',
        'Чтобы сделать пару ключей, RSA выбирает показатель, чей НОД с числом из двух больших простых равен 1, и находит секретный ключ расширенным алгоритмом Евклида.',
      ),
    },
    {
      name: T('Aspect ratio', 'Соотношение сторон'),
      text: T(
        'A video editor turns 1920 × 1080 into 16:9 by dividing both sides by their gcd, 120.',
        'Видеоредактор превращает 1920 × 1080 в 16:9, деля обе стороны на их НОД, 120.',
      ),
    },
    {
      name: T('Fractions', 'Дроби'),
      text: T(
        'Python’s fractions.Fraction keeps every fraction reduced: after each operation it divides the top and the bottom by their gcd.',
        'fractions.Fraction в Python держит каждую дробь сокращённой: после каждой операции делит числитель и знаменатель на их НОД.',
      ),
    },
  ],
  thumb() {
    // The sieve (MAR-295 review): 2 to 11, the multiples of 2 and 3 struck out and faded, 3 (in the group colour) striking its own.
    let s = '';
    for (let k = 0; k < 10; k++) {
      const n = k + 2;
      const [x, y] = [1.2 + (k % 5) * 9.3, 5 + Math.floor(k / 5) * 12];
      if ([2, 3].some((d) => n !== d && n % d === 0)) s += `<g class="st-out">${cell(x, y, 8.4, 9.5, 'new')}<path d="M${x + 1.5} ${y + 8} L${x + 6.9} ${y + 1.5}"/></g>`;
      else s += cell(x, y, 8.4, 9.5, n === 3 ? 'cur' : 'done');
    }
    return `<svg viewBox="0 0 48 32">${s}</svg>`;
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'a')?.[1]);
    let want = 1;
    for (let d = 1; d <= Math.min(A, B); d++) if (A % d === 0 && B % d === 0) want = d;
    return last.line === 3 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default pattern;
