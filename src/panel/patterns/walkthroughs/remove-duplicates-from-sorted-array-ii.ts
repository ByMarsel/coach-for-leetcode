// 80. Remove Duplicates from Sorted Array II, on our own example: read and write move the same way, and a number
// is kept unless the kept part already ends with two of it, which one look at nums[write - 2] tells.
import { T, array, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [1, 1, 1, 2, 2, 3, 3, 3, 3];
// How many copies of a number may stay.
const K = 2;

// The comparison on the step that makes it: nums[read] against nums[write - 2], drawn as an arc between the two.
type Compare = { from: number; to: number; same: boolean };
type View = { nums: number[]; states: CellState[]; ptrs: [number | null, string][]; cmp: Compare | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums = [...NUMS];
  let write: number | null = null;
  let read: number | null = null;
  let copied: number | null = null;
  let cmp: Compare | null = null;
  let finished = false;
  // The kept cell nums[read] is compared with; there is none while fewer than two numbers are kept.
  const back = (): number | null => (write !== null && write >= K ? write - K : null);
  const at = (i: number | null): number | null => (i === null ? null : (nums[i] ?? null));
  const vars = (): [string, string][] => [
    ['write', show(write)],
    ['read', show(read)],
    ['nums[read]', show(at(read))],
    ['nums[write - 2]', show(at(back()))],
    ['nums', show(nums)],
  ];
  const view = (): View => ({
    nums: [...nums],
    states: nums.map((_, k): CellState => {
      if (k === copied) return 'alt';
      if (cmp && k === cmp.from) return 'cur';
      if (write !== null && k < write) return 'done';
      if (!finished && k === read) return 'cur';
      return finished || (read !== null && k < read) ? 'out' : 'new';
    }),
    ptrs: [
      [read, 'read'],
      [write, 'write'],
      // Without spaces, so it stays apart from «read, write» two cells to its right.
      [back(), 'write-2'],
    ],
    cmp,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };
  const kept = (): string => `[${nums.slice(0, write ?? 0).join(', ')}]`;

  write = 0;
  push(1, 'write = 0: nothing is kept yet', 'write = 0: пока ничего не оставили');
  for (let k = 0; k < nums.length; k++) {
    read = k;
    const v = nums[k] ?? 0;
    push(
      2,
      k === 0 ? `read starts at index 0: nums[0] = ${v}` : `read moves to index ${k}: nums[${k}] = ${v}`,
      k === 0 ? `read начинает с индекса 0: nums[0] = ${v}` : `read переходит на индекс ${k}: nums[${k}] = ${v}`,
    );
    if (write < K) {
      push(3, `write = ${write} < 2: the first two numbers are always kept`, `write = ${write} < 2: первые два числа оставляем всегда`);
    } else {
      const from = write - K;
      const u = nums[from] ?? 0;
      cmp = { from, to: k, same: v === u };
      if (v === u) {
        push(
          3,
          `nums[${k}] = ${v} equals nums[write - 2] = nums[${from}] = ${u}: two ${v}s are kept already, a third is too many — skip it`,
          `nums[${k}] = ${v} равно nums[write - 2] = nums[${from}] = ${u}: число ${v} уже оставлено дважды, третье лишнее — пропускаем`,
        );
        cmp = null;
        continue;
      }
      push(
        3,
        `nums[${k}] = ${v} differs from nums[write - 2] = nums[${from}] = ${u}: at most one ${v} is kept so far — keep it`,
        `nums[${k}] = ${v} не равно nums[write - 2] = nums[${from}] = ${u}: число ${v} пока оставлено не больше одного раза — оставляем`,
      );
      cmp = null;
    }
    nums[write] = v;
    copied = write;
    push(
      4,
      write === k
        ? `Copy ${v} into nums[${write}]: the same cell, read has not run ahead of write yet`
        : `Copy ${v} into nums[${write}], right after the kept part`,
      write === k
        ? `Копируем ${v} в nums[${write}]: в ту же ячейку, read ещё не обогнал write`
        : `Копируем ${v} в nums[${write}], сразу за оставленной частью`,
    );
    copied = null;
    write++;
    push(5, `write = ${write}: the kept part is now ${kept()}`, `write = ${write}: оставленная часть теперь ${kept()}`);
  }
  finished = true;
  push(2, `read was at the last index, ${read}: the loop ends`, `read дошёл до последнего индекса ${read}: цикл закончен`);
  push(
    6,
    `Return ${write}: the first ${write} cells, ${kept()}, hold every number at most twice`,
    `Возвращаем ${write}: в первых ${write} ячейках, ${kept()}, каждое число не больше двух раз`,
  );
  return f;
}

// The arc and its sign sit above the index row; the cells and the pointers go below them.
const Y = 60;

const walkthrough: Walkthrough<View> = {
  slug: 'remove-duplicates-from-sorted-array-ii',
  pattern: 'two-pointers',
  titleRu: 'Удаление дубликатов из отсортированного массива II',
  hook: T('Keep nums[read] unless it equals nums[write - 2], so at most two copies stay: O(n), in place.', 'Берём nums[read], если он не равен nums[write - 2], — остаётся не больше двух копий, O(n).'),
  retold: T(
    `You get an array of numbers sorted from smallest to largest. Rewrite it in place so that every number appears at most twice, keeping the order, and return how many numbers are left; whatever lies after them does not matter. Our example: [${NUMS.join(', ')}] → 6, and the array starts with [1, 1, 2, 2, 3, 3].`,
    `Дан массив чисел, отсортированный по возрастанию. Нужно переписать его на месте так, чтобы каждое число встречалось не больше двух раз, не меняя порядок, и вернуть, сколько чисел осталось; что лежит дальше, неважно. Наш пример: [${NUMS.join(', ')}] → 6, и массив начинается с [1, 1, 2, 2, 3, 3].`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. read visits every number, write marks where the next kept one goes. A number is kept when it differs from nums[write - 2].`,
    `[${NUMS.join(', ')}]. read проходит каждое число, write отмечает, куда встанет следующее оставленное. Число оставляем, если оно не равно nums[write - 2].`,
  ),
  why: {
    en: [
      'Everything left of write is the answer so far, and it is sorted. If nums[read] equals nums[write - 2], it equals everything between them too, so the answer already ends with two copies of it, and a third is one too many.',
      'The neighbour is not enough: equal neighbours only say that the number repeats, not how many copies are already kept. In 1, 1, 1 the second and the third 1 look the same next to their neighbours, yet only the third must go. nums[write - 2] counts for us.',
      'At most k times: keep the first k numbers and compare with nums[write - k]. With k = 1 this is problem 26, Remove Duplicates from Sorted Array.',
    ],
    ru: [
      'Всё левее write — уже ответ, и он отсортирован. Если nums[read] равно nums[write - 2], то оно равно и всему между ними: ответ уже кончается двумя такими числами, и третье лишнее.',
      'Соседа мало: равные соседи говорят только, что число повторяется, а не сколько раз его уже оставили. В 1, 1, 1 вторая и третья единица рядом с соседом выглядят одинаково, но убрать нужно только третью. nums[write - 2] считает за нас.',
      'Не больше k раз: первые k чисел оставляем, а сравниваем с nums[write - k]. При k = 1 это задача 26, Remove Duplicates from Sorted Array.',
    ],
  },
  complexity: T(
    'Time O(n): read passes the array once, and each step is one comparison and at most one copy. Memory O(1): the array is rewritten in place, with only two indices on the side.',
    'Время O(n): read проходит массив один раз, на каждом шаге — одно сравнение и не больше одного копирования. Память O(1): массив переписываем на месте, сбоку только два индекса.',
  ),
  code: [
    'function removeDuplicates(nums):',
    '    write = 0',
    '    for read from 0 to len(nums) - 1:',
    '        if write < 2 or nums[read] != nums[write - 2]:',
    '            nums[write] = nums[read]',
    '            write = write + 1',
    '    return write',
  ],
  legend: [
    ['done', T('kept: the answer so far', 'оставлены: ответ на данный момент')],
    ['cur', T('nums[read] and the nums[write - 2] it is compared with', 'nums[read] и nums[write - 2], с которым его сравниваем')],
    ['alt', T('just copied here', 'сюда только что скопировали')],
    ['out', T('skipped or leftover', 'пропущены или остатки')],
    ['new', T('not read yet', 'ещё не прочитаны')],
  ],
  frames,
  render(view) {
    const a = array({ values: view.nums, states: view.states, y: Y, ptrs: view.ptrs });
    let s = a.svg;
    if (view.cmp) {
      const { from, to, same } = view.cmp;
      const x1 = a.X(from) + a.w / 2;
      const x2 = a.X(to) + a.w / 2;
      const top = Y - 22;
      s += edge(x1, top, x2, top, 'cur', { curve: -36 });
      // The arc peaks half the curve above its ends; the sign sits just over the peak.
      s += text((x1 + x2) / 2, top - 18 - 9, same ? '=' : '≠', 'th');
    }
    return svg(Y + 80, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const get = (name: string): string => last.vars.find(([k]) => k === name)?.[1] ?? '';
    const count = Number(get('write'));
    const prefix = get('nums').slice(1, -1).split(', ').slice(0, count).join(', ');
    const want = NUMS.filter((v, i) => NUMS.slice(0, i).filter((u) => u === v).length < K);
    return last.line === 6 && count === want.length && prefix === want.join(', ')
      ? { ok: true }
      : { ok: false, msg: `returned ${count} with [${prefix}], brute force ${want.length} with [${want.join(', ')}]` };
  },
};

export default walkthrough;
