// 50. Pow(x, n), on our own example 2 to the power -13. A negative power is one over the positive one; the positive
// one halves n on every call: x^13 = x^6 · x^6 · x. The key step: power(6) gets x^3 from one call and squares it, so
// the second half costs nothing, and the whole power takes five calls instead of thirteen multiplications.
import { T, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const X = 2;
const N = -13;
const ANSWER = X ** N;

// One call of power: its n, what came back from the call below and what it returned.
type Level = { n: number; half: number | null; ret: number | null };
type View = { levels: Level[]; top: number; answer: number | null };

const ROW = 38;
const TOP = 14;
const CELL = 14;
const GAP = 2;
const BAR_X = 62;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const levels: Level[] = [];
  let answer: number | null = null;
  let top = -1;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const me = levels[top];
    f.push({
      line,
      vars: [
        ['x', String(X)],
        ['n', show(me ? me.n : N)],
        ['half', show(me?.half)],
      ],
      cap: T(en, ru),
      view: { levels: levels.map((l) => ({ ...l })), top, answer },
      calls: calls.snapshot(),
    });
  };

  const power = (n: number): number => {
    levels.push({ n, half: null, ret: null });
    top = levels.length - 1;
    const me = levels[top] as Level;
    const record = calls.enter('power', String(n));
    if (n === 0) {
      push(6, `power(0): n is 0`, `power(0): n равно 0`);
      me.ret = 1;
      record.ret = '1';
      push(7, `${X}^0 = 1: return 1. The halving stops here`, `${X}^0 = 1: возвращаем 1. Здесь деление пополам заканчивается`);
      calls.leave();
      top--;
      return 1;
    }
    const h = Math.floor(n / 2);
    push(
      6,
      n % 2 ? `power(${n}): ${X}^${n} = ${X}^${h} · ${X}^${h} · ${X}, one x left over since ${n} is odd` : `power(${n}): ${X}^${n} = ${X}^${h} · ${X}^${h}`,
      n % 2 ? `power(${n}): ${X}^${n} = ${X}^${h} · ${X}^${h} · ${X}, один x лишний, потому что ${n} нечётное` : `power(${n}): ${X}^${n} = ${X}^${h} · ${X}^${h}`,
    );
    push(8, `Both halves are ${X}^${h}: ask for it once, power(${h})`, `Обе половины — ${X}^${h}: просим её один раз, power(${h})`);
    const half = power(h);
    top = levels.indexOf(me);
    me.half = half;
    calls.back(`half = ${half}`);
    push(8, `Back in power(${n}): half = ${X}^${h} = ${half}`, `Снова в power(${n}): half = ${X}^${h} = ${half}`);
    const even = n % 2 === 0;
    push(9, even ? `${n} is even: the two halves make up all of it` : `${n} is odd: the two halves miss one x`, even ? `${n} чётное: две половины покрывают всё` : `${n} нечётное: двум половинам не хватает одного x`);
    const ret = even ? half * half : half * half * X;
    me.ret = ret;
    record.ret = String(ret);
    if (even)
      push(
        10,
        `Return half * half = ${half} · ${half} = ${ret}. ${X}^${h} was worked out once and used twice: one call per level, not two`,
        `Возвращаем half * half = ${half} · ${half} = ${ret}. ${X}^${h} посчитали один раз, а использовали дважды: один вызов на уровень, а не два`,
      );
    else
      push(
        11,
        `Return half * half * x = ${half} · ${half} · ${X} = ${ret}`,
        `Возвращаем half * half * x = ${half} · ${half} · ${X} = ${ret}`,
      );
    calls.leave();
    top--;
    return ret;
  };

  const root = calls.enter('myPow', `${X}, ${N}`);
  push(1, `n = ${N} < 0: ${X}^${N} = 1 / ${X}^${-N}`, `n = ${N} < 0: ${X}^${N} = 1 / ${X}^${-N}`);
  push(2, `Find ${X}^${-N} first: power(${X}, ${-N})`, `Сначала найдём ${X}^${-N}: power(${X}, ${-N})`);
  const p = power(-N);
  top = -1;
  answer = 1 / p;
  calls.back(`1 / ${p}`);
  root.ret = String(answer);
  push(
    2,
    `Return 1 / ${p} = ${answer}. Five calls of power, as n went ${levels.map((l) => l.n).join(' → ')}, instead of ${-N} multiplications in a row`,
    `Возвращаем 1 / ${p} = ${answer}. Пять вызовов power, n шло ${levels.map((l) => l.n).join(' → ')}, вместо ${-N} умножений подряд`,
  );
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = '';
  view.levels.forEach((l, d) => {
    const y = TOP + d * ROW;
    const h = Math.floor(l.n / 2);
    const waiting = d < view.top;
    const current = d === view.top;
    s += text(8, y + CELL / 2 + 3, `${X}^${l.n}`, 'th', 'start');
    if (l.n === 0) s += text(BAR_X, y + CELL / 2 + 3, lang === 'ru' ? 'пусто: 1' : 'empty: 1', 'ts', 'start');
    for (let k = 0; k < l.n; k++) {
      // Before half comes back the whole bar waits; after, the first half came from below, the second is the same
      // value again, and the odd one out is the extra x. Once the call has returned and its caller goes on, it is done.
      const st: CellState =
        l.ret !== null && !current
          ? 'done'
          : l.half === null
            ? current
              ? 'cur'
              : waiting
                ? 'fr'
                : 'new'
            : k < h
              ? 'done'
              : k < 2 * h
                ? 'alt'
                : 'cur';
      s += cell(BAR_X + k * (CELL + GAP), y, CELL, CELL + 6, st);
    }
    const value = l.ret !== null ? `= ${l.ret}` : l.half !== null ? `= ${l.half} · ${l.half}${l.n % 2 ? ` · ${X}` : ''}` : '= ?';
    s += text(BAR_X + 13 * (CELL + GAP) + 6, y + CELL / 2 + 3, value, l.ret !== null ? 'th' : 'ts', 'start');
  });
  const y = TOP + view.levels.length * ROW;
  if (view.answer !== null) s += text(8, y + 8, `${X}^${N} = 1 / ${X}^${-N} = ${view.answer}`, 'th', 'start');
  return svg(TOP + 6 * ROW + 4, s, `${X}^${N}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'powx-n',
  pattern: 'divide-conquer',
  titleRu: 'Возведение в степень Pow(x, n)',
  hook: T('Compute x^(n/2) once and square it, one more x if n is odd; a negative n flips: O(log n).', 'Считаем x^(n/2) один раз и возводим в квадрат, при нечётном n умножаем на x, — O(log n).'),
  label: T('Half the power', 'Степень пополам'),
  retold: T(
    `You get a number x and a whole number n, which may be negative. Work out x to the power n without a ready-made power function. Our example: x = ${X}, n = ${N} — the answer is 1 / 8192 = ${ANSWER}.`,
    `Даны число x и целое n, возможно отрицательное. Нужно посчитать x в степени n без готовой функции возведения в степень. Наш пример: x = ${X}, n = ${N} — ответ 1 / 8192 = ${ANSWER}.`,
  ),
  example: T(
    `raise ${X} to the power ${N}: one over ${X}^13, and ${X}^13 from ${X}^6 squared times ${X}.`,
    `возвести ${X} в степень ${N}: единица на ${X}^13, а ${X}^13 — из ${X}^6 в квадрате, умноженного на ${X}.`,
  ),
  why: {
    en: [
      'x^n is x^(n/2) times itself, with one more x when n is odd: the problem for n turns into one problem for half of n.',
      'The half is worked out once and multiplied by itself, so each level costs one call and one or two multiplications, and n halves on every level down to 0.',
      'A negative n only flips the answer: x^-n = 1 / x^n.',
    ],
    ru: [
      'x^n — это x^(n/2), умноженное само на себя, и ещё один x, если n нечётное: задача для n сводится к одной задаче для половины n.',
      'Половину считаем один раз и умножаем саму на себя, поэтому уровень стоит одного вызова и одного-двух умножений, а n на каждом уровне уменьшается вдвое до 0.',
      'Отрицательное n только переворачивает ответ: x^-n = 1 / x^n.',
    ],
  },
  complexity: T(
    'Time O(log n): n halves on every call, so there are about log n calls, each with at most two multiplications. Memory O(log n): the call stack holds one call per halving.',
    'Время O(log n): на каждом вызове n уменьшается вдвое, значит, вызовов около log n, и в каждом не больше двух умножений. Память O(log n): в стеке вызовов по одному вызову на каждое деление пополам.',
  ),
  code: [
    'function myPow(x, n):',
    '    if n < 0:',
    '        return 1 / power(x, -n)',
    '    return power(x, n)',
    '',
    'function power(x, n):',
    '    if n == 0:',
    '        return 1',
    '    half = power(x, n / 2)  // rounded down',
    '    if n is even:',
    '        return half * half',
    '    return half * half * x',
  ],
  legend: [
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call, then the extra x of an odd n', 'текущий вызов, потом лишний x нечётного n')],
    ['done', T('x^half, worked out by the call below', 'x^half, посчитан вызовом ниже')],
    ['alt', T('the same half again, for free', 'та же половина ещё раз, бесплатно')],
  ],
  // Fast power by the bits of n, without recursion (MAR-285): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/powx-n.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    // The brute force multiplies x by itself |n| times.
    let p = 1;
    for (let k = 0; k < Math.abs(N); k++) p *= X;
    const want = N < 0 ? 1 / p : p;
    const got = last?.calls?.stack[0]?.ret;
    const calls = new Set(fs.flatMap((fr) => fr.calls?.stack.filter((c) => c.fn === 'power').map((c) => c.id) ?? [])).size;
    if (got !== String(want)) return { ok: false, msg: `returned ${got}, brute force ${want}` };
    return calls === 5 && last?.view.answer === want ? { ok: true } : { ok: false, msg: `${calls} calls of power, answer ${last?.view.answer}` };
  },
};

export default walkthrough;
