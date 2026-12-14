// 50. Pow(x, n) without recursion (MAR-285), on the same 2 to the power -13 as the recursive walkthrough: fast power by
// the bits of n. 13 is 1101 in binary, so 2^13 = 2^8 · 2^4 · 2^1. One loop walks the bits from the lowest: x squares
// on every turn (2, 4, 16, 256), and result takes x in when the bit is 1. No call stack: memory O(1).
import { T, callStack, cell, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';

const X = 2;
const N = -13;
const P = -N;
// The bits of 13 from the lowest: 1, 0, 1, 1. The loop runs once per bit.
const BITS = P.toString(2).split('').reverse().map(Number);

// Column k holds bit k of n and x^(2^k), the value x has on turn k; the last column is the x squared after the last bit.
const COLS = BITS.length + 1;
const COL = 54;
const CW = 46;
const LEFT = 76;
const BIT_Y = 30;
const X_Y = 96;
const RES_Y = 156;
const H = 30;
// Bit 0 on the right, as n is written in binary.
const colX = (k: number): number => LEFT + (COLS - 1 - k) * COL;

type View = {
  // How many bits the loop has finished with (shifted out of n), and the bit it is on, if any.
  done: number;
  at: number | null;
  // The powers of x worked out so far, x^1 first; the one x holds now.
  powers: number[];
  // Which bits put their power into result, and the factors in result so far.
  taken: boolean[];
  factors: number[];
  result: number | null;
  answer: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls = callStack();
  let vx: string = String(X);
  let vn: string = String(N);
  let result: number | null = null;
  let done = 0;
  let at: number | null = null;
  const powers: number[] = [];
  const taken: boolean[] = [];
  const factors: number[] = [];
  let answer: number | null = null;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['x', vx],
        ['n', vn],
        ['result', result === null ? '–' : String(result)],
      ],
      cap: T(en, ru),
      view: { done, at, powers: [...powers], taken: [...taken], factors: [...factors], result, answer },
      calls: calls.snapshot(),
    });
  };
  const bin = (n: number): string => (n === 0 ? '0' : n.toString(2));

  const root = calls.enter('myPow', `${X}, ${N}`);
  push(1, `myPow(${X}, ${N}): n = ${N} < 0, and ${X}^${N} = 1 / ${X}^${P}`, `myPow(${X}, ${N}): n = ${N} < 0, а ${X}^${N} = 1 / ${X}^${P}`);
  push(2, `Find ${X}^${P} first: power(${X}, ${P})`, `Сначала найдём ${X}^${P}: power(${X}, ${P})`);

  const call = calls.enter('power', `${X}, ${P}`);
  let x = X;
  let n = P;
  vn = String(n);
  result = 1;
  powers.push(x);
  push(
    6,
    `power(${X}, ${P}): result = 1. ${P} is ${bin(P)} in binary, so ${X}^${P} = ${BITS.map((b, k) => (b ? `${X}^${2 ** k}` : '')).filter(Boolean).reverse().join(' · ')}`,
    `power(${X}, ${P}): result = 1. ${P} в двоичной записи — ${bin(P)}, значит, ${X}^${P} = ${BITS.map((b, k) => (b ? `${X}^${2 ** k}` : '')).filter(Boolean).reverse().join(' · ')}`,
  );
  for (;;) {
    at = n > 0 ? done : null;
    push(
      7,
      n > 0 ? `n = ${n} > 0: bits are left, ${bin(n)}` : `n = 0: every bit of ${P} is used, the loop stops`,
      n > 0 ? `n = ${n} > 0: биты ещё есть, ${bin(n)}` : `n = 0: все биты ${P} разобраны, цикл заканчивается`,
    );
    if (n === 0) break;
    const odd = n % 2 === 1;
    push(
      8,
      odd ? `${n} is odd: its lowest bit is 1, so x^${2 ** done} = ${x} goes into the answer` : `${n} is even: its lowest bit is 0, x^${2 ** done} = ${x} is not needed`,
      odd ? `${n} нечётное: младший бит — 1, значит, x^${2 ** done} = ${x} входит в ответ` : `${n} чётное: младший бит — 0, x^${2 ** done} = ${x} не нужен`,
    );
    taken.push(odd);
    if (odd) {
      const was = result;
      result *= x;
      factors.push(x);
      push(9, `result = ${was} · ${x} = ${result}`, `result = ${was} · ${x} = ${result}`);
    }
    const was = x;
    x *= x;
    vx = String(x);
    powers.push(x);
    push(
      10,
      `x = ${was} · ${was} = ${x}: x^${2 ** done} squared is x^${2 ** (done + 1)}, ready for the next bit`,
      `x = ${was} · ${was} = ${x}: x^${2 ** done} в квадрате — это x^${2 ** (done + 1)}, для следующего бита`,
    );
    const m = n;
    n = Math.floor(n / 2);
    vn = String(n);
    done++;
    at = null;
    push(
      11,
      n > 0 ? `n = ${m} / 2 = ${n}: the bit is used and shifted out, ${bin(m)} → ${bin(n)}` : `n = ${m} / 2 = 0: that was the last bit`,
      n > 0 ? `n = ${m} / 2 = ${n}: бит разобран и сдвинут, ${bin(m)} → ${bin(n)}` : `n = ${m} / 2 = 0: это был последний бит`,
    );
  }
  call.ret = String(result);
  push(
    12,
    `Return result = ${factors.join(' · ')} = ${result}: ${BITS.length} turns, one per bit of ${P}, instead of ${P} multiplications in a row`,
    `Возвращаем result = ${factors.join(' · ')} = ${result}: ${BITS.length} оборота, по одному на бит ${P}, вместо ${P} умножений подряд`,
  );
  calls.leave();
  const p = result ?? 1;
  answer = 1 / p;
  vx = String(X);
  vn = String(N);
  result = null;
  calls.back(`1 / ${p}`);
  root.ret = String(answer);
  push(2, `Return 1 / ${p} = ${answer}`, `Возвращаем 1 / ${p} = ${answer}`);
  return f;
}

function render(view: View, lang: ContentLang): string {
  let s = '';
  s += text(8, BIT_Y + H / 2, lang === 'ru' ? 'биты n' : 'bits of n', 'th', 'start');
  s += text(8, X_Y + H / 2, 'x', 'th', 'start');
  s += text(8, RES_Y + H / 2, 'result', 'th', 'start');
  for (let k = 0; k < COLS; k++) {
    const x = colX(k);
    const b = BITS[k];
    if (b !== undefined) {
      // A bit the loop is done with is shifted out of n; the one it is on is lit.
      const st: CellState = k < view.done ? 'out' : k === view.at ? 'cur' : 'new';
      s += text(x + CW / 2, BIT_Y - 10, `2^${k}`, 'ts');
      s += cell(x, BIT_Y, CW, H, st, b);
    }
    const v = view.powers[k];
    if (v === undefined) continue;
    s += text(x + CW / 2, X_Y - 10, `x^${2 ** k}`, 'ts');
    // The power x holds now; the ones before it went into result (bit 1) or were skipped (bit 0).
    const now = k === view.powers.length - 1 && view.answer === null;
    const st: CellState = view.taken[k] === true ? 'done' : view.taken[k] === false ? 'out' : now ? 'cur' : 'out';
    s += cell(x, X_Y, CW, H, st, v);
  }
  if (view.result !== null || view.answer !== null) {
    const r = view.answer !== null ? view.factors.reduce((a, b) => a * b, 1) : view.result;
    s += text(LEFT, RES_Y + H / 2, view.factors.length ? `${view.factors.join(' · ')} = ${r}` : String(r), 'th', 'start');
  }
  if (view.answer !== null) s += text(8, RES_Y + H + 22, `${X}^${N} = 1 / ${X}^${P} = ${view.answer}`, 'th', 'start');
  return svg(RES_Y + H + 34, s, `${X}^${N} by the bits of ${P}`);
}

const alt: AltRun<View> = {
  example: T(
    `raise ${X} to the power ${N} without recursion: ${P} is ${P.toString(2)} in binary, so ${X}^${P} = ${X}^8 · ${X}^4 · ${X}^1.`,
    `возвести ${X} в степень ${N} без рекурсии: ${P} в двоичной записи — ${P.toString(2)}, значит, ${X}^${P} = ${X}^8 · ${X}^4 · ${X}^1.`,
  ),
  why: {
    en: [
      'n is a sum of powers of two, one for each bit that is 1, so x^n is the product of x^(2^k) over the bits k that are 1: 13 = 8 + 4 + 1, and x^13 = x^8 · x^4 · x^1.',
      'x squares on every turn, so on turn k it holds x^(2^k), and n halves on every turn, so its lowest bit is bit k: when it is 1, result takes x in.',
      'A negative n only flips the answer: x^-n = 1 / x^n.',
    ],
    ru: [
      'n — сумма степеней двойки, по одной на каждый бит, равный 1, поэтому x^n — произведение x^(2^k) по тем битам k, что равны 1: 13 = 8 + 4 + 1, и x^13 = x^8 · x^4 · x^1.',
      'x на каждом обороте возводится в квадрат, поэтому на обороте k в нём x^(2^k), а n каждый раз делится пополам, поэтому его младший бит — бит k: если он 1, result умножается на x.',
      'Отрицательное n только переворачивает ответ: x^-n = 1 / x^n.',
    ],
  },
  complexity: T(
    'Time O(log n): one turn per bit of n, each with at most two multiplications. Memory O(1): no call stack, only x, n and result.',
    'Время O(log n): один оборот на бит n, в каждом не больше двух умножений. Память O(1): стека вызовов нет, только x, n и result.',
  ),
  code: [
    'function myPow(x, n):',
    '    if n < 0:',
    '        return 1 / power(x, -n)',
    '    return power(x, n)',
    '',
    'function power(x, n):',
    '    result = 1',
    '    while n > 0:',
    '        if n is odd:  // the lowest bit is 1',
    '            result = result * x',
    '        x = x * x',
    '        n = n / 2  // rounded down: the next bit',
    '    return result',
  ],
  legend: [
    ['new', T('a bit not reached yet', 'бит, до которого ещё не дошли')],
    ['cur', T('the bit the loop is on, and the power x holds now', 'бит, на котором цикл, и степень, что сейчас в x')],
    ['done', T('a power of x that went into result', 'степень x, которая вошла в result')],
    ['out', T('a bit already shifted out, or a power not needed', 'бит, уже сдвинутый из n, или ненужная степень')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    // The brute force multiplies x by itself |n| times.
    let p = 1;
    for (let k = 0; k < Math.abs(N); k++) p *= X;
    const want = N < 0 ? 1 / p : p;
    const got = last?.calls?.stack[0]?.ret;
    if (got !== String(want)) return { ok: false, msg: `returned ${got}, brute force ${want}` };
    return last?.view.answer === want ? { ok: true } : { ok: false, msg: `drawn ${last?.view.answer}, brute force ${want}` };
  },
};

export default alt;
