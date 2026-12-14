// 300. Longest Increasing Subsequence, on our own seven numbers. lis[i] is the longest increasing chain that ends at
// nums[i], built from every smaller number before it, not only the neighbour. The run shows 6 growing from the 5 two
// places back while the 2 right before it gives less, and an answer that is not in the last cell.
import { T, array, edge, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const NUMS = [4, 9, 5, 2, 6, 7, 3] as const;
const N = NUMS.length;
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;

// Brute force: every subsequence, kept if it strictly increases.
const BRUTE = (() => {
  let longest = 0;
  for (let mask = 1; mask < 2 ** N; mask++) {
    const picked = NUMS.filter((_, k) => (mask >> k) & 1);
    if (picked.every((v, k) => k === 0 || v > (picked[k - 1] ?? 0))) longest = Math.max(longest, picked.length);
  }
  return longest;
})();

type View = { lis: number[]; i: number | null; j: number | null; arrow: EdgeKind | null; chain: number[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lis: number[] | null = null;
  let i: number | null = null;
  let j: number | null = null;
  const push = (line: number, en: string, ru: string, look: Partial<Omit<View, 'lis'>> = {}): void => {
    f.push({
      line,
      vars: [['lis', lis ? list(lis) : show(null)], ['i', show(i)], ['j', show(j)]],
      cap: T(en, ru),
      view: { lis: lis ? [...lis] : [], i, j, arrow: null, chain: [], ...look },
    });
  };

  lis = NUMS.map(() => 1);
  push(1, 'lis[i]: the longest increasing chain that ends at nums[i]. Each number alone is a chain of 1', 'lis[i]: самая длинная возрастающая цепочка, которая кончается на nums[i]. Каждое число само по себе — цепочка длины 1');
  for (let a = 1; a < N; a++) {
    i = a;
    j = null;
    const x = NUMS[a] ?? 0;
    push(2, `i = ${a}: which chains can ${x} be appended to?`, `i = ${a}: к каким цепочкам можно дописать ${x}?`);
    let from: number | null = null;
    for (let b = 0; b < a; b++) {
      j = b;
      const y = NUMS[b] ?? 0;
      if (y >= x) {
        push(4, `nums[${b}] = ${y} ≥ ${x}: ${x} cannot come after ${y}`, `nums[${b}] = ${y} ≥ ${x}: ${x} не может идти после ${y}`, { arrow: 'out' });
        continue;
      }
      const was = lis[a] ?? 1;
      const via = (lis[b] ?? 1) + 1;
      lis[a] = Math.max(was, via);
      const formula = `lis[${a}] = max(${was}, lis[${b}] + 1) = ${lis[a]}`;
      if (via > was) {
        from = b;
        push(
          5,
          `${formula}: ${x} goes after the chain of ${lis[b]} that ends at ${y}`,
          `${formula}: ${x} встаёт за цепочкой длины ${lis[b]}, которая кончается на ${y}`,
          { arrow: 'alt' },
        );
      } else {
        const near = b === a - 1 && from !== null && from < a - 1;
        push(
          5,
          near
            ? `${formula}: ${y} stands right before ${x}, but its chain is only ${lis[b]} long. The chain through ${NUMS[from ?? 0]} at index ${from} is longer, so keep ${lis[a]}`
            : `${formula}: the chain through ${y} is no longer, keep ${lis[a]}`,
          near
            ? `${formula}: ${y} стоит прямо перед ${x}, но её цепочка длины всего ${lis[b]}. Цепочка через ${NUMS[from ?? 0]} на индексе ${from} длиннее, оставляем ${lis[a]}`
            : `${formula}: цепочка через ${y} не длиннее, оставляем ${lis[a]}`,
          { arrow: 'out' },
        );
      }
    }
  }
  // The pseudocode returns only the length; the chain is traced back from its end for the picture.
  const best = Math.max(...lis);
  let end = lis.indexOf(best);
  const chain = [end];
  while ((lis[end] ?? 1) > 1) {
    const k = end;
    const prev = lis.findIndex((v, b) => b < k && (NUMS[b] ?? 0) < (NUMS[k] ?? 0) && v === (lis?.[k] ?? 1) - 1);
    if (prev < 0) break;
    chain.unshift(prev);
    end = prev;
  }
  i = null;
  j = null;
  const nums = chain.map((k) => NUMS[k]).join(', ');
  push(
    6,
    `Answer: max(lis) = ${best}, the chain ${nums}. It ends at index ${chain.at(-1)}, not at the last number: lis[${N - 1}] is only ${lis[N - 1]}`,
    `Ответ: max(lis) = ${best}, цепочка ${nums}. Она кончается на индексе ${chain.at(-1)}, а не на последнем числе: lis[${N - 1}] всего ${lis[N - 1]}`,
    { chain },
  );
  return f;
}

// The drawing, as on the card: the numbers on top, the table lis under them, an arrow under the table from j to i.
const CW = 34;
const GAP = 6;
const CH = 32;
const X0 = 58;
const NUMS_Y = 26;
const LIS_Y = 76;
const ARROW_Y = LIS_Y + CH + 8;
const X = (k: number): number => X0 + k * (CW + GAP);

function render(view: View): string {
  const { i, j, arrow } = view;
  const done = view.chain.length > 0;
  const top = array({
    values: NUMS,
    states: NUMS.map((_, k): CellState => (done ? (view.chain.includes(k) ? 'done' : 'new') : k === i ? 'cur' : k === j ? (arrow === 'alt' ? 'alt' : 'out') : 'new')),
    y: NUMS_Y,
    w: CW,
    gap: GAP,
    h: CH,
    x0: X0,
  });
  const bot = array({
    values: view.lis,
    states: view.lis.map((v, k): CellState =>
      done ? (k === view.chain.at(-1) ? 'done' : 'fr') : k === i ? 'cur' : k === j && arrow === 'alt' ? 'alt' : i !== null && k > i ? 'new' : 'fr',
    ),
    y: LIS_Y,
    w: CW,
    gap: GAP,
    h: CH,
    x0: X0,
    index: false,
  });
  let s = text(8, NUMS_Y + CH / 2, 'nums', 'th', 'start') + text(8, LIS_Y + CH / 2, 'lis', 'th', 'start') + top.svg + bot.svg;
  const mid = (k: number): number => X(k) + CW / 2;
  if (i !== null && j !== null && arrow) s += edge(mid(j), ARROW_Y, mid(i) - 4, ARROW_Y, arrow, { arrow: true, curve: 8 + (i - j) * 5 });
  if (done)
    view.chain.slice(1).forEach((k, n) => {
      const from = view.chain[n] ?? 0;
      s += edge(mid(from), ARROW_Y, mid(k) - 4, ARROW_Y, 'alt', { arrow: true, curve: 8 + (k - from) * 5 });
    });
  return svg(ARROW_Y + 30, s, list(NUMS));
}

const walkthrough: Walkthrough<View> = {
  slug: 'longest-increasing-subsequence',
  pattern: 'dp',
  titleRu: 'Наибольшая возрастающая подпоследовательность',
  hook: T('lis[i] is the longest chain ending at i, built from every smaller number before it: O(n²).', 'lis[i] — самая длинная цепочка, кончающаяся в i, из всех меньших чисел перед ним, — O(n²).'),
  retold: T(
    `You get an array of numbers. Pick some of them, keeping their order, so that each picked number is larger than the one before; the numbers need not stand side by side. How many can you pick at most? Our example: ${list(NUMS)} — ${BRUTE}, for example 4, 5, 6, 7.`,
    `Дан массив чисел. Нужно выбрать часть из них, сохраняя порядок, так чтобы каждое выбранное число было больше предыдущего; стоять рядом им не обязательно. Сколько чисел можно выбрать самое большее? Наш пример: ${list(NUMS)} — ${BRUTE}, например 4, 5, 6, 7.`,
  ),
  example: T(
    `${list(NUMS)}. Watch 6 at index 4: it grows from the 5 two places back, not from the 2 next to it.`,
    `${list(NUMS)}. Смотрите на 6 на индексе 4: она растёт от 5 за два места до неё, а не от соседней 2.`,
  ),
  why: {
    en: [
      'Any increasing chain that ends at nums[i] and has more than one number has a number just before nums[i], some smaller nums[j] with j < i. Cut nums[i] off and what is left is a chain ending at nums[j], at most lis[j] long. So lis[i] = 1 + the largest such lis[j].',
      'That j can be anywhere before i, so every earlier number is checked, not just the neighbour: for 6 the 2 right before gives 2, the 5 two places back gives 3.',
      'The best chain can end anywhere, so the answer is the largest cell, not the last one: here lis ends with 2 while the chain 4, 5, 6, 7 ends at index 5.',
    ],
    ru: [
      'У любой возрастающей цепочки длиннее одного числа, которая кончается на nums[i], есть число прямо перед nums[i] — какое-то меньшее nums[j] с j < i. Отрежем nums[i], и останется цепочка, которая кончается на nums[j], длиной не больше lis[j]. Значит, lis[i] = 1 + наибольшее такое lis[j].',
      'Это j может стоять где угодно до i, поэтому проверяются все прежние числа, а не только сосед: для 6 стоящая прямо перед ней 2 даёт 2, а 5 за два места до неё — 3.',
      'Лучшая цепочка может кончаться где угодно, поэтому ответ — наибольшая клетка, а не последняя: здесь lis кончается на 2, а цепочка 4, 5, 6, 7 кончается на индексе 5.',
    ],
  },
  complexity: T(
    'Time O(n²): every number looks at every number before it once. Memory O(n): one cell per number. A faster O(n log n) way keeps the smallest end of a chain of each length and finds the place for each number with binary search.',
    'Время O(n²): каждое число один раз смотрит на все числа перед собой. Память O(n): по клетке на число. Есть способ быстрее, O(n log n): хранить наименьший конец цепочки каждой длины и искать место для числа двоичным поиском.',
  ),
  code: [
    'function lengthOfLIS(nums):',
    '    lis = array of size len(nums), all 1',
    '    for i from 1 to len(nums) - 1:',
    '        for j from 0 to i - 1:',
    '            if nums[j] < nums[i]:',
    '                lis[i] = max(lis[i], lis[j] + 1)',
    '    return max(lis)',
  ],
  legend: [
    ['cur', T('i: this number', 'i: это число')],
    ['fr', T('filled', 'заполнено')],
    ['alt', T('j: smaller, can come before', 'j: меньше, может стоять перед ним')],
    ['out', T('j: not smaller, or no longer', 'j: не меньше или не длиннее')],
    ['done', T('answer and its chain', 'ответ и его цепочка')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'lis')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no lis in the last step' };
    const got = Math.max(...(JSON.parse(shown) as number[]));
    if (got !== BRUTE) return { ok: false, msg: `max(lis) ${got}, brute force ${BRUTE}` };
    const { chain } = last.view;
    const up = chain.every((k, n) => n === 0 || (k > (chain[n - 1] ?? 0) && (NUMS[k] ?? 0) > (NUMS[chain[n - 1] ?? 0] ?? 0)));
    return up && chain.length === BRUTE ? { ok: true } : { ok: false, msg: `drawn chain ${chain.join()}` };
  },
};

export default walkthrough;
