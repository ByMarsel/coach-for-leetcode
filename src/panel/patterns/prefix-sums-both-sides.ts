import { T, svg, text, array, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const NUMS = [3, 2, 4, 1, 2];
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
  push(1, view(), `${n} numbers`, `${n} чисел`);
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
    push(
      5,
      view({ wrote: true }),
      i === 0 ? `Nothing is left of index 0: answer[0] = 1` : `Everything left of ${i}: ${times(before)} = ${left}, so answer[${i}] = ${left}`,
      i === 0 ? 'Левее индекса 0 ничего: answer[0] = 1' : `Всё левее ${i}: ${times(before)} = ${left}, значит answer[${i}] = ${left}`,
    );
    const x = NUMS[i] ?? 1;
    const old = left;
    left *= x;
    const note = `${old} × ${x} = ${left}`;
    push(
      6,
      view({ wrote: true, leftNote: note }),
      `Add nums[${i}] to left for the next index: ${note}`,
      `Добавляем nums[${i}] в left для следующего индекса: ${note}`,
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
    push(
      9,
      view({ wrote: true }),
      i === N - 1
        ? `Nothing is right of ${i}: answer[${i}] = ${had} × 1 = ${answer[i]}`
        : `Everything right of ${i}: ${times(after)} = ${right}, so answer[${i}] = ${had} × ${right} = ${answer[i]}`,
      i === N - 1
        ? `Правее ${i} ничего: answer[${i}] = ${had} × 1 = ${answer[i]}`
        : `Всё правее ${i}: ${times(after)} = ${right}, значит answer[${i}] = ${had} × ${right} = ${answer[i]}`,
    );
    const x = NUMS[i] ?? 1;
    const old = right;
    right *= x;
    const note = `${old} × ${x} = ${right}`;
    push(
      10,
      view({ wrote: true, rightNote: note }),
      `Add nums[${i}] to right for the next index: ${note}`,
      `Добавляем nums[${i}] в right для следующего индекса: ${note}`,
    );
  }
  i = null;
  pass = 3;
  push(11, view(), `Return ${show(answer)}`, `Возвращаем ${show(answer)}`);
  return f;
}

const variant: Variant<View> = {
  id: 'both-sides',
  label: T('From both sides', 'С двух сторон'),
  example: T(
    `for each number in [${NUMS.join(', ')}], find the product of all the others. No division: otherwise you could multiply everything and divide by the number itself. Answer: [16, 24, 12, 48, 24].`,
    `для каждого числа в [${NUMS.join(', ')}] найти произведение всех остальных. Делить нельзя: иначе хватило бы перемножить всё и разделить на само число. Ответ: [16, 24, 12, 48, 24].`,
  ),
  idea: T(
    'The same, but build up from both sides: one pass from the left, one from the right. Use it when the answer at a position depends on everything to its left and everything to its right.',
    'То же, но накапливаем с двух сторон: один проход слева, другой справа. Подходит, когда ответ для позиции зависит от всего, что слева от неё, и всего, что справа.',
  ),
  how: {
    en: [
      'Reach for it when the answer at i depends on everything before i and everything after i.',
      'Pass from the left and store, for each index, what lies before it: a product, a sum, a maximum.',
      'Pass from the right with one running value for what lies after it, and combine the two.',
      'The same two passes give the highest wall to the left and to the right of each spot when you count trapped rain water, and they settle a two-sided rule: hand out candies so that a higher rating beats both neighbours.',
    ],
    ru: [
      'Подходит, когда ответ для i зависит от всего, что левее i, и от всего, что правее.',
      'Пройди слева и сохрани для каждого индекса то, что перед ним: произведение, сумму, максимум.',
      'Пройди справа с одной накопленной величиной для того, что после него, и объедини с сохранённым.',
      'Те же два прохода дают самую высокую стенку слева и справа от каждой клетки, когда считаешь, сколько дождевой воды задержится, и решают правило с двумя соседями: раздать конфеты так, чтобы рейтинг выше давал больше, чем у обоих соседей.',
    ],
  },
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
    return svg(208, s + top.svg + bottom.svg);
  },
  check(fs) {
    const want = NUMS.map((_, k) => product(NUMS.filter((__, m) => m !== k)));
    const got = fs.at(-1)?.vars.find(([k]) => k === 'answer')?.[1];
    return got === show(want) ? { ok: true } : { ok: false, msg: `answer ${got}, brute force ${show(want)}` };
  },
};

export default variant;
