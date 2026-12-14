import { T, svg, cell, row, text, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import carry from './digits-carry.ts';

const N = 4071;
const digitsOf = (n: number): number[] => (n === 0 ? [] : [...String(n)].map(Number));

// n: what is left of the number; d: the digit just taken off it; r: the number built so far; at: the step's place.
type View = { n: number; d: number | null; r: number; at: 'start' | 'take' | 'put' | 'drop' | 'end'; dropped: number };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let n: number | null = null;
  let r: number | null = null;
  let d: number | null = null;
  let dropped = 0;
  const vars = (): [string, string][] => [['n', show(n)], ['d', show(d)], ['r', show(r)]];
  const push = (line: number, at: View['at'], en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { n: n ?? 0, d, r: r ?? 0, at, dropped } });
  };

  n = N;
  r = 0;
  push(1, 'start', `r starts at 0: no digit has been moved yet`, `r начинается с 0: ни одну цифру ещё не переставили`);
  for (;;) {
    if (n === 0) {
      d = null;
      push(2, 'end', 'n = 0: every digit has been taken, the loop ends', 'n = 0: все цифры забрали, цикл закончен');
      break;
    }
    push(2, 'start', `n = ${n} > 0: digits are left`, `n = ${n} > 0: цифры ещё есть`);
    d = n % 10;
    push(3, 'take', `n % 10 is the last digit of n: d = ${d}`, `n % 10 — последняя цифра n: d = ${d}`);
    const before = r;
    r = r * 10 + d;
    push(
      4,
      'put',
      `r × 10 makes room on the right, + d puts the digit there: ${before} × 10 + ${d} = ${r}`,
      `r × 10 освобождает место справа, + d ставит туда цифру: ${before} × 10 + ${d} = ${r}`,
    );
    n = Math.floor(n / 10);
    dropped++;
    push(5, 'drop', `Dividing by 10 drops the last digit: n = ${n}`, `Деление на 10 убирает последнюю цифру: n = ${n}`);
  }
  push(6, 'end', `Return ${r}: the digits of ${N} the other way round`, `Возвращаем ${r}: цифры ${N} в обратном порядке`);
  return f;
}

const X0 = 80;
const CW = 30;
const GAP = 6;
const LEN = String(N).length;

const pattern: Pattern<View> = {
  id: 'digits',
  group: 'math',
  order: 1,
  name: T('Digits of a number', 'Цифры числа'),
  short: T('When a number is taken apart digit by digit', 'Когда число разбирают по цифрам'),
  label: T('% 10 and / 10', '% 10 и / 10'),
  variants: [carry],
  example: T(
    `turn ${N} around using arithmetic only, without turning it into a string. Answer: ${Number([...String(N)].reverse().join(''))}.`,
    `разверни число ${N} одной арифметикой, не превращая его в строку. Ответ: ${Number([...String(N)].reverse().join(''))}.`,
  ),
  recognise: T(
    'reversing a number, palindrome numbers, the sum or product of digits, adding numbers written as arrays or strings, "without converting to a string".',
    'развернуть число, число-палиндром, сумма или произведение цифр, сложение чисел, записанных массивом или строкой, «без перевода в строку».',
  ),
  idea: T(
    'The remainder of division by 10 is the last digit, and division by 10 drops it. So a number can be read digit by digit from the end, and a new one built by putting digits on its right, with no string at all.',
    'Остаток от деления на 10 — это последняя цифра, а деление на 10 её отбрасывает. Так число читается по цифре с конца, а новое собирается, приписывая цифры справа, без всяких строк.',
  ),
  how: {
    en: [
      'Take the last digit with n % 10 and drop it with n / 10, rounded down, until n is 0.',
      'Build a number from digits with r = r × 10 + d: the digit goes on the right.',
      'In another base it is the same with that base: % 2 and / 2 for bits. Spreadsheet columns have digits 1 to 26 and no zero, so take (n − 1) % 26 for the letter and (n − 1) / 26 for the rest.',
      'Check 0, numbers ending in 0, negative numbers and overflow past 32 bits.',
    ],
    ru: [
      'Бери последнюю цифру через n % 10 и отбрасывай её через n / 10 с округлением вниз, пока n не станет 0.',
      'Собирай число из цифр через r = r × 10 + d: цифра встаёт справа.',
      'В другой системе счисления то же самое с её основанием: % 2 и / 2 для битов. У столбцов таблицы цифры от 1 до 26 и нет нуля, поэтому буква — (n − 1) % 26, а остаток числа — (n − 1) / 26.',
      'Проверь 0, числа с нулём на конце, отрицательные и переполнение за 32 бита.',
    ],
  },
  code: [
    'function reverse(n):',
    '    r = 0',
    '    while n > 0:',
    '        d = n % 10',
    '        r = r * 10 + d',
    '        n = floor(n / 10)',
    '    return r',
  ],
  legend: [
    ['fr', T('a digit still in n', 'цифра, которая ещё в n')],
    ['cur', T('the last digit, being moved', 'последняя цифра, которую переносим')],
    ['out', T('a digit already taken', 'цифра, которую уже забрали')],
    ['done', T('a digit in r', 'цифра в r')],
  ],
  frames,
  render(view, lang) {
    const value = (v: number, y: number): string => text(X0 + LEN * (CW + GAP) + 4, y + 15, `= ${v}`, 't', 'start');
    const left = digitsOf(view.n);
    // n keeps its place: the digits already taken stay as faded cells on the right.
    const nCells: [unknown, CellState][] = [
      ...left.map((v, k): [unknown, CellState] => [v, k === left.length - 1 && (view.at === 'take' || view.at === 'put') ? 'cur' : 'fr']),
      ...[...String(N)].slice(LEN - view.dropped).map((v): [unknown, CellState] => [v, 'out']),
    ];
    let s = row('n', nCells, 8, { x0: X0, w: CW, gap: GAP });
    s += value(view.n, 8);
    s += row('d', view.d === null ? [] : [[view.d, 'cur']], 54, { x0: X0, w: CW, gap: GAP, sub: '% 10' });
    const rDigits = view.r === 0 ? [] : digitsOf(view.r);
    s += row(
      'r',
      rDigits.map((v, k): [unknown, CellState] => [v, k === rDigits.length - 1 && view.at === 'put' ? 'cur' : 'done']),
      100,
      { x0: X0, w: CW, gap: GAP, sub: lang === 'ru' ? 'новое' : 'new' },
    );
    s += value(view.r, 100);
    return svg(140, s);
  },
  uses: [
    {
      name: T('Check digits', 'Контрольные цифры'),
      text: T(
        'A bank card number ends in a check digit (the Luhn algorithm): the payment form adds up the digits one by one and catches a mistyped number before it is sent.',
        'Номер банковской карты кончается контрольной цифрой (алгоритм Луна): форма оплаты складывает цифры по одной и ловит опечатку ещё до отправки.',
      ),
    },
    {
      name: T('Printing numbers', 'Вывод чисел'),
      text: T(
        'printf and every toString of an integer take the digits off with % 10 and / 10, from the last one, and then write them in reverse.',
        'printf и любой toString целого числа снимают цифры через % 10 и / 10, начиная с последней, а потом пишут их в обратном порядке.',
      ),
    },
    {
      name: T('Big numbers', 'Длинная арифметика'),
      text: T(
        'Python ints and Java BigInteger keep a long number as an array of digits in a large base and add them column by column with a carry, as on paper.',
        'int в Python и BigInteger в Java хранят длинное число массивом цифр в большой системе счисления и складывают их столбиком с переносом, как на бумаге.',
      ),
    },
  ],
  thumb() {
    // The group's math key (MAR-295, owner's pick): an integral sign over the bars it adds up, the last one in the group colour.
    let s = '<path d="M14 3.5 C11.5 2 9.5 3 9.5 7 V25 C9.5 29 7.5 30 4.5 28.5"/>';
    [8, 12, 17, 23].forEach((h, k) => (s += cell(18 + k * 7.3, 30 - h, 5.6, h, k === 3 ? 'cur' : 'new')));
    return `<svg viewBox="0 0 48 32">${s}</svg>`;
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'r')?.[1]);
    const want = Number([...String(N)].reverse().join(''));
    return last.line === 6 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default pattern;
