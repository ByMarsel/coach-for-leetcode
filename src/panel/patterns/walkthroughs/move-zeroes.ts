// 283. Move Zeroes, on our own example: read and write both walk right, and each non-zero number swaps into place at write.
import { T, array, edge, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [0, 4, 0, 0, 7, 2];
const WANT = [...NUMS.filter((v) => v !== 0), ...NUMS.filter((v) => v === 0)];
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;

// The cells sit low enough for a swap arc to pass over the index numbers.
const Y = 60;
const H = 40;

type View = {
  nums: number[];
  states: CellState[];
  ptrs: [number | null, string][];
  // The two cells swapped at this step, [write, read]: an arc with arrows joins them.
  swap: [number, number] | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums = [...NUMS];
  let write: number | null = null;
  let read: number | null = null;
  let swap: [number, number] | null = null;
  let finished = false;
  const vars = (): [string, string][] => [
    ['write', show(write)],
    ['read', show(read)],
    ['nums', show(nums)],
  ];
  const view = (): View => ({
    nums: [...nums],
    states: nums.map((_, k): CellState => {
      if (swap?.includes(k)) return 'alt';
      if (write !== null && k < write) return 'done';
      if (finished) return 'out';
      if (k === read) return 'cur';
      // Everything read so far that is not left of write is a zero waiting to be pushed further right.
      return read !== null && k < read ? 'out' : 'new';
    }),
    ptrs: [
      [read, 'read'],
      [write, 'write'],
    ],
    swap,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  write = 0;
  push(1, 'write = 0: the next non-zero number goes to index 0', 'write = 0: следующее ненулевое число встанет в ячейку 0');
  for (let k = 0; k < nums.length; k++) {
    read = k;
    const v = nums[k] ?? 0;
    push(
      2,
      k === 0 ? `read starts at index 0: nums[0] = ${v}` : `read moves to index ${k}: nums[${k}] = ${v}`,
      k === 0 ? `read начинает с индекса 0: nums[0] = ${v}` : `read переходит на индекс ${k}: nums[${k}] = ${v}`,
    );
    if (v === 0) {
      push(
        3,
        `nums[${k}] is a zero: leave it, write stays at ${write}`,
        `nums[${k}] — ноль: не трогаем, write остаётся на ${write}`,
      );
      continue;
    }
    push(3, `${v} is not a zero: it goes to index write = ${write}`, `${v} — не ноль: ставим его в ячейку write = ${write}`);
    const w = write;
    const old = nums[w] ?? 0;
    nums[w] = v;
    nums[k] = old;
    if (w === k) {
      push(
        4,
        `write = read = ${k}: ${v} swaps with itself and stays where it is`,
        `write = read = ${k}: ${v} меняется само с собой и остаётся на месте`,
      );
    } else {
      swap = [w, k];
      push(
        4,
        `Swap nums[${w}] and nums[${k}]: ${v} moves left to index ${w}, ${old === 0 ? 'the zero' : old} moves right to index ${k}`,
        `Меняем nums[${w}] и nums[${k}]: ${v} уходит влево в ячейку ${w}, ${old === 0 ? 'ноль' : old} — вправо в ячейку ${k}`,
      );
      swap = null;
    }
    write++;
    push(
      5,
      `write = ${write}: the non-zero part is now ${list(nums.slice(0, write))}`,
      `write = ${write}: ненулевая часть теперь ${list(nums.slice(0, write))}`,
    );
  }
  finished = true;
  push(2, `read was at the last index, ${read}: the loop ends`, `read дошёл до последнего индекса ${read}: цикл закончен`);
  push(
    6,
    `Return ${list(nums)}: the non-zero numbers in their old order, then the zeroes`,
    `Возвращаем ${list(nums)}: ненулевые числа в прежнем порядке, за ними нули`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'move-zeroes',
  pattern: 'two-pointers',
  titleRu: 'Перемещение нулей',
  hook: T('A write pointer swaps each non-zero number forward, leaving the zeroes behind: O(n).', 'Указатель write переставляет каждое ненулевое число вперёд, нули остаются позади, — O(n).'),
  retold: T(
    `You get an array of numbers. Move every zero to the end and keep the other numbers in the order they were in. Do it inside the same array, without a second one. Our example: ${list(NUMS)} → ${list(WANT)}.`,
    `Дан массив чисел. Нужно сдвинуть все нули в конец, а остальные числа оставить в прежнем порядке. Делать это нужно в том же массиве, без второго. Наш пример: ${list(NUMS)} → ${list(WANT)}.`,
  ),
  example: T(
    `${list(NUMS)}. Both pointers walk right: read looks at every number, write marks where the next non-zero one goes.`,
    `${list(NUMS)}. Оба указателя идут вправо: read смотрит на каждое число, write отмечает, куда встанет следующее ненулевое.`,
  ),
  why: {
    en: [
      'Left of write lie only the non-zero numbers met so far, in the order read met them. Each new one is put right after them, so the order cannot change.',
      'Between write and read lie only zeroes. So the swap always trades a zero for the number at read, and no non-zero number is lost or jumps over another.',
      'When read reaches the end, every non-zero number is left of write, and every cell from write onwards holds a zero.',
    ],
    ru: [
      'Левее write лежат только встреченные ненулевые числа, в том порядке, в каком их встретил read. Каждое новое встаёт сразу за ними, поэтому порядок не меняется.',
      'Между write и read лежат только нули. Значит, обмен всегда меняет ноль на число под read: ни одно ненулевое число не теряется и не перепрыгивает другое.',
      'Когда read дошёл до конца, все ненулевые числа левее write, а во всех ячейках начиная с write — нули.',
    ],
  },
  complexity: T(
    'Time O(n): read passes the array once, and each step does at most one swap. Memory O(1): the numbers move inside the same array.',
    'Время O(n): read проходит массив один раз, на каждом шаге — не больше одного обмена. Память O(1): числа переставляются в том же массиве.',
  ),
  code: [
    'function moveZeroes(nums):',
    '    write = 0',
    '    for read from 0 to len(nums) - 1:',
    '        if nums[read] != 0:',
    '            swap nums[write] and nums[read]',
    '            write = write + 1',
    '    return nums',
  ],
  legend: [
    ['done', T('non-zero, in place', 'не ноль, уже на месте')],
    ['cur', T('being read', 'читаем')],
    ['alt', T('just swapped', 'только что поменялись')],
    ['out', T('zeroes', 'нули')],
    ['new', T('not read yet', 'ещё не прочитаны')],
  ],
  frames,
  render(view) {
    const a = array({ values: view.nums, states: view.states, ptrs: view.ptrs, y: Y, h: H });
    let s = a.svg;
    if (view.swap) {
      const [w, r] = view.swap;
      const x1 = a.X(w) + a.w / 2;
      const x2 = a.X(r) + a.w / 2;
      // One arc with a head at each end: the two numbers trade places.
      s += edge(x1, Y - 22, x2, Y - 22, 'alt', { arrow: true, curve: -30 });
      s += edge(x2, Y - 22, x1, Y - 22, 'alt', { arrow: true, curve: 30 });
    }
    return svg(Y + H + 44, s, list(NUMS));
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.vars.find(([k]) => k === 'nums')?.[1];
    return last.line === 6 && got === list(WANT) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${list(WANT)}` };
  },
};

export default walkthrough;
