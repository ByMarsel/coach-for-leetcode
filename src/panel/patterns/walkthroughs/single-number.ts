// 136. Single Number, on our own example: the pairs are not side by side, and result passes 9, 14 and 13 —
// numbers that are not in the array at all — before the second 3 and the second 10 cancel out and leave 7.
import { T, array, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [10, 3, 7, 3, 10];
const BITS = 4;
const bin = (n: number): string => n.toString(2).padStart(BITS, '0');
const both = (n: number): string => `${n} = ${bin(n)}`;

type View = { states: CellState[]; i: number | null; result: number; num: number | null; flipped: boolean; final: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let result: number | null = null;
  let num: number | null = null;
  let i: number | null = null;
  let flipped = false;
  let final = false;
  // How many numbers are already in result.
  let seen = 0;
  const vars = (): [string, string][] => [
    ['result', result === null ? show(null) : both(result)],
    ['num', num === null ? show(null) : both(num)],
  ];
  const view = (): View => ({
    states: NUMS.map((v, k): CellState => {
      if (final && NUMS.filter((w) => w === v).length === 1) return 'done';
      if (k === i) return 'cur';
      if (k >= seen) return 'new';
      return NUMS.slice(0, seen).filter((w) => w === v).length === 2 ? 'out' : 'fr';
    }),
    i,
    result: result ?? 0,
    num,
    flipped,
    final,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  result = 0;
  push(1, `result starts at 0 = ${bin(0)}, which changes nothing in xor`, `result начинается с 0 = ${bin(0)}: он ничего не меняет в xor`);
  for (i = 0; i < NUMS.length; i++) {
    num = NUMS[i] ?? 0;
    flipped = false;
    push(2, `Next number: num = ${both(num)}`, `Следующее число: num = ${both(num)}`);
    const before: number = result;
    result = before ^ num;
    flipped = true;
    seen = i + 1;
    const second = NUMS.slice(0, i).includes(num);
    const stranger = !NUMS.includes(result);
    const en = second
      ? `${num} comes the second time and flips its bits back: ${bin(before)} xor ${bin(num)} = ${both(result)}`
      : `The 1s of ${num} flip those bits of result: ${bin(before)} xor ${bin(num)} = ${both(result)}`;
    const ru = second
      ? `${num} пришло второй раз и переключает свои биты обратно: ${bin(before)} xor ${bin(num)} = ${both(result)}`
      : `Единицы ${num} переключают эти биты result: ${bin(before)} xor ${bin(num)} = ${both(result)}`;
    push(
      3,
      stranger ? `${en}. There is no ${result} in the array: result is not a number we saw, just the bits flipped an odd number of times so far` : en,
      stranger ? `${ru}. Числа ${result} в массиве нет: result — не одно из чисел, а биты, переключённые пока нечётное число раз` : ru,
    );
  }
  i = null;
  num = null;
  flipped = false;
  push(2, 'No numbers left: 10 and 3 each came twice, so their bits flipped back', 'Числа кончились: 10 и 3 пришли по два раза, их биты вернулись обратно');
  final = true;
  push(4, `Only the bits of the number without a pair are left: return ${result}`, `Остались только биты числа без пары: возвращаем ${result}`);
  return f;
}

const X0 = 104;
const CW = 30;
const GAP = 6;

const walkthrough: Walkthrough<View> = {
  slug: 'single-number',
  pattern: 'bits',
  titleRu: 'Одиночное число',
  hook: T('XOR all the numbers together: each pair cancels out, leaving the single one in O(n) time, O(1) memory.', 'Делаем XOR всех чисел: пары гасят друг друга, и остаётся одиночное число — O(n) времени и O(1) памяти.'),
  retold: T(
    `You get an array of integers in which every number occurs exactly twice, except one that occurs once. Find that one, in one pass and with O(1) extra memory. Our example: [${NUMS.join(', ')}] — the answer is 7.`,
    `Дан массив целых чисел, где каждое число встречается ровно дважды, кроме одного, которое встречается один раз. Нужно найти его за один проход и O(1) дополнительной памяти. Наш пример: [${NUMS.join(', ')}] — ответ 7.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. The rows under the array are num and result in binary; the flipped bits of result light up.`,
    `[${NUMS.join(', ')}]. Под массивом — num и result в двоичной записи; переключённые биты result подсвечены.`,
  ),
  why: {
    en: [
      'xor flips each bit of result where num has a 1. A number that comes twice flips the same bits twice, so they end where they started: a xor a = 0, and x xor 0 = x.',
      'Flips do not depend on order: the two 10s are far apart, and in between result passes 9, 14 and 13, numbers that are not in the array. Only the end result counts.',
      'After every number, each bit of result is 1 exactly when an odd number of numbers had a 1 there. The pairs add an even count everywhere, so what is left are the bits of the single number.',
    ],
    ru: [
      'xor переключает каждый бит result там, где в num стоит 1. Число, пришедшее дважды, переключает одни и те же биты два раза, и они возвращаются: a xor a = 0, а x xor 0 = x.',
      'Переключениям не важен порядок: две 10 стоят далеко друг от друга, а между ними result проходит 9, 14 и 13 — числа, которых в массиве нет. Важен только итог.',
      'После всех чисел бит result равен 1 ровно тогда, когда 1 в этом месте была у нечётного числа чисел. Пары дают везде чётное число, поэтому остаются биты числа без пары.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, one xor per number. Memory O(1): a single number, no set or map.',
    'Время O(n): один проход, по одному xor на число. Память O(1): одно число, без множества и словаря.',
  ),
  code: [
    'function singleNumber(nums):',
    '    result = 0',
    '    for each num in nums:',
    '        result = result xor num',
    '    return result',
  ],
  legend: [
    ['new', T('not reached yet; a 0 bit', 'ещё не дошли; бит 0')],
    ['cur', T('current number; a bit that just flipped', 'текущее число; бит, который только что переключился')],
    ['fr', T('in result, its pair not met yet; a 1 bit of result', 'уже в result, пара ещё не встретилась; бит 1 в result')],
    ['alt', T('a 1 bit of num: it flips result', 'бит 1 в num: он переключает result')],
    ['out', T('a pair that cancelled out', 'пара, которая сократилась')],
    ['done', T('the number without a pair', 'число без пары')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: NUMS, states: view.states, ptrs: [[view.i, 'num']], y: 26, h: 36 });
    let s = a.svg;
    const right = X0 + BITS * (CW + GAP) + 4;
    for (let k = 0; k < BITS; k++) s += text(X0 + k * (CW + GAP) + CW / 2, 106, 2 ** (BITS - 1 - k), 'ts');
    s += text(right, 106, lang === 'ru' ? 'вес разряда' : 'place value', 'ts', 'start');
    const numBits = view.num === null ? [] : [...bin(view.num)].map((b): [string, CellState] => [b, b === '1' ? 'alt' : 'new']);
    s += row('num', numBits, 116, { x0: X0, w: CW, gap: GAP });
    if (view.num !== null) s += text(right, 131, `= ${view.num}`, 't', 'start');
    const resultBits = [...bin(view.result)].map((b, k): [string, CellState] => {
      if (view.final) return [b, 'done'];
      if (view.flipped && view.num !== null && bin(view.num)[k] === '1') return [b, 'cur'];
      return [b, b === '1' ? 'fr' : 'new'];
    });
    s += row('result', resultBits, 154, { x0: X0, w: CW, gap: GAP });
    s += text(right, 169, `= ${view.result}`, 't', 'start');
    return svg(192, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'result')?.[1].split(' ')[0]);
    const want = NUMS.filter((v) => NUMS.filter((w) => w === v).length === 1);
    if (want.length !== 1) return { ok: false, msg: `the example should have one number without a pair, brute force finds ${want.length}` };
    return last?.line === 4 && got === want[0] ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want[0]}` };
  },
};

export default walkthrough;
