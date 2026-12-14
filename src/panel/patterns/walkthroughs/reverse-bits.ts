// 190. Reverse Bits, on our own example: 8 bits instead of LeetCode's 32, so every bit fits in the drawing.
// n runs out of ones after 5 rounds, yet the loop keeps going: the last 3 shifts lift result into place.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const N = 22;
const WIDTH = 8;
const bin = (n: number): string => n.toString(2).padStart(WIDTH, '0');
const both = (n: number): string => `${n} = ${bin(n)}`;
const reversed = (n: number): number => parseInt([...bin(n)].reverse().join(''), 2);
const ruPlaces = (k: number): string => (k === 1 ? 'место' : k < 5 ? 'места' : 'мест');

const X0 = 80;
const CW = 26;
const GAP = 4;
const bitX = (k: number): number => X0 + k * (CW + GAP);

type View = {
  n: number;
  // Rounds whose shift of n is done: that many zeros came into n from the left.
  shifted: number;
  result: number;
  // Bits of result that came from n: its lowest `placed` bits.
  placed: number;
  // 'free': the shift just opened the lowest place of result; 'copy': the lowest bit of n just went there.
  step: 'free' | 'copy' | null;
  final: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let n = N;
  let result: number | null = null;
  let shifted = 0;
  let placed = 0;
  const vars = (): [string, string][] => [
    ['n', both(n)],
    ['width', String(WIDTH)],
    ['result', result === null ? show(null) : both(result)],
  ];
  const push = (line: number, en: string, ru: string, step: View['step'] = null, final = false): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { n, shifted, result: result ?? 0, placed, step, final } });
  };

  result = 0;
  push(1, `result starts empty: ${bin(0)}. n = ${both(N)}`, `result начинается пустым: ${bin(0)}. n = ${both(N)}`);
  for (let round = 1; round <= WIDTH; round++) {
    const left = WIDTH - round + 1;
    if (n === 0 && round > 1)
      push(
        2,
        `Round ${round} of ${WIDTH}. n is already 0, but the loop does not stop: result must still move up ${left} more ${left === 1 ? 'place' : 'places'}, or it would return ${result} instead of ${reversed(N)}`,
        `Раунд ${round} из ${WIDTH}. n уже 0, но цикл не останавливается: result ещё должен подняться на ${left} ${ruPlaces(left)}, иначе вернём ${result} вместо ${reversed(N)}`,
      );
    else push(2, `Round ${round} of ${WIDTH}`, `Раунд ${round} из ${WIDTH}`);
    const before: number = result;
    result = (before << 1) & ((1 << WIDTH) - 1);
    push(
      3,
      `Shift result left: every bit moves up one place and the lowest place is free. ${bin(before)} → ${bin(result)}`,
      `Сдвигаем result влево: каждый бит поднимается на место выше, младшее место свободно. ${bin(before)} → ${bin(result)}`,
      'free',
    );
    const low = n & 1;
    result |= low;
    placed++;
    push(
      4,
      `n & 1 = ${low}: the lowest bit of n goes into that free place. result = ${both(result)}`,
      `n & 1 = ${low}: младший бит n встаёт на свободное место. result = ${both(result)}`,
      'copy',
    );
    const was = n;
    n >>= 1;
    shifted++;
    push(
      5,
      was === 0
        ? 'Shift n right: only zeros are left in it, so it stays 0'
        : n === 0
          ? `Shift n right: ${bin(was)} → ${bin(n)}. That was its last 1, but ${WIDTH - round} rounds are still to go`
          : `Shift n right: the bit just copied drops off, the next one becomes the lowest. ${bin(was)} → ${bin(n)}`,
      was === 0
        ? 'Сдвигаем n вправо: в нём одни нули, он остаётся 0'
        : n === 0
          ? `Сдвигаем n вправо: ${bin(was)} → ${bin(n)}. Это была последняя 1, но впереди ещё ${WIDTH - round} раунда`
          : `Сдвигаем n вправо: скопированный бит уходит, младшим становится следующий. ${bin(was)} → ${bin(n)}`,
    );
  }
  push(
    6,
    `All ${WIDTH} rounds are done: return ${result}. The bit that was lowest in n is now the highest`,
    `Все ${WIDTH} раундов прошли: возвращаем ${result}. Бит, который был младшим в n, теперь старший`,
    null,
    true,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'reverse-bits',
  pattern: 'bits',
  titleRu: 'Разворот битов',
  hook: T('Shift result left and append the lowest bit of n, exactly width times: O(w), O(1) for 32 bits.', 'Сдвигаем result влево и дописываем младший бит n ровно width раз: O(w), для 32 бит — O(1).'),
  retold: T(
    `You get an unsigned integer of a fixed width — 32 bits on LeetCode. Write its bits in the opposite order, the lowest first, and return the number they make; the zeros at the top count too. To draw every bit, our example has 8 bits: n = ${both(N)} — the answer is ${bin(reversed(N))} = ${reversed(N)}.`,
    `Дано беззнаковое целое фиксированной ширины — на LeetCode 32 бита. Нужно записать его биты в обратном порядке, младший первым, и вернуть получившееся число; нули в старших разрядах тоже считаются. Чтобы нарисовать каждый бит, в нашем примере 8 битов: n = ${both(N)} — ответ ${bin(reversed(N))} = ${reversed(N)}.`,
  ),
  example: T(
    `n = ${both(N)}, width = ${WIDTH}. Each round takes the lowest bit of n and puts it at the bottom of result.`,
    `n = ${both(N)}, width = ${WIDTH}. Каждый раунд берёт младший бит n и кладёт его в самый низ result.`,
  ),
  why: {
    en: [
      'Bits leave n from the lowest and enter result at the lowest, while everything already in result moves up one place each round. So the first bit taken from n ends up the highest in result: the order is reversed.',
      `The loop runs exactly width times, not until n is 0. The zeros at the top of n become the zeros at the bottom of result: here, stopping when n hits 0 would give ${parseInt([...N.toString(2)].reverse().join(''), 2)} instead of ${reversed(N)}.`,
      'Only shifts, & and | are used, so it works the same for any width; on LeetCode the width is 32.',
    ],
    ru: [
      'Биты уходят из n с младшего конца и входят в result тоже снизу, а всё, что уже лежит в result, каждый раунд поднимается на место выше. Поэтому первый взятый из n бит оказывается в result старшим: порядок разворачивается.',
      `Цикл идёт ровно width раз, а не пока n не станет 0. Нули в старших разрядах n становятся нулями в младших разрядах result: здесь, если остановиться на n = 0, вышло бы ${parseInt([...N.toString(2)].reverse().join(''), 2)} вместо ${reversed(N)}.`,
      'Нужны только сдвиги, & и |, поэтому так же работает для любой ширины; на LeetCode она 32.',
    ],
  },
  complexity: T(
    'Time O(w), where w is the width: one round per bit, 32 on LeetCode, so in effect O(1). Memory O(1): two numbers.',
    'Время O(w), где w — ширина: по раунду на бит, на LeetCode их 32, то есть по сути O(1). Память O(1): два числа.',
  ),
  code: [
    'function reverseBits(n, width):',
    '    result = 0',
    '    repeat width times:  // 32 on LeetCode',
    '        result = result << 1',
    '        result = result | (n & 1)',
    '        n = n >> 1',
    '    return result',
  ],
  legend: [
    ['new', T('a bit of n not read yet; an empty place of result', 'ещё не прочитанный бит n; пустое место result')],
    ['cur', T('the lowest bit of n and where it lands', 'младший бит n и куда он встаёт')],
    ['alt', T('the place the shift just freed', 'место, которое только что освободил сдвиг')],
    ['fr', T('a bit already moved into result', 'бит, уже перенесённый в result')],
    ['out', T('a 0 that came into n from the left', '0, пришедший в n слева')],
    ['done', T('the reversed number', 'развёрнутое число')],
  ],
  frames,
  render(view, lang) {
    const right = bitX(WIDTH) + 2;
    let s = '';
    // Bit numbers over the columns: the lowest bit is 0, on the right.
    for (let k = 0; k < WIDTH; k++) s += text(bitX(k) + CW / 2, 10, WIDTH - 1 - k, 'ts');
    s += text(8, 10, lang === 'ru' ? 'бит' : 'bit', 'ts', 'start');
    s += text(8, 37, 'n', 'th', 'start') + text(right, 37, `= ${view.n}`, 't', 'start');
    [...bin(view.n)].forEach((b, k) => {
      const st: CellState = k === WIDTH - 1 && view.step === 'copy' ? 'cur' : k < view.shifted ? 'out' : 'new';
      s += cell(bitX(k), 22, CW, 30, st, b);
    });
    s += text(8, 91, 'result', 'th', 'start') + text(right, 91, `= ${view.result}`, 't', 'start');
    [...bin(view.result)].forEach((b, k) => {
      const low = k === WIDTH - 1;
      const st: CellState = view.final
        ? 'done'
        : low && view.step === 'free'
          ? 'alt'
          : low && view.step === 'copy'
            ? 'cur'
            : k >= WIDTH - view.placed
              ? 'fr'
              : 'new';
      s += cell(bitX(k), 76, CW, 30, st, b);
    });
    if (view.placed && !view.final) {
      const from = bitX(WIDTH - view.placed);
      s += cell(from, 112, bitX(WIDTH - 1) + CW - from, 3, 'fr');
      s += text(bitX(WIDTH - 1) + CW, 126, lang === 'ru' ? `из n: ${view.placed}` : `from n: ${view.placed}`, 'ts', 'end');
    }
    return svg(140, s, `n = ${both(N)}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'result')?.[1].split(' ')[0]);
    const want = reversed(N);
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
