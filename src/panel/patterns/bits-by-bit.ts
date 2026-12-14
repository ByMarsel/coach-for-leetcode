import { T, svg, row, text, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const N = 45;
const BITS = N.toString(2).length;
const bin = (n: number): string => n.toString(2).padStart(BITS, '0');
const both = (n: number): string => `${n} = ${bin(n)}`;

// shifts: how many times n has moved right, so the zeros that came in from the left can be faded.
type View = { n: number; shifts: number; low: number | null; ones: number };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let n: number | null = null;
  let count: number | null = null;
  let shifts = 0;
  let low: number | null = null;
  const vars = (): [string, string][] => [['n', n === null ? show(null) : both(n)], ['count', show(count)]];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { n: n ?? 0, shifts, low, ones: count ?? 0 } });
  };

  n = N;
  count = 0;
  push(1, `n = ${both(N)}. No ones counted yet`, `n = ${both(N)}. Единиц пока не насчитали`);
  for (;;) {
    low = null;
    if (n === 0) {
      push(2, 'n = 0: no ones are left, the loop ends', 'n = 0: единиц больше нет, цикл закончен');
      break;
    }
    push(2, `n = ${n} > 0: some 1 bits are still left`, `n = ${n} > 0: ещё остались биты 1`);
    low = n & 1;
    if (low === 1) {
      push(3, `n & 1 keeps only the lowest bit: it is 1`, `n & 1 оставляет только младший бит: он равен 1`);
      count++;
      push(4, `Count it: count = ${count}`, `Считаем его: count = ${count}`);
    } else push(3, `n & 1 keeps only the lowest bit: it is 0, nothing to count`, `n & 1 оставляет только младший бит: он равен 0, считать нечего`);
    const before = n;
    n = n >> 1;
    shifts++;
    low = null;
    push(
      5,
      `Shift right: the lowest bit drops off, a 0 comes in from the left. ${bin(before)} → ${bin(n)}`,
      `Сдвиг вправо: младший бит уходит, слева приходит 0. ${bin(before)} → ${bin(n)}`,
    );
  }
  push(6, `Return ${count}: ${N} has ${count} ones`, `Возвращаем ${count}: столько единиц в числе ${N}`);
  return f;
}

const X0 = 80;
const CW = 30;
const GAP = 6;

const variant: Variant<View> = {
  id: 'by-bit',
  label: T('Bit by bit', 'По битам'),
  example: T(
    `how many 1s are there in the binary form of ${N} = ${N.toString(2)}? Answer: 4.`,
    `сколько единиц в двоичной записи числа ${N} = ${N.toString(2)}? Ответ: 4.`,
  ),
  idea: T(
    'The same, but take the number apart one bit at a time: look at the lowest bit, then shift the number so the next bit takes its place. Use it when something must be done with every bit, like counting the ones.',
    'То же, но разбираем число по одному биту: смотрим на младший бит и сдвигаем число, чтобы на его место пришёл следующий. Подходит, когда нужно что-то сделать с каждым битом, например посчитать единицы.',
  ),
  how: {
    en: [
      'Read the lowest bit with n & 1 and move to the next one with n >> 1.',
      'Do the work for each bit: count it, copy it into the answer, compare it with another number.',
      'n & (n - 1) clears the lowest 1 bit: loop on it to visit only the ones, or test a power of two with n & (n - 1) == 0.',
      'When every number appears three times but one, count the ones in each of the 32 positions; the positions whose count is not a multiple of 3 are the bits of the answer.',
    ],
    ru: [
      'Читай младший бит через n & 1 и переходи к следующему через n >> 1.',
      'Сделай нужное с каждым битом: посчитай, перенеси в ответ, сравни с битом другого числа.',
      'n & (n - 1) сбрасывает младшую единицу: крути цикл по нему, чтобы пройти только по единицам, или проверяй степень двойки через n & (n - 1) == 0.',
      'Если все числа встречаются по три раза, кроме одного, посчитай единицы в каждой из 32 позиций: позиции, где счёт не делится на 3, — это биты ответа.',
    ],
  },
  code: [
    'function countOnes(n):',
    '    count = 0',
    '    while n > 0:',
    '        if n & 1 == 1:',
    '            count = count + 1',
    '        n = n >> 1',
    '    return count',
  ],
  legend: [
    ['fr', T('a 1 bit of n', 'бит 1 в n')],
    ['new', T('a 0 bit', 'бит 0')],
    ['out', T('a 0 that came in from the left', '0, пришедший слева')],
    ['cur', T('the lowest bit being read', 'читаемый младший бит')],
    ['alt', T('the mask 1', 'маска 1')],
    ['done', T('a counted one', 'посчитанная единица')],
  ],
  frames,
  render(view, lang) {
    const value = (v: number, y: number): string => text(X0 + BITS * (CW + GAP) + 4, y + 15, `= ${v}`, 't', 'start');
    const nBits = [...bin(view.n)].map((b, k): [string, CellState] => [
      b,
      k === BITS - 1 && view.low !== null ? 'cur' : k < view.shifts ? 'out' : b === '1' ? 'fr' : 'new',
    ]);
    let s = row('n', nBits, 8, { x0: X0, w: CW, gap: GAP });
    s += value(view.n, 8);
    const mask = [...bin(1)].map((b): [string, CellState] => [b, b === '1' ? 'alt' : 'new']);
    s += row('1', mask, 46, { x0: X0, w: CW, gap: GAP });
    s += value(1, 46);
    const and = view.low === null ? [] : [...bin(view.low)].map((b, k): [string, CellState] => [b, k === BITS - 1 ? 'cur' : 'new']);
    s += row('n & 1', and, 84, { x0: X0, w: CW, gap: GAP });
    if (view.low !== null) s += value(view.low, 84);
    const ones = Array.from({ length: view.ones }, (): [string, CellState] => ['1', 'done']);
    s += row('count', ones, 130, { x0: X0, w: CW, gap: GAP, sub: lang === 'ru' ? 'найдено' : 'found' });
    s += value(view.ones, 130);
    return svg(168, s);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'count')?.[1]);
    const want = [...N.toString(2)].filter((b) => b === '1').length;
    return last.line === 6 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default variant;
