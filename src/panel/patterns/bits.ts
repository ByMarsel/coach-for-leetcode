import { T, svg, cell, array, row, text, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import byBit from './bits-by-bit.ts';

const NUMS = [4, 7, 2, 4, 1, 7, 6, 1, 6];
const BITS = 3;
const bin = (n: number): string => n.toString(2).padStart(BITS, '0');
const both = (n: number): string => `${n} = ${bin(n)}`;

type View = { states: CellState[]; i: number | null; x: number; num: number | null; flipped: boolean; final: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let x: number | null = null;
  let num: number | null = null;
  let i: number | null = null;
  let flipped = false;
  let final = false;
  // How many numbers are already folded into x.
  let seen = 0;
  const vars = (): [string, string][] => [['x', x === null ? show(null) : both(x)], ['num', num === null ? show(null) : both(num)]];
  const view = (): View => ({
    states: NUMS.map((v, k): CellState => {
      if (final && NUMS.filter((w) => w === v).length === 1) return 'done';
      if (k === i) return 'cur';
      if (k >= seen) return 'new';
      // A pair whose both halves are in x has cancelled out.
      return NUMS.slice(0, seen).filter((w) => w === v).length === 2 ? 'out' : 'fr';
    }),
    i,
    x: x ?? 0,
    num,
    flipped,
    final,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  x = 0;
  push(1, `x starts at 0 = ${bin(0)}: x xor 0 gives x back`, `x начинается с 0 = ${bin(0)}: x xor 0 возвращает x`);
  for (i = 0; i < NUMS.length; i++) {
    num = NUMS[i] ?? 0;
    flipped = false;
    push(2, `Take num = ${both(num)}`, `Берём num = ${both(num)}`);
    const before: number = x;
    x = before ^ num;
    flipped = true;
    seen = i + 1;
    const pair = NUMS.slice(0, i).includes(num);
    push(
      3,
      pair
        ? `${num} comes for the second time: its bits flip back. x = ${bin(before)} xor ${bin(num)} = ${both(x)}`
        : `Each 1 in ${bin(num)} flips that bit of x: ${bin(before)} xor ${bin(num)} = ${both(x)}`,
      pair
        ? `${num} встретилось второй раз: его биты переключаются обратно. x = ${bin(before)} xor ${bin(num)} = ${both(x)}`
        : `Каждая 1 в ${bin(num)} переключает этот бит x: ${bin(before)} xor ${bin(num)} = ${both(x)}`,
    );
  }
  i = null;
  num = null;
  flipped = false;
  push(2, 'No numbers left: every pair has cancelled itself out', 'Числа кончились: каждая пара сократилась сама с собой');
  final = true;
  push(4, `What is left is the number without a pair: return ${x}`, `Осталось число без пары: возвращаем ${x}`);
  return f;
}

const X0 = 104;
const CW = 30;
const GAP = 6;
const bitCells = (n: number, state: (k: number, b: string) => CellState): [string, CellState][] =>
  [...bin(n)].map((b, k): [string, CellState] => [b, state(k, b)]);

const pattern: Pattern<View> = {
  id: 'bits',
  group: 'math',
  order: 2,
  name: T('Bit manipulation', 'Битовые операции'),
  short: T('When each bit of a number matters', 'Когда важен каждый бит числа'),
  label: T('XOR', 'XOR'),
  variants: [byBit],
  example: T(
    `in [${NUMS.join(', ')}] every number has a pair except one. Find it without a dictionary or any extra memory. Answer: 2.`,
    `в [${NUMS.join(', ')}] у каждого числа есть пара, кроме одного. Найти его без словаря и лишней памяти. Ответ: 2.`,
  ),
  recognise: T(
    'numbers in pairs with one left over, counting or flipping bits, powers of two, adding binary strings, or "O(1) extra memory" over integers.',
    'числа парами и одно лишнее, подсчёт или разворот битов, степени двойки, сложение двоичных строк или «O(1) памяти» на целых числах.',
  ),
  idea: T(
    'A number is a row of zeros and ones, and bit operations change all of them in one go. So many problems need no extra memory: XOR, for example, cancels equal numbers on its own.',
    'Число — это ряд нулей и единиц, и операции над битами меняют их все разом. Поэтому многие задачи решаются без лишней памяти: например, XOR сам вычёркивает одинаковые числа.',
  ),
  how: {
    en: [
      'Write a few small inputs in binary and look at each bit column on its own.',
      'Pick the operation: xor cancels pairs, & tests or clears bits, | sets them, << and >> move them.',
      'Keep the answer in one integer and update it as you go, instead of keeping a set or a list.',
      'Check the edge cases: 0, a single number, the highest bit, and negative numbers in your language.',
    ],
    ru: [
      'Выпиши несколько маленьких входов в двоичном виде и посмотри на каждый столбец битов отдельно.',
      'Выбери операцию: xor сокращает пары, & проверяет или сбрасывает биты, | ставит их, << и >> сдвигают.',
      'Держи ответ в одном целом числе и обновляй его по ходу, вместо множества или списка.',
      'Проверь крайние случаи: 0, одно число, старший бит и отрицательные числа в твоём языке.',
    ],
  },
  code: [
    'function singleNumber(nums):',
    '    x = 0',
    '    for each num in nums:',
    '        x = x xor num',
    '    return x',
  ],
  legend: [
    ['new', T('not reached yet; a 0 bit', 'ещё не дошли; бит 0')],
    ['cur', T('current number; a bit that just flipped', 'текущее число; бит, который только что переключился')],
    ['fr', T('in x; a 1 bit of x', 'уже в x; бит 1 в x')],
    ['alt', T('a 1 bit of num: it flips x', 'бит 1 в num: он переключает x')],
    ['out', T('a pair that cancelled out', 'пара, которая сократилась')],
    ['done', T('the number without a pair', 'число без пары')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: NUMS, states: view.states, ptrs: [[view.i, 'num']], y: 26, h: 36 });
    let s = a.svg;
    // Place values above the bit columns.
    for (let k = 0; k < BITS; k++) s += text(X0 + k * (CW + GAP) + CW / 2, 106, 2 ** (BITS - 1 - k), 'ts');
    s += text(X0 + BITS * (CW + GAP) + 4, 106, lang === 'ru' ? 'вес разряда' : 'place value', 'ts', 'start');
    const numBits = view.num === null ? [] : bitCells(view.num, (_, b) => (b === '1' ? 'alt' : 'new'));
    s += row('num', numBits, 116, { x0: X0, w: CW, gap: GAP });
    if (view.num !== null) s += text(X0 + BITS * (CW + GAP) + 4, 131, `= ${view.num}`, 't', 'start');
    const xBits = bitCells(view.x, (k, b) => {
      if (view.final) return 'done';
      if (view.flipped && view.num !== null && bin(view.num)[k] === '1') return 'cur';
      return b === '1' ? 'fr' : 'new';
    });
    s += row('x', xBits, 154, { x0: X0, w: CW, gap: GAP });
    s += text(X0 + BITS * (CW + GAP) + 4, 169, `= ${view.x}`, 't', 'start');
    return svg(192, s);
  },
  uses: [
    {
      name: T('File permissions in Unix', 'Права на файлы в Unix'),
      text: T(
        'Read, write and run are three bits, so chmod 755 is three groups of three bits. To check a permission, the system takes its bit with a mask.',
        'Чтение, запись и запуск — это три бита, поэтому chmod 755 — три тройки битов. Чтобы проверить право, система берёт его бит маской.',
      ),
    },
    {
      name: T('RAID 5', 'RAID 5'),
      text: T(
        'Along with the data, RAID 5 stores its XOR. If one disk dies, the XOR of what is left restores it: everything except the lost data cancels out.',
        'Вместе с данными RAID 5 хранит их XOR. Если один диск сломался, XOR уцелевших дисков восстанавливает его: всё, кроме потерянного, сокращается.',
      ),
    },
    {
      name: T('Search engines', 'Поисковые движки'),
      text: T(
        'Lucene and Apache Spark store sets of document numbers as bitmaps (Roaring Bitmaps). Intersecting two sets is a bitwise AND, 64 numbers per operation.',
        'Lucene и Apache Spark хранят множества номеров документов как битовые карты (Roaring Bitmaps). Пересечь два множества — значит сделать побитовое И, по 64 номера за одну операцию.',
      ),
    },
  ],
  thumb() {
    // 100010101 written out (MAR-295 review), in two rows so it stays legible on a key; the lowest bit, the one x & 1 checks, in the group colour.
    const bitsRow = (y: number, t: string): string =>
      `<text class="word" x="3" y="${y}" text-anchor="start" dominant-baseline="central" font-size="13" font-weight="700" font-family="ui-monospace, Menlo, monospace">${t}</text>`;
    return `<svg viewBox="0 0 48 32">${bitsRow(9, '10001')}${bitsRow(23, '010<tspan class="acc">1</tspan>')}</svg>`;
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'x')?.[1].split(' ')[0]);
    const want = NUMS.filter((v) => NUMS.filter((w) => w === v).length === 1);
    if (want.length !== 1) return { ok: false, msg: `the example should have one number without a pair, brute force finds ${want.length}` };
    return last.line === 4 && got === want[0] ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want[0]}` };
  },
};

export default pattern;
