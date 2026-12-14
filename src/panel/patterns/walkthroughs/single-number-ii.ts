// 137. Single Number II, on our own example: count the ones in each bit column, keep the columns whose count is not a multiple of 3.
// Column 0 gets 6 ones from the two triples and none from the single number: 6 % 3 = 0, so that bit is not in the answer.
import { T, array, cell, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [3, 5, 3, 6, 5, 3, 5];
// 32 on LeetCode; 3 are enough for numbers below 8.
const WIDTH = 3;
const bin = (n: number): string => n.toString(2).padStart(WIDTH, '0');
const bitOf = (n: number, b: number): number => (n >> b) & 1;
const xorAll = NUMS.reduce((p, q) => p ^ q, 0);

const X0 = 64;
const CW = 30;
const GAP = 6;
const colX = (k: number): number => X0 + k * (CW + GAP);
// Bit b is drawn in the row for its place: bit WIDTH - 1 on top.
const rowY = (b: number): number => 70 + (WIDTH - 1 - b) * 36;
const COUNT_X = colX(NUMS.length) + 6;

type View = {
  // The bit being counted and the number being read.
  b: number | null;
  k: number | null;
  // How many numbers of bit b's row are read already.
  read: number;
  // Ones counted per bit; null before the bit is reached.
  counts: (number | null)[];
  // Bits whose count is finished.
  decided: boolean[];
  answer: number;
  // The bit of answer that was just set.
  set: number | null;
  final: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let answer: number | null = null;
  let b: number | null = null;
  let ones: number | null = null;
  let num: number | null = null;
  let k: number | null = null;
  let set: number | null = null;
  let final = false;
  let read = 0;
  const counts: (number | null)[] = Array.from({ length: WIDTH }, () => null);
  const decided: boolean[] = Array.from({ length: WIDTH }, () => false);
  const vars = (): [string, string][] => [
    ['answer', answer === null ? show(null) : `${answer} = ${bin(answer)}`],
    ['b', show(b)],
    ['ones', show(ones)],
    ['num', num === null ? show(null) : `${num} = ${bin(num)}`],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { b: final ? null : b, k, read, counts: [...counts], decided: [...decided], answer: answer ?? 0, set, final } });
  };

  answer = 0;
  push(1, `answer starts at ${bin(0)}: its bits are set one column at a time`, `answer начинается с ${bin(0)}: его биты ставятся по одному столбцу`);
  for (b = 0; b < WIDTH; b++) {
    set = null;
    k = null;
    read = 0;
    push(2, `Bit ${b}, worth ${2 ** b}: count how many numbers have a 1 there`, `Бит ${b}, вес ${2 ** b}: считаем, у скольких чисел там 1`);
    ones = 0;
    counts[b] = 0;
    push(3, `No ones counted in bit ${b} yet`, `В бите ${b} единиц пока не насчитали`);
    for (k = 0; k < NUMS.length; k++) {
      num = NUMS[k] ?? 0;
      push(4, `num = ${num} = ${bin(num)}`, `num = ${num} = ${bin(num)}`);
      const bit = bitOf(num, b);
      ones += bit;
      counts[b] = ones;
      read = k + 1;
      push(
        5,
        bit ? `Bit ${b} of ${num} is 1: ones = ${ones}` : `Bit ${b} of ${num} is 0: ones stays ${ones}`,
        bit ? `Бит ${b} у ${num} равен 1: ones = ${ones}` : `Бит ${b} у ${num} равен 0: ones остаётся ${ones}`,
      );
    }
    // num keeps the last number, as a loop variable does; only the drawing stops pointing at it.
    k = null;
    decided[b] = true;
    const rest = ones % 3;
    if (rest === 1) {
      push(
        6,
        `${ones} % 3 = 1: the triples give a multiple of 3, so the extra 1 is the single number's`,
        `${ones} % 3 = 1: тройки дают число, кратное 3, значит лишняя 1 — от числа без тройки`,
      );
      answer |= 1 << b;
      set = b;
      push(7, `Set bit ${b} of answer: answer = ${answer} = ${bin(answer)}`, `Ставим бит ${b} в answer: answer = ${answer} = ${bin(answer)}`);
    } else
      push(
        6,
        ones === 0
          ? `ones = 0: nobody has a 1 here, so neither does the answer`
          : `${ones} % 3 = 0: ${ones / 3 === 1 ? 'one triple' : `${ones / 3} triples`} put ${ones} ones here and the single number put none. Bit ${b} of the answer stays 0`,
        ones === 0
          ? `ones = 0: единиц здесь нет ни у кого, значит, и у ответа`
          : `${ones} % 3 = 0: ${ones / 3 === 1 ? 'одна тройка дала' : `${ones / 3} тройки дали`} ${ones} единиц, а число без тройки — ни одной. Бит ${b} ответа остаётся 0`,
      );
  }
  // b keeps its last value, as a loop variable does, so the return step changes nothing; the drawing lets go of its row.
  b = WIDTH - 1;
  set = null;
  final = true;
  push(
    8,
    `Return ${answer}: it is the number that is not in a triple. Plain xor of all numbers would give ${xorAll} here: three copies leave one copy each`,
    `Возвращаем ${answer}: это число без тройки. Обычный xor всех чисел дал бы здесь ${xorAll}: от трёх копий остаётся одна`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'single-number-ii',
  pattern: 'bits',
  titleRu: 'Одиночное число II',
  hook: T('Count the ones at each bit position modulo 3; the leftover bits build the single number in O(32 · n).', 'Считаем единицы в каждом разряде по модулю 3: остатки складываются в одиночное число за O(32 · n).'),
  retold: T(
    `You get an array of integers in which every number occurs three times, except one that occurs once. Find that one in linear time and with O(1) extra memory. Our example: [${NUMS.join(', ')}] — the answer is 6.`,
    `Дан массив целых чисел, где каждое число встречается три раза, кроме одного, которое встречается один раз. Нужно найти его за линейное время и O(1) дополнительной памяти. Наш пример: [${NUMS.join(', ')}] — ответ 6.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], width = ${WIDTH}. Each column under a number is its bits; the right column counts the ones in the bit row.`,
    `[${NUMS.join(', ')}], width = ${WIDTH}. Столбец под числом — его биты; справа — сколько единиц в строке бита.`,
  ),
  why: {
    en: [
      'Look at one bit position. Each number that occurs three times puts 0 or 3 ones there, so the triples give a multiple of 3. The single number adds 1 or 0 on top, and ones % 3 tells which.',
      `Bits do not mix: each position is counted on its own, and the positions with ones % 3 = 1 are exactly the 1 bits of the answer. In column 0 the two triples give 6 ones, and 6 % 3 = 0.`,
      `Plain xor does not work here: three copies of a number flip its bits three times and leave one copy. Here xor of everything is ${xorAll}, not 6.`,
    ],
    ru: [
      'Посмотрим на одну позицию бита. Каждое число из тройки даёт там 0 или 3 единицы, так что тройки вместе дают число, кратное 3. Число без тройки добавляет сверху 1 или 0, и ones % 3 показывает, что именно.',
      `Биты не смешиваются: каждая позиция считается отдельно, и позиции, где ones % 3 = 1, — ровно единичные биты ответа. В столбце 0 две тройки дают 6 единиц, а 6 % 3 = 0.`,
      `Обычный xor здесь не работает: три копии числа переключают его биты три раза и оставляют одну копию. Здесь xor всех чисел равен ${xorAll}, а не 6.`,
    ],
  },
  complexity: T(
    'Time O(w · n), where w is the width: one pass over the numbers per bit, and w = 32 on LeetCode, so O(n). Memory O(1): the count and the answer.',
    'Время O(w · n), где w — ширина: по проходу по числам на каждый бит, на LeetCode w = 32, то есть O(n). Память O(1): счётчик и ответ.',
  ),
  code: [
    'function singleNumber(nums, width):',
    '    answer = 0',
    '    for b from 0 to width - 1:',
    '        ones = 0',
    '        for each num in nums:',
    '            ones = ones + ((num >> b) & 1)',
    '        if ones % 3 == 1:',
    '            answer = answer | (1 << b)',
    '    return answer',
  ],
  legend: [
    ['new', T('a 0 bit', 'бит 0')],
    ['fr', T('a 1 bit', 'бит 1')],
    ['cur', T('the bit being read', 'читаемый бит')],
    ['alt', T('a 1 already counted; the count so far', 'уже посчитанная 1; счёт на этот момент')],
    ['out', T('a count that is a multiple of 3', 'счёт, кратный 3')],
    ['done', T('a bit of the answer; the number without a triple', 'бит ответа; число без тройки')],
  ],
  frames,
  render(view, lang) {
    const single = NUMS.find((v) => NUMS.filter((w) => w === v).length === 1);
    const states = NUMS.map((v, k): CellState => (view.final && v === single ? 'done' : k === view.k ? 'cur' : 'new'));
    let s = text(8, 41, 'nums', 'th', 'start');
    s += array({ values: NUMS, states, y: 26, h: 30, w: CW, gap: GAP, index: false, x0: X0 }).svg;
    s += text(COUNT_X + CW / 2, 61, 'ones', 'ts');
    for (let b = WIDTH - 1; b >= 0; b--) {
      const y = rowY(b);
      s += text(8, y + 15, lang === 'ru' ? `бит ${b}` : `bit ${b}`, b === view.b ? 'th' : 'ts', 'start');
      NUMS.forEach((v, k) => {
        const bit = bitOf(v, b);
        const st: CellState = b === view.b && k === view.k ? 'cur' : b === view.b && k < view.read && bit ? 'alt' : bit ? 'fr' : 'new';
        s += cell(colX(k), y, CW, 30, st, bit);
      });
      const c = view.counts[b];
      if (c !== null && c !== undefined) {
        const st: CellState = !view.decided[b] ? 'alt' : c % 3 === 1 ? 'done' : 'out';
        s += cell(COUNT_X, y, CW, 30, st, c);
      }
    }
    const answerBits = [...bin(view.answer)].map((d, k): [string, CellState] => {
      const b = WIDTH - 1 - k;
      return [d, b === view.set ? 'cur' : d === '1' ? 'done' : 'new'];
    });
    const y = rowY(0) + 48;
    s += row('answer', answerBits, y, { x0: X0, w: CW, gap: GAP });
    s += text(colX(WIDTH) + 2, y + 15, `= ${view.answer}`, 't', 'start');
    return svg(y + 38, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'answer')?.[1].split(' ')[0]);
    const once = NUMS.filter((v) => NUMS.filter((w) => w === v).length === 1);
    const triples = NUMS.every((v) => [1, 3].includes(NUMS.filter((w) => w === v).length));
    if (once.length !== 1 || !triples) return { ok: false, msg: 'the example should have triples and one number once' };
    return got === once[0] ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${once[0]}` };
  },
};

export default walkthrough;
