import { T, svg, text, array } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const A = [4, 6, 9];
const B = [1, 5, 7];
const M = A.length;
const N = B.length;
const X0 = 72;
// An empty slot at the end of nums1.
const EMPTY = null;

type Slot = number | null;
type View = { nums1: Slot[]; s1: CellState[]; s2: CellState[]; i: number; j: number; write: number | null; done: boolean };

const showSlots = (a: readonly Slot[]): string => `[${a.map((v) => (v === EMPTY ? '_' : v)).join(', ')}]`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums1: Slot[] = [...A, ...B.map(() => EMPTY)];
  let i: number | null = null;
  let j: number | null = null;
  let write: number | null = null;
  let written = -1;
  let comparing = false;
  let done = false;
  const vars = (): [string, string][] => [
    ['i', i === null ? '–' : String(i)],
    ['j', j === null ? '–' : String(j)],
    ['write', write === null ? '–' : String(write)],
    ['nums1', showSlots(nums1)],
  ];
  const view = (): View => ({
    nums1: [...nums1],
    s1: nums1.map((v, k): CellState => {
      if (k === written) return 'alt';
      if (write !== null && k > write) return 'done';
      if (done) return 'done';
      if (i !== null && k <= i) return comparing && k === i ? 'cur' : 'fr';
      if (i === null && k < M) return 'fr';
      return v === EMPTY ? 'new' : 'out';
    }),
    s2: B.map((_, k): CellState => {
      if (j !== null && k > j) return 'out';
      return comparing && k === j ? 'cur' : 'fr';
    }),
    i: i ?? -1,
    j: j ?? -1,
    write,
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
    `write starts at the very end, index ${write}: the largest number goes there`,
    `write — в самом конце, на индексе ${write}: туда встанет самое большое число`,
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
      nums1[write] = a;
      written = write;
      push(6, `Put ${a} at index ${write}`, `Ставим ${a} на индекс ${write}`);
      i--;
      push(
        7,
        i >= 0 ? `i moves left to ${nums1[i]}` : 'i moves past the start: nums1 has no numbers left to place',
        i >= 0 ? `i сдвигается влево, на ${nums1[i]}` : 'i ушёл за начало: в nums1 больше нечего ставить',
      );
    } else {
      push(
        5,
        a === null ? `i = ${i}: nums1 is used up, so take ${b} from nums2` : `${a} is not greater than ${b}: take ${b} from nums2`,
        a === null ? `i = ${i}: nums1 кончился, берём ${b} из nums2` : `${a} не больше ${b}: берём ${b} из nums2`,
      );
      push(8, `${b} is the largest number left`, `${b} — самое большое из оставшихся`);
      comparing = false;
      nums1[write] = b;
      written = write;
      push(9, `Put ${b} at index ${write}`, `Ставим ${b} на индекс ${write}`);
      j--;
      push(
        10,
        j >= 0 ? `j moves left to ${B[j]}` : 'j moves past the start: nums2 is used up',
        j >= 0 ? `j сдвигается влево, на ${B[j]}` : 'j ушёл за начало: nums2 закончился',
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
  push(12, `Return ${showSlots(nums1)}, sorted`, `Возвращаем ${showSlots(nums1)}, всё по порядку`);
  return f;
}

const variant: Variant<View> = {
  id: 'two-seq',
  label: T('Two arrays', 'Два массива'),
  example: T(
    `nums1 = [${A.join(', ')}, _, _, _] and nums2 = [${B.join(', ')}] are sorted. nums1 ends with ${N} empty cells, just enough for nums2. Move nums2 into them so that nums1 stays sorted. Answer: [1, 4, 5, 6, 7, 9].`,
    `nums1 = [${A.join(', ')}, _, _, _] и nums2 = [${B.join(', ')}] отсортированы. В конце nums1 ${N} пустые ячейки — как раз под nums2. Переложить туда nums2 так, чтобы nums1 остался отсортированным. Ответ: [1, 4, 5, 6, 7, 9].`,
  ),
  idea: T(
    'The same, but the pointers are in two different arrays, one in each. Move the one that is behind, and two sorted arrays are merged or compared in one pass.',
    'То же, но указатели стоят в двух разных массивах, по одному в каждом. Сдвигаем тот, что отстал, и так сливаем или сравниваем два отсортированных массива за один проход.',
  ),
  how: {
    en: [
      'Reach for it when two sorted sequences must be walked together: merging, intersecting, comparing.',
      'Put one pointer on each sequence. Each step, compare the two items and move the pointer whose item you used.',
      'If the result goes into one of the inputs, fill it from the end where the free space is, with a third pointer that marks where to write.',
      'The same walk side by side checks whether one string is a subsequence of another: move along the long string every step, and along the short one only when the letters match.',
    ],
    ru: [
      'Подходит, когда две отсортированные последовательности нужно пройти вместе: слить, пересечь, сравнить.',
      'Поставь по указателю на каждую. На каждом шаге сравни два элемента и сдвинь тот указатель, чей элемент использовал.',
      'Если результат пишется в один из входов, заполняй его с конца, где свободное место, третьим указателем — куда писать.',
      'Так же, проходя бок о бок, проверяют, является ли одна строка подпоследовательностью другой: по длинной строке шагай всегда, по короткой — только при совпадении букв.',
    ],
  },
  code: [
    'function mergeInto(nums1, m, nums2, n):',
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
    ['cur', T('being compared', 'сравниваем')],
    ['alt', T('just written', 'только что записано')],
    ['done', T('in its final place', 'на своём месте')],
    ['out', T('already moved', 'уже перенесено')],
    ['new', T('empty', 'пусто')],
  ],
  frames,
  render(view) {
    const top = array({
      values: view.nums1.map((v) => (v === EMPTY ? '' : v)),
      states: view.s1,
      y: 24,
      x0: X0,
      ptrs: view.done ? [] : [[view.i, 'i'], [view.write, 'write']],
    });
    const bottom = array({
      values: B,
      states: view.s2,
      y: 126,
      x0: X0,
      w: top.w,
      ptrs: view.done ? [] : [[view.j, 'j']],
    });
    const labels = text(8, 24 + 20, 'nums1', 'th', 'start') + text(8, 126 + 20, 'nums2', 'th', 'start');
    return svg(198, labels + top.svg + bottom.svg);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.vars.find(([k]) => k === 'nums1')?.[1];
    const want = `[${[...A, ...B].sort((a, b) => a - b).join(', ')}]`;
    return last.line === 12 && got === want ? { ok: true } : { ok: false, msg: `nums1 ${got}, brute force ${want}` };
  },
};

export default variant;
