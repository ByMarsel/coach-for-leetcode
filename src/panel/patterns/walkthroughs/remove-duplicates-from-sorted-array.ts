// 26. Remove Duplicates from Sorted Array, on our own example: read and write both walk right, and a number is
// written only when it differs from the last one written.
import { T, array, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [1, 1, 2, 3, 3, 3, 5];
const UNIQUE = [...new Set(NUMS)];
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;

// The cells sit low enough for an arc and its label to pass over the index numbers.
const Y = 64;
const H = 40;
const ARC = Y - 22;

type View = {
  nums: number[];
  states: CellState[];
  ptrs: [number | null, string][];
  // Comparing nums[read] with the last number written, [write - 1, read]: an arc joins the two, marked = or ≠.
  compare: [number, number] | null;
  // Writing nums[read] into nums[write], [read, write]: an arrow from where the number is read to where it goes.
  copy: [number, number] | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums = [...NUMS];
  let write: number | null = null;
  let read: number | null = null;
  let compare: [number, number] | null = null;
  let copy: [number, number] | null = null;
  let finished = false;
  const at = (i: number | null): number | null => (i === null ? null : (nums[i] ?? null));
  const vars = (): [string, string][] => [
    ['write', show(write)],
    ['read', show(read)],
    ['nums[read]', show(at(read))],
    ['nums[write - 1]', show(write === null ? null : at(write - 1))],
    ['nums', show(nums)],
  ];
  const view = (): View => ({
    nums: [...nums],
    states: nums.map((_, k): CellState => {
      if (copy?.[1] === k) return 'alt';
      if (write !== null && k < write) return 'done';
      if (finished) return 'out';
      if (k === read) return 'cur';
      // Read already and not part of the answer: a repeat that was skipped, or a number already written further left.
      return read !== null && k < read ? 'out' : 'new';
    }),
    ptrs: [
      [read, 'read'],
      [write, 'write'],
    ],
    compare,
    copy,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  write = 1;
  push(
    1,
    `nums[0] = ${nums[0]} is the first number, so it is new: it stays, and the next new number goes to index 1`,
    `nums[0] = ${nums[0]} — первое число, значит, новое: оно остаётся, а следующее новое встанет в ячейку 1`,
  );
  for (let k = 1; k < nums.length; k++) {
    read = k;
    const v = nums[k] ?? 0;
    push(
      2,
      k === 1 ? `read starts at index 1: nums[1] = ${v}` : `read moves to index ${k}: nums[${k}] = ${v}`,
      k === 1 ? `read начинает с индекса 1: nums[1] = ${v}` : `read переходит на индекс ${k}: nums[${k}] = ${v}`,
    );
    const last = nums[write - 1] ?? 0;
    compare = [write - 1, k];
    if (v === last) {
      push(
        3,
        `${v} = ${last}, the last number written: a repeat, skip it. write stays at ${write}`,
        `${v} = ${last}, последнему записанному: это повтор, пропускаем. write остаётся на ${write}`,
      );
      compare = null;
      continue;
    }
    push(
      3,
      `${v} ≠ ${last}, the last number written: ${v} is new, write it`,
      `${v} ≠ ${last}, последнему записанному: ${v} — новое число, записываем`,
    );
    compare = null;
    nums[write] = v;
    copy = [k, write];
    push(
      4,
      `Write ${v} into nums[${write}], right after the unique numbers`,
      `Записываем ${v} в nums[${write}], сразу за уникальными числами`,
    );
    copy = null;
    write++;
    push(
      5,
      `write = ${write}: the unique numbers are now ${list(nums.slice(0, write))}`,
      `write = ${write}: уникальные числа теперь ${list(nums.slice(0, write))}`,
    );
  }
  finished = true;
  push(2, `read was at the last index, ${read}: the loop ends`, `read дошёл до последнего индекса ${read}: цикл закончен`);
  push(
    6,
    `Return ${write}: the first ${write} cells hold ${list(nums.slice(0, write))}, each number once`,
    `Возвращаем ${write}: в первых ${write} ячейках — ${list(nums.slice(0, write))}, каждое число по одному разу`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'remove-duplicates-from-sorted-array',
  pattern: 'two-pointers',
  titleRu: 'Удаление дубликатов из отсортированного массива',
  hook: T('Write a number only when it differs from the last one written: one pass, O(n), in place.', 'Записываем число, только если оно отличается от последнего записанного: один проход, O(n).'),
  retold: T(
    `You get a non-empty array of numbers sorted in ascending order. Leave each number once at the start of the same array, in the same order, without a second array, and return how many there are. What lies after them does not matter. Our example: ${list(NUMS)} → ${UNIQUE.length}, with ${list(UNIQUE)} at the start.`,
    `Дан непустой массив чисел, отсортированный по возрастанию. Нужно оставить каждое число по одному разу в начале этого же массива, в том же порядке, без второго массива, и вернуть, сколько их. Что лежит после них — неважно. Наш пример: ${list(NUMS)} → ${UNIQUE.length}, в начале ${list(UNIQUE)}.`,
  ),
  example: T(
    `${list(NUMS)}. Both pointers walk right: read looks at every number, write marks where the next new one goes. A number is new when it differs from the last one written.`,
    `${list(NUMS)}. Оба указателя идут вправо: read смотрит на каждое число, write отмечает, куда встанет следующее новое. Число новое, если оно не равно последнему записанному.`,
  ),
  why: {
    en: [
      'The array is sorted, so equal numbers stand next to each other. A repeat can only follow its own number, so comparing with the last number written is enough: no need to look further back.',
      'Left of write lies each number met so far, once and in ascending order. A new number is larger than all of them, so it goes right after them, at nums[write].',
      'When a number is written, write is never to the right of read, so a write only covers a cell that has already been read. No number still to be read is lost.',
    ],
    ru: [
      'Массив отсортирован, поэтому равные числа стоят подряд. Повтор может идти только сразу за своим числом, значит, хватает сравнения с последним записанным: дальше назад смотреть не нужно.',
      'Левее write лежит каждое встреченное число по одному разу, по возрастанию. Новое число больше их всех, поэтому встаёт сразу за ними, в nums[write].',
      'Когда число записывается, write никогда не правее read, поэтому запись затирает только уже прочитанную ячейку. Ни одно непрочитанное число не теряется.',
    ],
  },
  complexity: T(
    'Time O(n): read passes the array once, and each step does one comparison and at most one write. Memory O(1): two indices, and the numbers are rewritten inside the same array.',
    'Время O(n): read проходит массив один раз, на каждом шаге — одно сравнение и не больше одной записи. Память O(1): два индекса, числа переписываются в том же массиве.',
  ),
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
    ['done', T('unique, in place', 'уникальные, уже на месте')],
    ['cur', T('being read', 'читаем')],
    ['alt', T('just written here', 'сюда только что записали')],
    ['out', T('repeats and leftovers', 'повторы и остатки')],
    ['new', T('not read yet', 'ещё не прочитаны')],
  ],
  frames,
  render(view) {
    const a = array({ values: view.nums, states: view.states, ptrs: view.ptrs, y: Y, h: H });
    const mid = (i: number): number => a.X(i) + a.w / 2;
    let s = a.svg;
    if (view.compare) {
      const [last, read] = view.compare;
      const same = view.nums[last] === view.nums[read];
      // A plain arc, no arrow: the two numbers are only compared. Its top is half the curve above the ends.
      s += edge(mid(last), ARC, mid(read), ARC, 'cur', { curve: -30 });
      s += text((mid(last) + mid(read)) / 2, ARC - 25, `${view.nums[read]} ${same ? '=' : '≠'} ${view.nums[last]}`, 'th');
    }
    if (view.copy) {
      const [from, to] = view.copy;
      // From read on the right back to write on the left: the arc bows up and ends in an arrow.
      if (from !== to) s += edge(mid(from), ARC, mid(to), ARC, 'alt', { arrow: true, curve: 30 });
    }
    return svg(Y + H + 44, s, list(NUMS));
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const get = (name: string): string => last.vars.find(([k]) => k === name)?.[1] ?? '';
    const count = Number(get('write'));
    const prefix = list(last.view.nums.slice(0, count));
    return last.line === 6 && count === UNIQUE.length && prefix === list(UNIQUE)
      ? { ok: true }
      : { ok: false, msg: `returned ${count} with ${prefix}, brute force ${UNIQUE.length} with ${list(UNIQUE)}` };
  },
};

export default walkthrough;
