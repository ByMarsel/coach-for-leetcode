import { T, svg, cell, row, text, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';

const X = 3;
const N = 13;
const BITS = N.toString(2).length;
const bin = (n: number): string => n.toString(2).padStart(BITS, '0');
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number): string => [...String(n)].map((c) => SUP[Number(c)]).join('');
const pow = (e: number): string => `${X}${sup(e)}`;

// k: how many bits of n have been read; taken: the exponents multiplied into the result; read: the step reads the low bit.
type View = { k: number; taken: number[]; read: boolean; took: boolean; final: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let x: number | null = null;
  let n: number | null = null;
  let result: number | null = null;
  let k = 0;
  const taken: number[] = [];
  let read = false;
  let took = false;
  let final = false;
  const vars = (): [string, string][] => [
    ['x', x === null ? show(null) : `${x} = ${pow(2 ** k)}`],
    ['n', n === null ? show(null) : `${n} = ${n.toString(2)}`],
    ['result', show(result)],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { k, taken: [...taken], read, took, final } });
  };

  x = X;
  n = N;
  result = 1;
  push(1, `${N} = ${N.toString(2)} in binary, so ${pow(N)} = ${pow(8)} × ${pow(4)} × ${pow(1)}. Start with result = 1`, `${N} = ${N.toString(2)} в двоичной записи, поэтому ${pow(N)} = ${pow(8)} × ${pow(4)} × ${pow(1)}. Начинаем с result = 1`);
  for (;;) {
    read = false;
    took = false;
    if (n === 0) {
      push(2, 'n = 0: every bit has been read', 'n = 0: все биты прочитаны');
      break;
    }
    push(2, `n = ${n} > 0: bits are left`, `n = ${n} > 0: биты ещё есть`);
    read = true;
    if ((n & 1) === 1) {
      push(3, `The lowest bit of n is 1: ${pow(2 ** k)} is part of the answer`, `Младший бит n равен 1: ${pow(2 ** k)} входит в ответ`);
      result *= x;
      taken.push(2 ** k);
      took = true;
      push(4, `result = result × ${pow(2 ** k)} = ${result}`, `result = result × ${pow(2 ** k)} = ${result}`);
    } else push(3, `The lowest bit of n is 0: ${pow(2 ** k)} is not needed`, `Младший бит n равен 0: ${pow(2 ** k)} не нужно`);
    read = false;
    took = false;
    x *= x;
    k++;
    push(5, `Square x: ${pow(2 ** (k - 1))} × ${pow(2 ** (k - 1))} = ${pow(2 ** k)} = ${x}`, `Возводим x в квадрат: ${pow(2 ** (k - 1))} × ${pow(2 ** (k - 1))} = ${pow(2 ** k)} = ${x}`);
    n = n >> 1;
    push(6, `Shift n right to bring up its next bit: n = ${n}`, `Сдвигаем n вправо, чтобы подошёл следующий бит: n = ${n}`);
  }
  final = true;
  push(7, `Return ${result} = ${pow(N)}: ${taken.length + BITS} multiplications in the loop instead of ${N - 1}`, `Возвращаем ${result} = ${pow(N)}: ${taken.length + BITS} умножений в цикле вместо ${N - 1}`);
  return f;
}

const X0 = 104;
const CW = 44;
const GAP = 6;
// Columns run from the highest bit on the left to the lowest on the right, like the binary form of n.
const col = (bit: number): number => X0 + (BITS - 1 - bit) * (CW + GAP);

const pattern: Pattern<View> = {
  id: 'fast-power',
  group: 'math',
  order: 4,
  name: T('Fast power', 'Быстрое возведение в степень'),
  short: T('x to the power n in log n multiplications', 'x в степени n за log n умножений'),
  example: T(`work out ${X} to the power ${N} with as few multiplications as possible. Answer: ${X ** N}.`, `вычисли ${X} в степени ${N} как можно меньшим числом умножений. Ответ: ${X ** N}.`),
  recognise: T(
    'x to the power n with n up to billions, "return the answer modulo 10⁹ + 7", counting strings or ways where each place has the same choices, the n-th term of a linear sequence.',
    'x в степени n, где n до миллиардов, «верни ответ по модулю 10⁹ + 7», подсчёт строк или способов, где у каждой позиции одни и те же варианты, n-й член линейной последовательности.',
  ),
  idea: T(
    'Squaring doubles the power: x, x², x⁴, x⁸ take one multiplication each. Any power is a sum of such doubles, read off the bits of n, so n multiplications turn into about two per bit.',
    'Возведение в квадрат удваивает степень: x, x², x⁴, x⁸ — по одному умножению на каждую. Любая степень — сумма таких удвоений, их читают по битам n, поэтому n умножений превращаются примерно в два на каждый бит.',
  ),
  how: {
    en: [
      'Read n bit by bit from the lowest; keep x squared at each step.',
      'When the bit is 1, multiply the result by the current x.',
      'With a modulus, take % m after every multiplication so the numbers stay small.',
      'A negative n is 1 / x to the power −n; the same squaring works for matrices, such as Fibonacci numbers.',
    ],
    ru: [
      'Читай n по битам начиная с младшего; на каждом шаге возводи x в квадрат.',
      'Когда бит равен 1, умножай результат на текущий x.',
      'Если есть модуль, бери % m после каждого умножения, чтобы числа оставались маленькими.',
      'Отрицательная n — это 1 / x в степени −n; то же возведение в квадрат работает и для матриц, например для чисел Фибоначчи.',
    ],
  },
  code: [
    'function power(x, n):',
    '    result = 1',
    '    while n > 0:',
    '        if n & 1 == 1:',
    '            result = result * x',
    '        x = x * x',
    '        n = n >> 1',
    '    return result',
  ],
  legend: [
    ['fr', T('a 1 bit of n', 'бит 1 в n')],
    ['new', T('a 0 bit of n; a power not reached yet', 'бит 0 в n; степень, до которой ещё не дошли')],
    ['cur', T('the bit being read and its power of x', 'читаемый бит и его степень x')],
    ['out', T('a power that is not needed', 'ненужная степень')],
    ['done', T('a power multiplied into the result', 'степень, вошедшая в результат')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    // Bits of n: the ones already read are faded, as they have been shifted out.
    for (let b = 0; b < BITS; b++) {
      const one = ((N >> b) & 1) === 1;
      const st: CellState = view.read && b === view.k ? 'cur' : b < view.k || view.final ? 'out' : one ? 'fr' : 'new';
      s += cell(col(b), 8, CW, 30, st, one ? 1 : 0);
    }
    s += text(8, 23, 'n', 'th', 'start') + text(col(0) + CW + 6, 23, `= ${N}`, 't', 'start');
    // The power of x each bit stands for.
    for (let b = 0; b < BITS; b++) {
      const st: CellState = view.taken.includes(2 ** b)
        ? 'done'
        : b === view.k && !view.final
          ? 'cur'
          : b < view.k
            ? 'out'
            : 'new';
      s += cell(col(b), 54, CW, 30, st, b <= view.k ? pow(2 ** b) : '');
    }
    s += text(8, 62, 'x', 'th', 'start') + text(8, 78, lang === 'ru' ? 'в квадрат' : 'squared', 'ts', 'start');
    const items = view.taken.map((e): [string, CellState] => [pow(e), view.took && e === view.taken.at(-1) ? 'cur' : 'done']);
    s += row('result', items, 104, { x0: X0, w: CW, gap: GAP });
    const sum = view.taken.reduce((a, e) => a + e, 0);
    if (sum) s += text(X0 + Math.max(items.length, 1) * (CW + GAP), 119, `= ${pow(sum)}`, 't', 'start');
    return svg(146, s);
  },
  uses: [
    {
      name: T('HTTPS', 'HTTPS'),
      text: T(
        'Every HTTPS connection raises numbers hundreds of digits long to huge powers modulo a prime (RSA, Diffie–Hellman). Square-and-multiply makes that a few thousand multiplications.',
        'Каждое HTTPS-соединение возводит числа в сотни цифр в огромные степени по модулю простого (RSA, Диффи — Хеллман). Возведение в квадрат и умножение сводят это к нескольким тысячам умножений.',
      ),
    },
    {
      name: T('Python’s pow', 'pow в Python'),
      text: T(
        'pow(x, n, m) in Python is this loop: it reads the bits of n and squares x, taking % m at each step.',
        'pow(x, n, m) в Python — этот самый цикл: читает биты n и возводит x в квадрат, беря % m на каждом шаге.',
      ),
    },
    {
      name: T('Bitcoin signatures', 'Подписи в Bitcoin'),
      text: T(
        'A Bitcoin key signs with a point on an elliptic curve added to itself a 256-bit number of times. Wallets do it by doubling and adding along the bits, the same loop with + in place of ×.',
        'Ключ Bitcoin подписывает точкой эллиптической кривой, сложенной с собой 256-битное число раз. Кошельки делают это удвоением и сложением по битам — тот же цикл, только + вместо ×.',
      ),
    },
  ],
  thumb() {
    // Just the call (MAR-295 review): pow(x), its brackets in the group colour.
    return '<svg viewBox="0 0 48 32"><text class="word" x="24" y="16.5" text-anchor="middle" dominant-baseline="central" font-size="12.5" font-weight="700" font-family="ui-monospace, Menlo, monospace">pow<tspan class="acc">(</tspan>x<tspan class="acc">)</tspan></text></svg>';
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'result')?.[1]);
    let want = 1;
    for (let k = 0; k < N; k++) want *= X;
    return last.line === 7 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default pattern;
