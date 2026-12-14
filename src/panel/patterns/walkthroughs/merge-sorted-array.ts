// 88. Merge Sorted Array, on our own example: three pointers fill nums1 from the end, the larger tail number goes first.
import { T, array, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const A = [2, 5, 8];
const B = [1, 6, 9];
const M = A.length;
const N = B.length;

// nums2 on top pours into nums1 below; the pointers hang under their rows.
const X0 = 72;
const Y2 = 24;
const Y1 = 156;
const H = 40;
// Arrows end above the index of the cell they fill.
const LAND = Y1 - 20;
// An arrow from nums2 starts under the j label.
const LIFT = Y2 + H + 40;

type Slot = number | null;
// The number being placed: which array and index it comes from and where it goes.
type Move = { from: 'nums1' | 'nums2'; at: number; to: number };
type View = { nums1: Slot[]; s1: CellState[]; s2: CellState[]; i: number; j: number; write: number; move: Move | null; done: boolean };

const showSlots = (a: readonly Slot[]): string => `[${a.map((v) => (v === null ? '_' : v)).join(', ')}]`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums1: Slot[] = [...A, ...B.map(() => null)];
  let i: number | null = null;
  let j: number | null = null;
  let write: number | null = null;
  // Cells of nums1 whose number was copied further right; it stays there until write reaches it.
  const moved = new Set<number>();
  let comparing = false;
  let move: Move | null = null;
  let written = -1;
  let done = false;
  const vars = (): [string, string][] => [
    ['i', show(i)],
    ['j', show(j)],
    ['write', show(write)],
    ['nums1', showSlots(nums1)],
  ];
  const view = (): View => ({
    nums1: [...nums1],
    s1: nums1.map((v, k): CellState => {
      if (k === written) return 'alt';
      if (done || (write !== null && k > write)) return 'done';
      if (move?.from === 'nums1' && k === move.at) return 'cur';
      if (moved.has(k)) return 'out';
      if (i !== null && k <= i) return comparing && k === i ? 'cur' : 'fr';
      if (i === null && k < M) return 'fr';
      return v === null ? 'new' : 'out';
    }),
    s2: B.map((_, k): CellState => {
      if (move?.from === 'nums2' && k === move.at) return 'cur';
      if (j !== null && k > j) return 'out';
      return comparing && k === j ? 'cur' : 'fr';
    }),
    i: i ?? -1,
    j: j ?? -1,
    write: write ?? -1,
    move,
    done,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  i = M - 1;
  push(1, `i starts at the last number of nums1, ${A[i]}`, `i — на последнем числе nums1, ${A[i]}`);
  j = N - 1;
  push(2, `j starts at the last number of nums2, ${B[j]}`, `j — на последнем числе nums2, ${B[j]}`);
  write = M + N - 1;
  push(
    3,
    `write starts at the last cell of nums1, index ${write}: the largest number goes there`,
    `write — на последней ячейке nums1, индекс ${write}: туда встанет самое большое число`,
  );
  while (j >= 0) {
    written = -1;
    push(4, `j = ${j}: nums2 still has numbers to place`, `j = ${j}: в nums2 ещё есть числа`);
    comparing = true;
    const b = B[j] ?? 0;
    const a = i >= 0 ? (nums1[i] ?? 0) : null;
    if (a !== null && a > b) {
      push(5, `${a} > ${b}: ${a} is the largest number left`, `${a} > ${b}: ${a} — самое большое из оставшихся`);
      comparing = false;
      move = { from: 'nums1', at: i, to: write };
      nums1[write] = a;
      written = write;
      push(6, `${a} moves from nums1[${i}] to nums1[${write}]`, `${a} переезжает из nums1[${i}] в nums1[${write}]`);
      move = null;
      moved.add(i);
      i--;
      push(
        7,
        i >= 0
          ? `i moves left to ${nums1[i]}. The old ${a} stays in its cell until write gets there`
          : 'i moves past the start: nums1 has no numbers left to place',
        i >= 0
          ? `i сдвигается влево, на ${nums1[i]}. Старая ${a} лежит в ячейке, пока туда не дойдёт write`
          : 'i ушёл за начало: в nums1 больше нечего ставить',
      );
    } else {
      push(
        5,
        a === null ? `i = ${i}: nums1 has no numbers left, so ${b} from nums2 goes next` : `${a} is not greater than ${b}: ${b} from nums2 goes next`,
        a === null ? `i = ${i}: в nums1 чисел не осталось, следующим ставим ${b} из nums2` : `${a} не больше ${b}: следующим ставим ${b} из nums2`,
      );
      push(8, `${b} is the largest number left`, `${b} — самое большое из оставшихся`);
      comparing = false;
      move = { from: 'nums2', at: j, to: write };
      nums1[write] = b;
      written = write;
      push(9, `${b} moves from nums2[${j}] to nums1[${write}]`, `${b} переезжает из nums2[${j}] в nums1[${write}]`);
      move = null;
      j--;
      push(
        10,
        j >= 0 ? `j moves left to ${B[j]}` : 'j moves past the start: every number of nums2 is placed',
        j >= 0 ? `j сдвигается влево, на ${B[j]}` : 'j ушёл за начало: все числа nums2 расставлены',
      );
    }
    write--;
    push(
      11,
      write >= 0 ? `write moves left to index ${write}` : 'write moves past the start: every cell is filled',
      write >= 0 ? `write сдвигается влево, на индекс ${write}` : 'write ушёл за начало: все ячейки заполнены',
    );
  }
  written = -1;
  done = true;
  push(
    4,
    i >= 0 ? `j = -1: nums2 is used up, and ${showSlots(nums1.slice(0, i + 1))} is already in place` : 'j = -1: nums2 is used up, the loop ends',
    i >= 0 ? `j = -1: nums2 закончился, а ${showSlots(nums1.slice(0, i + 1))} уже на своих местах` : 'j = -1: nums2 закончился, цикл завершён',
  );
  push(12, `nums1 = ${showSlots(nums1)}, sorted`, `nums1 = ${showSlots(nums1)}, всё по порядку`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'merge-sorted-array',
  pattern: 'two-pointers',
  titleRu: 'Слияние отсортированных массивов',
  hook: T('Fill nums1 from the end with the larger of the two last numbers, in place: O(m + n).', 'Заполняем nums1 с конца большим из двух последних чисел, прямо на месте, — O(m + n).'),
  retold: T(
    `You get two arrays sorted in ascending order. The first one ends with empty cells, exactly as many as there are numbers in the second. Merge the second array into the first, right inside it, so that the first stays sorted. Our example: [${A.join(', ')}, _, _, _] and [${B.join(', ')}] give [${[...A, ...B].sort((x, y) => x - y).join(', ')}].`,
    `Даны два массива, отсортированных по возрастанию. В конце первого — пустые ячейки, ровно столько, сколько чисел во втором. Нужно влить второй массив в первый, прямо в нём, чтобы первый остался отсортированным. Наш пример: [${A.join(', ')}, _, _, _] и [${B.join(', ')}] дают [${[...A, ...B].sort((x, y) => x - y).join(', ')}].`,
  ),
  example: T(
    `nums1 = [${A.join(', ')}, _, _, _] and nums2 = [${B.join(', ')}]. Three pointers walk from the right: i over the numbers of nums1, j over nums2, write over the cells to fill.`,
    `nums1 = [${A.join(', ')}, _, _, _] и nums2 = [${B.join(', ')}]. Три указателя идут справа налево: i по числам nums1, j по nums2, write по ячейкам, которые заполняем.`,
  ),
  why: {
    en: [
      'The largest number of all is the larger of the two last ones, and its place is the last cell. Then the same goes for the rest, so the result is filled from the end, one largest number at a time.',
      'Filling from the end never erases a number we still need: write is always to the right of i, so it lands only on an empty cell or on a number that has already moved.',
      'When nums2 runs out, the numbers left in nums1 are already in their places, so the loop stops there.',
    ],
    ru: [
      'Самое большое из всех чисел — большее из двух последних, и его место — последняя ячейка. Дальше то же самое с остальными, поэтому результат заполняем с конца, каждый раз самым большим из оставшихся.',
      'С конца мы не затираем ни одного числа, которое ещё нужно: write всегда правее i, поэтому попадает либо на пустую ячейку, либо на число, которое уже переехало.',
      'Когда nums2 закончился, оставшиеся числа nums1 уже стоят на своих местах, и цикл на этом останавливается.',
    ],
  },
  complexity: T(
    'Time O(m + n): each step puts one number in its place. Memory O(1): the merge happens inside nums1, without a third array.',
    'Время O(m + n): каждый шаг ставит на место одно число. Память O(1): сливаем прямо в nums1, без третьего массива.',
  ),
  code: [
    'function merge(nums1, m, nums2, n):',
    '    i = m - 1',
    '    j = n - 1',
    '    write = m + n - 1',
    '    while j >= 0:',
    '        if i >= 0 and nums1[i] > nums2[j]:',
    '            nums1[write] = nums1[i]',
    '            i = i - 1',
    '        else:',
    '            nums1[write] = nums2[j]',
    '            j = j - 1',
    '        write = write - 1',
    '    return nums1',
  ],
  legend: [
    ['fr', T('not placed yet', 'ещё не поставлены')],
    ['cur', T('compared or moving', 'сравниваем или переносим')],
    ['alt', T('just written', 'только что записано')],
    ['done', T('in its final place', 'на своём месте')],
    ['out', T('already moved', 'уже перенесено')],
    ['new', T('empty', 'пусто')],
  ],
  frames,
  render(view) {
    const top = array({
      values: B,
      states: view.s2,
      y: Y2,
      x0: X0,
      ptrs: view.done ? [] : [[view.j, 'j']],
    });
    const bottom = array({
      values: view.nums1.map((v) => (v === null ? '' : v)),
      states: view.s1,
      y: Y1,
      x0: X0,
      w: top.w,
      ptrs: view.done ? [] : [[view.i, 'i'], [view.write, 'write']],
    });
    const mid = (x: number): number => x + top.w / 2;
    let arrow = '';
    const m = view.move;
    if (m?.from === 'nums2') {
      arrow = edge(mid(top.X(m.at)), LIFT, mid(bottom.X(m.to)), LAND, 'alt', { arrow: true });
    } else if (m?.from === 'nums1') {
      // A number of nums1 hops right along its own row, over the indices.
      arrow = edge(mid(bottom.X(m.at)), LAND, mid(bottom.X(m.to)), LAND, 'alt', { arrow: true, curve: -22, r1: 4 });
    }
    const labels = text(8, Y2 + H / 2, 'nums2', 'th', 'start') + text(8, Y1 + H / 2, 'nums1', 'th', 'start');
    return svg(Y1 + H + 40, labels + top.svg + bottom.svg + arrow, `${showSlots([...A, ...B.map(() => null)])} + [${B.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.vars.find(([k]) => k === 'nums1')?.[1];
    const want = `[${[...A, ...B].sort((x, y) => x - y).join(', ')}]`;
    return last.line === 12 && got === want ? { ok: true } : { ok: false, msg: `nums1 ${got}, brute force ${want}` };
  },
};

export default walkthrough;
