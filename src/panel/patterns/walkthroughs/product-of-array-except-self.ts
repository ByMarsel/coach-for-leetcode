// 238. Product of Array Except Self, on our own example with a zero: products from the left, then from the right.
// The 0 is written into its own answer before it joins either product, so it gets 2 × 3 × 4 = 24 and every other answer 0.
import { T, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [2, 3, 0, 4];
const N = NUMS.length;
const X0 = 84;
const product = (xs: readonly number[]): number => xs.reduce((p, q) => p * q, 1);
const times = (xs: readonly number[]): string => (xs.length ? xs.join(' × ') : '1');

type View = { nums: CellState[]; answer: (number | null)[]; ans: CellState[]; i: number | null; left: string; right: string };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let n: number | null = null;
  let answer: number[] | null = null;
  let left: number | null = null;
  let right: number | null = null;
  let i: number | null = null;
  // 1 while the left-to-right pass runs, 2 for the right-to-left one, 3 at the end.
  let pass = 0;
  const vars = (): [string, string][] => [
    ['n', show(n)],
    ['answer', show(answer)],
    ['left', show(left)],
    ['right', show(right)],
    ['i', show(i)],
  ];
  const view = ({ wrote = false, leftNote = show(left), rightNote = show(right) }: { wrote?: boolean; leftNote?: string; rightNote?: string } = {}): View => ({
    nums: NUMS.map((_, k): CellState => {
      if (pass === 3 || i === null) return 'new';
      if (k === i) return 'cur';
      if (pass === 1) return k < i ? 'fr' : 'new';
      return k > i ? 'alt' : 'new';
    }),
    answer: answer ? [...answer] : NUMS.map(() => null),
    ans: NUMS.map((_, k): CellState => {
      if (!answer || pass === 0) return 'new';
      if (pass === 3) return 'done';
      if (wrote && k === i) return 'cur';
      if (pass === 1) return i !== null && k < i ? 'fr' : 'new';
      return i !== null && k > i ? 'done' : 'fr';
    }),
    i: pass === 3 ? null : i,
    left: leftNote,
    right: rightNote,
  });
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  n = N;
  push(1, view(), `${n} numbers, one of them 0`, `${n} числа, одно из них 0`);
  answer = NUMS.map(() => 1);
  push(2, view(), 'Fill answer with 1s: an empty product is 1', 'Заполняем answer единицами: пустое произведение равно 1');
  left = 1;
  push(3, view(), 'Nothing lies left of index 0 yet: left = 1', 'Левее индекса 0 ничего нет: left = 1');
  pass = 1;
  for (i = 0; i < N; i++) {
    const before = NUMS.slice(0, i);
    push(
      4,
      view(),
      i === 0 ? 'Left to right, start at index 0' : `Move right to index ${i}`,
      i === 0 ? 'Слева направо, начинаем с индекса 0' : `Шаг вправо, на индекс ${i}`,
    );
    answer[i] = left;
    const x = NUMS[i] ?? 1;
    push(
      5,
      view({ wrote: true }),
      i === 0
        ? 'Nothing is left of index 0: answer[0] = 1'
        : x === 0
          ? `Everything left of the 0: ${times(before)} = ${left}. The 0 is not in left yet: answer[${i}] = ${left}`
          : before.length === 1
            ? `Only ${left} is left of ${i}: answer[${i}] = ${left}`
            : `Everything left of ${i}: ${times(before)} = ${left}, so answer[${i}] = ${left}`,
      i === 0
        ? 'Левее индекса 0 ничего: answer[0] = 1'
        : x === 0
          ? `Всё левее нуля: ${times(before)} = ${left}. Самого 0 в left ещё нет: answer[${i}] = ${left}`
          : before.length === 1
            ? `Левее ${i} только ${left}: answer[${i}] = ${left}`
            : `Всё левее ${i}: ${times(before)} = ${left}, значит answer[${i}] = ${left}`,
    );
    const old = left;
    left *= x;
    const note = `${old} × ${x} = ${left}`;
    push(
      6,
      view({ wrote: true, leftNote: note }),
      x === 0 ? `Only now the 0 joins left: ${note}, and every index after it gets 0 from the left` : `Add nums[${i}] to left for the next index: ${note}`,
      x === 0 ? `Только теперь 0 входит в left: ${note}, и всем индексам правее слева достанется 0` : `Добавляем nums[${i}] в left для следующего индекса: ${note}`,
    );
  }
  i = null;
  right = 1;
  pass = 2;
  push(7, view(), 'Every answer[i] holds the product to its left. Now right = 1', 'В каждом answer[i] — произведение слева от него. Теперь right = 1');
  for (i = N - 1; i >= 0; i--) {
    const after = NUMS.slice(i + 1);
    push(
      8,
      view(),
      i === N - 1 ? `Right to left, start at index ${i}` : `Move left to index ${i}`,
      i === N - 1 ? `Справа налево, начинаем с индекса ${i}` : `Шаг влево, на индекс ${i}`,
    );
    const had = answer[i] ?? 1;
    answer[i] = had * right;
    const x = NUMS[i] ?? 1;
    push(
      9,
      view({ wrote: true }),
      i === N - 1
        ? `Nothing is right of ${i}: answer[${i}] = ${had} × 1 = ${answer[i]}`
        : x === 0
          ? `The 0 gets only the others: ${times(NUMS.slice(0, i))} from the left, ${times(after)} from the right, so answer[${i}] = ${had} × ${right} = ${answer[i]}`
          : after.length === 1
            ? `Only ${right} is right of ${i}: answer[${i}] = ${had} × ${right} = ${answer[i]}`
            : `Everything right of ${i}: ${times(after)} = ${right}, so answer[${i}] = ${had} × ${right} = ${answer[i]}`,
      i === N - 1
        ? `Правее ${i} ничего: answer[${i}] = ${had} × 1 = ${answer[i]}`
        : x === 0
          ? `Нулю достаются только остальные: ${times(NUMS.slice(0, i))} слева, ${times(after)} справа, значит answer[${i}] = ${had} × ${right} = ${answer[i]}`
          : after.length === 1
            ? `Правее ${i} только ${right}: answer[${i}] = ${had} × ${right} = ${answer[i]}`
            : `Всё правее ${i}: ${times(after)} = ${right}, значит answer[${i}] = ${had} × ${right} = ${answer[i]}`,
    );
    const old = right;
    right *= x;
    const note = `${old} × ${x} = ${right}`;
    push(
      10,
      view({ wrote: true, rightNote: note }),
      x === 0 ? `Only now the 0 joins right: ${note}, and every index before it gets 0 from the right` : `Add nums[${i}] to right for the next index: ${note}`,
      x === 0 ? `Только теперь 0 входит в right: ${note}, и всем индексам левее справа достанется 0` : `Добавляем nums[${i}] в right для следующего индекса: ${note}`,
    );
  }
  i = null;
  pass = 3;
  push(11, view(), `Return ${show(answer)}`, `Возвращаем ${show(answer)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'product-of-array-except-self',
  pattern: 'prefix-sums',
  titleRu: 'Произведение всех элементов, кроме текущего',
  hook: T('A left pass writes the product before i, a right pass multiplies in the rest: O(n), no division.', 'Проход слева пишет произведение до i, проход справа домножает правую часть: O(n), без деления.'),
  retold: T(
    `You get an array of integers. Return an array where position i holds the product of all the numbers except nums[i]. Division is not allowed, and the time has to be O(n). Our example: [${NUMS.join(', ')}] — the answer is [0, 0, 24, 0]: only the 0 gets 2 × 3 × 4 = 24, every other product includes the 0.`,
    `Дан массив целых чисел. Нужно вернуть массив, где на месте i стоит произведение всех чисел, кроме nums[i]. Делить нельзя, время — O(n). Наш пример: [${NUMS.join(', ')}] — ответ [0, 0, 24, 0]: только нулю достаётся 2 × 3 × 4 = 24, во все остальные произведения входит 0.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. Under the numbers is answer; below it, the running products left and right.`,
    `[${NUMS.join(', ')}]. Под числами — answer, ниже — накопленные произведения left и right.`,
  ),
  why: {
    en: [
      'The product of all numbers except nums[i] is the product of everything left of i times the product of everything right of i. The first pass leaves the left part in answer[i], the second multiplies in the right part.',
      'answer[i] is written before nums[i] joins left or right, so a number never gets into its own product. That is how the 0 gets 24.',
      'Division would not work here anyway: the product of everything is 0, and 0 / 0 says nothing. The two passes never divide, so a 0 is just another number.',
    ],
    ru: [
      'Произведение всех чисел, кроме nums[i], — это произведение всего, что левее i, умноженное на произведение всего, что правее. Первый проход оставляет в answer[i] левую часть, второй домножает на правую.',
      'answer[i] записывается до того, как nums[i] входит в left или right, поэтому число никогда не попадает в своё произведение. Так нулю и достаётся 24.',
      'Деление здесь и так бы не сработало: произведение всех чисел равно 0, а 0 / 0 ничего не даёт. Два прохода ничего не делят, и 0 для них — обычное число.',
    ],
  },
  complexity: T(
    'Time O(n): two passes. Memory O(1) besides the answer itself: left and right are single numbers.',
    'Время O(n): два прохода. Память O(1), не считая самого ответа: left и right — просто числа.',
  ),
  code: [
    'function productExceptSelf(nums):',
    '    n = len(nums)',
    '    answer = array of n ones',
    '    left = 1',
    '    for i from 0 to n - 1:',
    '        answer[i] = left',
    '        left = left * nums[i]',
    '    right = 1',
    '    for i from n - 1 down to 0:',
    '        answer[i] = answer[i] * right',
    '        right = right * nums[i]',
    '    return answer',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current index', 'текущий индекс')],
    ['fr', T('product from the left', 'произведение слева')],
    ['alt', T('in the product from the right', 'в произведении справа')],
    ['done', T('final answer', 'готовый ответ')],
  ],
  frames,
  render(view) {
    const top = array({ values: NUMS, states: view.nums, y: 24, x0: X0, w: 40, gap: 10, ptrs: [[view.i, 'i']] });
    const bottom = array({ values: view.answer.map((v) => v ?? ''), states: view.ans, y: 108, x0: X0, w: 40, gap: 10, index: false });
    let s = text(8, 44, 'nums', 'th', 'start') + text(8, 128, 'answer', 'th', 'start');
    s += text(8, 172, 'left', 'th', 'start') + text(X0, 172, view.left, 't', 'start');
    s += text(8, 196, 'right', 'th', 'start') + text(X0, 196, view.right, 't', 'start');
    return svg(208, s + top.svg + bottom.svg, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const want = NUMS.map((_, k) => product(NUMS.filter((__, m) => m !== k)));
    const got = fs.at(-1)?.vars.find(([k]) => k === 'answer')?.[1];
    return got === show(want) ? { ok: true } : { ok: false, msg: `answer ${got}, brute force ${show(want)}` };
  },
};

export default walkthrough;
