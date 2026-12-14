// 27. Remove Element, on our own example: read and write both walk right, every number but val is copied to write.
import { T, array, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const NUMS = [4, 1, 4, 4, 2, 3];
export const VAL = 4;
const KEPT = NUMS.filter((v) => v !== VAL);
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;

type View = { nums: number[]; states: CellState[]; ptrs: [number | null, string][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums = [...NUMS];
  let write: number | null = null;
  let read: number | null = null;
  let copied: number | null = null;
  let finished = false;
  const vars = (): [string, string][] => [
    ['val', show(VAL)],
    ['write', show(write)],
    ['read', show(read)],
    ['nums', show(nums)],
  ];
  const view = (): View => ({
    nums: [...nums],
    states: nums.map((v, k): CellState => {
      if (k === copied) return 'alt';
      if (write !== null && k < write) return 'done';
      if (!finished && k === read) return 'cur';
      // Read already and not in the answer: a skipped val, or a number that has been copied further left.
      if (read !== null && (finished || k < read)) return v === VAL ? 'out' : 'fr';
      return 'new';
    }),
    ptrs: [
      [read, 'read'],
      [write, 'write'],
    ],
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  write = 0;
  push(1, 'write = 0: the first number we keep goes to index 0', 'write = 0: первое оставленное число встанет в ячейку 0');
  for (let k = 0; k < nums.length; k++) {
    read = k;
    const v = nums[k] ?? 0;
    push(
      2,
      k === 0 ? `read starts at index 0: nums[0] = ${v}` : `read moves to index ${k}: nums[${k}] = ${v}`,
      k === 0 ? `read начинает с индекса 0: nums[0] = ${v}` : `read переходит на индекс ${k}: nums[${k}] = ${v}`,
    );
    if (v === VAL) {
      push(
        3,
        `nums[${k}] = ${v} equals val: skip it, write stays at ${write}`,
        `nums[${k}] = ${v} равно val: пропускаем, write остаётся на ${write}`,
      );
      continue;
    }
    push(3, `${v} is not ${VAL}: keep it`, `${v} — не ${VAL}: оставляем`);
    nums[write] = v;
    copied = write;
    push(4, `Copy ${v} into nums[${write}], right after the kept part`, `Копируем ${v} в nums[${write}], сразу за оставленной частью`);
    copied = null;
    write++;
    push(
      5,
      `write = ${write}: the kept part is now ${list(nums.slice(0, write))}`,
      `write = ${write}: оставленная часть теперь ${list(nums.slice(0, write))}`,
    );
  }
  finished = true;
  push(2, `read was at the last index, ${read}: the loop ends`, `read дошёл до последнего индекса ${read}: цикл закончен`);
  const kept = list(nums.slice(0, write));
  push(
    6,
    `Return ${write}: the first ${write} cells hold ${kept}, every number except ${VAL}`,
    `Возвращаем ${write}: в первых ${write} ячейках лежат ${kept} — все числа, кроме ${VAL}`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'remove-element',
  pattern: 'two-pointers',
  titleRu: 'Удаление элемента',
  hook: T('read walks the array and copies every number but val to write: O(n) time, O(1) memory.', 'read идёт по массиву и копирует на место write всё, кроме val: O(n) времени, O(1) памяти.'),
  retold: T(
    `You get an array of numbers and one number, val. Get rid of every copy of val inside the same array, without a second one, and return how many numbers are left. Those numbers must fill the start of the array, in any order; what lies after them does not matter. Our example: ${list(NUMS)}, val = ${VAL} → ${KEPT.length}, and the array starts with ${list(KEPT)}.`,
    `Дан массив чисел и одно число val. Нужно убрать все копии val в том же массиве, без второго, и вернуть, сколько чисел осталось. Оставшиеся числа должны стоять в начале массива, в любом порядке; что лежит после них, неважно. Наш пример: ${list(NUMS)}, val = ${VAL} → ${KEPT.length}, и массив начинается с ${list(KEPT)}.`,
  ),
  example: T(
    `${list(NUMS)}, val = ${VAL}. Both pointers walk right: read looks at every number, write marks where the next number we keep goes. Every ${VAL} is skipped.`,
    `${list(NUMS)}, val = ${VAL}. Оба указателя идут вправо: read смотрит на каждое число, write отмечает, куда встанет следующее оставленное. Каждое число ${VAL} пропускаем.`,
  ),
  why: {
    en: [
      'Left of write lie exactly the numbers kept so far: each number that is not val is copied to write, and write moves on. So everything left of write is already a finished part of the answer.',
      'write moves at most once per step of read, so it never gets ahead of read. A copy only overwrites a cell read has already looked at: no number is lost before it is checked.',
      'When read reaches the end, every number has been checked once. write is how many are left, and the first write cells hold them.',
    ],
    ru: [
      'Левее write лежат ровно те числа, которые уже оставили: каждое число, не равное val, копируется в write, и write сдвигается. Значит, всё левее write — уже готовая часть ответа.',
      'write сдвигается не больше раза за шаг read, поэтому никогда не обгоняет read. Копия затирает только ячейку, которую read уже посмотрел: ни одно число не теряется до проверки.',
      'Когда read дошёл до конца, каждое число проверено один раз. write — сколько чисел осталось, и они лежат в первых write ячейках.',
    ],
  },
  complexity: T(
    'Time O(n): read passes the array once, and each step does at most one copy. Memory O(1): the numbers move inside the same array.',
    'Время O(n): read проходит массив один раз, на каждом шаге — не больше одной копии. Память O(1): числа переставляются в том же массиве.',
  ),
  code: [
    'function removeElement(nums, val):',
    '    write = 0',
    '    for read from 0 to len(nums) - 1:',
    '        if nums[read] != val:',
    '            nums[write] = nums[read]',
    '            write = write + 1',
    '    return write',
  ],
  legend: [
    ['done', T('kept: the answer so far', 'оставлены: ответ на данный момент')],
    ['cur', T('being read', 'читаем')],
    ['alt', T('just copied here', 'сюда только что скопировали')],
    ['out', T('equals val: skipped', 'равно val: пропущено')],
    ['fr', T('already copied left', 'уже скопировано левее')],
    ['new', T('not read yet', 'ещё не прочитаны')],
  ],
  frames,
  render(view) {
    const a = array({ values: view.nums, states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg, `${list(NUMS)}, val = ${VAL}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const count = Number(last.vars.find(([k]) => k === 'write')?.[1]);
    // Any order is fine, so compare the kept numbers sorted.
    const sorted = (a: readonly number[]): string => list([...a].sort((x, y) => x - y));
    const got = sorted(last.view.nums.slice(0, count));
    const want = sorted(KEPT);
    return last.line === 6 && count === KEPT.length && got === want
      ? { ok: true }
      : { ok: false, msg: `returned ${count} with ${got}, brute force ${KEPT.length} with ${want}` };
  },
};

export default walkthrough;
