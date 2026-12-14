// 189. Rotate Array, on our own example: three reverses, each one with left and right walking in and swapping.
import { T, array, callStack, edge, show, svg, text } from '../core.ts';
import type { CellState, ContentLang, Frame, Text, Walkthrough } from '../core.ts';

const NUMS = [1, 2, 3, 4, 5, 6];
const K = 2;
const N = NUMS.length;
const WANT = NUMS.map((_, i) => NUMS[(i - (K % N) + N) % N] ?? 0);
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;

// Top to bottom: the line naming the reverse, the bracket over its range, the swap arc, the index numbers, the cells.
const HEAD_Y = 12;
const BRACKET_Y = 32;
const Y = 80;
const H = 40;

type View = {
  nums: number[];
  states: CellState[];
  ptrs: [number | null, string][];
  // Which of the three reverses runs, 1–3, with its range; null before the first and after the last.
  part: { no: number; from: number; to: number } | null;
  // The two cells swapped at this step: an arc with a head at each end joins them.
  swap: [number, number] | null;
  // The run has returned: the line above says so.
  finished: boolean;
};

// What each reverse turns over, named for the line above the drawing.
const PARTS: Text[] = [T('the whole array', 'весь массив'), T('the first k', 'первые k'), T('the rest', 'остальные')];

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums = [...NUMS];
  let n: number | null = null;
  // The input, as rotate gets it; it becomes k mod n on rotate's second line.
  let k: number | null = K;
  let left: number | null = null;
  let right: number | null = null;
  let part: View['part'] = null;
  let swap: [number, number] | null = null;
  let finished = false;
  // Cells this reverse has already swapped.
  const swapped = new Set<number>();
  const vars = (): [string, string][] => [
    ['n', show(n)],
    ['k', show(k)],
    ['left', show(left)],
    ['right', show(right)],
    ['nums', show(nums)],
  ];
  const view = (): View => ({
    nums: [...nums],
    states: nums.map((_, i): CellState => {
      if (finished) return 'done';
      if (!part) return 'new';
      if (i < part.from || i > part.to) return 'out';
      if (swap?.includes(i)) return 'alt';
      if (swapped.has(i)) return 'done';
      if (i === left || i === right) return 'cur';
      return 'fr';
    }),
    ptrs: [
      [left, 'left'],
      [right, 'right'],
    ],
    part: part ? { ...part } : null,
    swap,
    finished,
  });
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
  };

  const reverse = (no: number, from: number, to: number): void => {
    stack.enter('reverse', `${from}, ${to}`);
    swapped.clear();
    left = from;
    right = to;
    const what = PARTS[no - 1] ?? T('', '');
    // The call starts on its loop check (MAR-267): the first one also says which part this reverse takes.
    let first = true;
    while (left < right) {
      if (first)
        push(
          9,
          `Reverse ${no} of 3, ${what.en}, indices ${from} to ${to}: left = ${from}, right = ${to}, and ${left} < ${right}`,
          `Разворот ${no} из 3, ${what.ru}, индексы с ${from} по ${to}: left = ${from}, right = ${to}, и ${left} < ${right}`,
        );
      else push(9, `${left} < ${right}: the pointers have not met`, `${left} < ${right}: указатели ещё не встретились`);
      first = false;
      const a = nums[left] ?? 0;
      const b = nums[right] ?? 0;
      nums[left] = b;
      nums[right] = a;
      swap = [left, right];
      push(
        10,
        `Swap nums[${left}] = ${a} and nums[${right}] = ${b}: now ${b} is at ${left} and ${a} is at ${right}`,
        `Меняем nums[${left}] = ${a} и nums[${right}] = ${b}: теперь ${b} в ячейке ${left}, а ${a} — в ячейке ${right}`,
      );
      swap = null;
      swapped.add(left);
      swapped.add(right);
      left++;
      right--;
      push(11, `Both step inwards: left = ${left}, right = ${right}`, `Оба шагают внутрь: left = ${left}, right = ${right}`);
    }
    const done = list(nums.slice(from, to + 1));
    push(
      9,
      left === right
        ? `${left} < ${right} is false: the pointers met in the middle, and ${from}…${to} is reversed: ${done}`
        : `${left} < ${right} is false: the pointers crossed, and ${from}…${to} is reversed: ${done}`,
      left === right
        ? `${left} < ${right} неверно: указатели встретились в середине, и ${from}…${to} развёрнут: ${done}`
        : `${left} < ${right} неверно: указатели разминулись, и ${from}…${to} развёрнут: ${done}`,
    );
    stack.leave();
    left = null;
    right = null;
    // Back on the line that called this reverse, before the next line of rotate.
    push(2 + no, `Reverse ${no} is done: back in rotate`, `Разворот ${no} закончен: вернулись в rotate`);
    part = null;
    swapped.clear();
  };

  const root = stack.enter('rotate', `${list(NUMS)}, ${K}`);
  n = nums.length;
  push(1, `n = ${n}: the array has ${n} numbers`, `n = ${n}: в массиве ${n} чисел`);
  k = K % n;
  push(
    2,
    K < n
      ? `k = ${K} mod ${n} = ${k}: k is already less than n, so it stays`
      : `k = ${K} mod ${n} = ${k}: every ${n} shifts bring the array back, so only the remainder counts`,
    K < n
      ? `k = ${K} mod ${n} = ${k}: k уже меньше n, остаётся как есть`
      : `k = ${K} mod ${n} = ${k}: каждые ${n} сдвигов возвращают массив на место, поэтому важен только остаток`,
  );
  // The step that calls a reverse already shows its range; the reverse itself sets the pointers.
  part = { no: 1, from: 0, to: n - 1 };
  push(
    3,
    `Reverse the whole array: the last ${k} numbers move to the front, but backwards`,
    `Разворачиваем весь массив: последние ${k} числа уходят в начало, но задом наперёд`,
  );
  reverse(1, 0, n - 1);
  part = { no: 2, from: 0, to: k - 1 };
  push(
    4,
    `Now ${list(nums.slice(0, k))} is at the front, backwards. Reverse the first k = ${k} to put it in order`,
    `Теперь в начале ${list(nums.slice(0, k))}, задом наперёд. Разворачиваем первые k = ${k}, чтобы вернуть порядок`,
  );
  reverse(2, 0, k - 1);
  part = { no: 3, from: k, to: n - 1 };
  push(
    5,
    `The rest, ${list(nums.slice(k))}, is backwards too. Reverse it from index k = ${k} to the end`,
    `Остальные, ${list(nums.slice(k))}, тоже задом наперёд. Разворачиваем их с индекса k = ${k} до конца`,
  );
  reverse(3, k, n - 1);
  finished = true;
  root.ret = show(nums);
  push(
    6,
    `Return ${list(nums)}: every number moved ${k} to the right, and the last ${k} wrapped round to the front`,
    `Возвращаем ${list(nums)}: каждое число сдвинулось на ${k} вправо, а последние ${k} перешли в начало`,
  );
  return f;
}

// The line above the drawing: which reverse runs and over which indices.
const head = (view: View, lang: ContentLang): string => {
  if (view.finished) return lang === 'en' ? `Shifted right by ${K}` : `Сдвинут вправо на ${K}`;
  if (!view.part) return lang === 'en' ? `Shift right by k = ${K}` : `Сдвиг вправо на k = ${K}`;
  const { no, from, to } = view.part;
  const what = PARTS[no - 1]?.[lang] ?? '';
  return lang === 'en' ? `Reverse ${no} of 3: ${what}, ${from}…${to}` : `Разворот ${no} из 3: ${what}, ${from}…${to}`;
};

const walkthrough: Walkthrough<View> = {
  slug: 'rotate-array',
  pattern: 'two-pointers',
  titleRu: 'Циклический сдвиг массива',
  hook: T('Reverse the whole array, then each of its two parts, with k taken mod n: O(n), O(1) memory.', 'Разворачиваем весь массив, потом каждую из двух частей, взяв k по модулю n: O(n), память O(1).'),
  retold: T(
    `You get an array of numbers and a number k. Shift the array k places to the right in a circle: the numbers that fall off the end come back at the start. Do it inside the same array, without a second one. Our example: ${list(NUMS)}, k = ${K} → ${list(WANT)}.`,
    `Дан массив чисел и число k. Нужно сдвинуть массив по кругу на k позиций вправо: числа, которые выпадают с конца, возвращаются в начало. Делать это нужно в том же массиве, без второго. Наш пример: ${list(NUMS)}, k = ${K} → ${list(WANT)}.`,
  ),
  example: T(
    `${list(NUMS)}, k = ${K}. Three reverses: the whole array, then the first k, then the rest. In each one left and right walk in from the ends of its range and swap.`,
    `${list(NUMS)}, k = ${K}. Три разворота: весь массив, потом первые k, потом остальные. В каждом left и right идут навстречу с концов своего отрезка и меняют числа местами.`,
  ),
  why: {
    en: [
      'After the shift the last k numbers stand at the front, and the rest follow them. Reversing the whole array already puts each group in its place, only each group is backwards.',
      'Reversing each group on its own turns it the right way round again, so the order inside each group is the old one.',
      'A shift by n brings the array back to where it was, so a k of n or more shifts the same as k mod n. Take k = k mod n first, or the reverse of the first k runs past the end.',
    ],
    ru: [
      'После сдвига последние k чисел стоят в начале, а остальные — за ними. Разворот всего массива уже ставит каждую группу на своё место, только каждая группа оказывается задом наперёд.',
      'Разворот каждой группы по отдельности переворачивает её обратно, и порядок внутри группы становится прежним.',
      'Сдвиг на n возвращает массив на место, поэтому k, равное n или больше, сдвигает так же, как k mod n. Сначала берём k = k mod n, иначе разворот первых k выйдет за конец массива.',
    ],
  },
  complexity: T(
    'Time O(n): the three reverses swap each number at most twice. Memory O(1): the numbers trade places inside the same array, with no second one.',
    'Время O(n): за три разворота каждое число меняется местами не больше двух раз. Память O(1): числа переставляются в том же массиве, второго не нужно.',
  ),
  code: [
    'function rotate(nums, k):',
    '    n = len(nums)',
    '    k = k mod n',
    '    reverse(nums, 0, n - 1)',
    '    reverse(nums, 0, k - 1)',
    '    reverse(nums, k, n - 1)',
    '    return nums',
    '',
    'function reverse(nums, left, right):',
    '    while left < right:',
    '        swap nums[left] and nums[right]',
    '        left = left + 1; right = right - 1',
  ],
  legend: [
    ['fr', T('in this reverse, not swapped yet', 'в этом развороте, ещё не менялись')],
    ['cur', T('under a pointer', 'под указателем')],
    ['alt', T('just swapped', 'только что поменялись')],
    ['done', T('already swapped', 'уже поменялись')],
    ['out', T('outside this reverse', 'вне этого разворота')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: view.nums, states: view.states, ptrs: view.ptrs, y: Y, h: H });
    let s = text(8, HEAD_Y, head(view, lang), 'th', 'start');
    if (view.part) {
      // A bracket over the cells the running reverse turns over.
      const x1 = a.X(view.part.from);
      const x2 = a.X(view.part.to) + a.w;
      s += `<path class="ed-cur" fill="none" d="M${x1} ${BRACKET_Y + 8} V${BRACKET_Y} H${x2} V${BRACKET_Y + 8}"/>`;
    }
    if (view.swap) {
      const [l, r] = view.swap;
      const x1 = a.X(l) + a.w / 2;
      const x2 = a.X(r) + a.w / 2;
      // The same arc drawn both ways, so it has a head at each end: the two numbers trade places.
      s += edge(x1, Y - 24, x2, Y - 24, 'alt', { arrow: true, curve: -24 });
      s += edge(x2, Y - 24, x1, Y - 24, 'alt', { arrow: true, curve: 24 });
    }
    s += a.svg;
    return svg(Y + H + 40, s, `${list(NUMS)}, k = ${K}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.vars.find(([name]) => name === 'nums')?.[1];
    return last.line === 6 && got === list(WANT) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${list(WANT)}` };
  },
};

export default walkthrough;
