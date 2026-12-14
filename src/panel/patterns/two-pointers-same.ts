import { T, svg, array, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const NUMS = [1, 1, 2, 3, 3, 3, 4];

type View = { nums: number[]; states: CellState[]; ptrs: [number | null, string][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums = [...NUMS];
  let read: number | null = null;
  let write: number | null = null;
  let copied: number | null = null;
  let finished = false;
  const vars = (): [string, string][] => [['write', show(write)], ['read', show(read)], ['nums', show(nums)]];
  const view = (): View => ({
    nums: [...nums],
    states: nums.map((_, k): CellState => {
      if (k === copied) return 'alt';
      if (write !== null && k < write) return 'done';
      if (!finished && k === read) return 'cur';
      return finished || (read !== null && k < read) ? 'out' : 'new';
    }),
    ptrs: [[read, 'read'], [write, 'write']],
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  write = 1;
  push(
    1,
    `nums[0] = ${nums[0]} is always kept, so the next kept value goes to index 1`,
    `nums[0] = ${nums[0]} остаётся всегда, поэтому следующее оставленное значение встанет в ячейку 1`,
  );
  for (let k = 1; k < nums.length; k++) {
    read = k;
    const v = nums[read] ?? 0;
    push(
      2,
      k === 1 ? `read starts at index 1: nums[1] = ${v}` : `read moves to index ${k}: nums[${k}] = ${v}`,
      k === 1 ? `read начинает с индекса 1: nums[1] = ${v}` : `read переходит на индекс ${k}: nums[${k}] = ${v}`,
    );
    const last = nums[write - 1] ?? 0;
    if (v === last) {
      push(
        3,
        `${v} equals the last kept value ${last}: a duplicate, skip it`,
        `${v} равно последнему оставленному значению ${last}: это повтор, пропускаем`,
      );
      continue;
    }
    push(3, `${v} differs from the last kept value ${last}: keep it`, `${v} отличается от последнего оставленного значения ${last}: оставляем`);
    nums[write] = v;
    copied = write;
    push(4, `Copy ${v} into nums[${write}], right after the kept part`, `Копируем ${v} в nums[${write}], сразу за оставленной частью`);
    copied = null;
    write++;
    push(
      5,
      `write = ${write}: the kept part is now [${nums.slice(0, write).join(', ')}]`,
      `write = ${write}: оставленная часть теперь [${nums.slice(0, write).join(', ')}]`,
    );
  }
  finished = true;
  push(2, `read was at the last index, ${read}: the loop ends`, `read дошёл до последнего индекса ${read}: цикл закончен`);
  const kept = nums.slice(0, write).join(', ');
  push(
    6,
    `Return ${write}: the first ${write} cells, [${kept}], are the unique values`,
    `Возвращаем ${write}: в первых ${write} ячейках — уникальные значения [${kept}]`,
  );
  return f;
}

const variant: Variant<View> = {
  id: 'same',
  label: T('Same direction', 'В одну сторону'),
  example: T(
    `the sorted array [${NUMS.join(', ')}] has repeats. Remove them in place, without a second array: move the unique values to the front and return how many there are. Answer: 4, that is [1, 2, 3, 4].`,
    `в отсортированном массиве [${NUMS.join(', ')}] есть повторы. Убрать их на месте, без второго массива: уникальные значения сдвинуть в начало и вернуть, сколько их. Ответ: 4 — [1, 2, 3, 4].`,
  ),
  idea: T(
    'The same, but both pointers move the same way: one reads, the other marks where the next kept item goes. That rewrites the array in place, without a second array.',
    'То же, но оба указателя идут в одну сторону: один читает, другой отмечает, куда записать следующий нужный элемент. Так массив переписывают на месте, без второго массива.',
  ),
  how: {
    en: [
      'Reach for it to filter or compact an array in place: remove duplicates or a given value, move the zeroes to the end, partition by a condition.',
      'read visits every element once. write is the index where the next kept element goes.',
      'Keep the invariant: everything left of write is the answer so far. When nums[read] passes the test, copy it to nums[write] (swap instead, if the rest must survive) and move write on.',
      'When read reaches the end, write is the length of the answer. Whatever lies from write onwards is leftover.',
    ],
    ru: [
      'Подходит, чтобы отфильтровать или уплотнить массив на месте: убрать повторы или заданное значение, сдвинуть нули в конец, разделить по условию.',
      'read проходит каждый элемент один раз. write — индекс, куда встанет следующий оставленный элемент.',
      'Держи инвариант: всё левее write — ответ на данный момент. Если nums[read] проходит проверку, скопируй его в nums[write] (или обменяй, если остальное нужно сохранить) и сдвинь write.',
      'Когда read дойдёт до конца, write — длина ответа. Всё начиная с write — остатки.',
    ],
  },
  code: [
    'function removeDuplicates(nums):',
    '    write = 1',
    '    for read from 1 to len(nums) - 1:',
    '        if nums[read] != nums[write - 1]:',
    '            nums[write] = nums[read]',
    '            write = write + 1',
    '    return write',
  ],
  legend: [
    ['done', T('kept: the answer so far', 'оставлены: ответ на данный момент')],
    ['cur', T('being read', 'читаем')],
    ['alt', T('just copied here', 'сюда только что скопировали')],
    ['out', T('skipped or leftover', 'пропущены или остатки')],
    ['new', T('not read yet', 'ещё не прочитаны')],
  ],
  frames,
  render(view) {
    const a = array({ values: view.nums, states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const get = (name: string): string => last.vars.find(([k]) => k === name)?.[1] ?? '';
    const count = Number(get('write'));
    const prefix = get('nums').slice(1, -1).split(', ').slice(0, count).join(', ');
    const want = [...new Set(NUMS)];
    return last.line === 6 && count === want.length && prefix === want.join(', ')
      ? { ok: true }
      : { ok: false, msg: `returned ${count} with [${prefix}], brute force ${want.length} with [${want.join(', ')}]` };
  },
};

export default variant;
