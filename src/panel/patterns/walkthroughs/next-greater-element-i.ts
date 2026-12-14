// 496. Next Greater Element I, on our own example: one pass over nums2 with a stack of the numbers still waiting
// fills a map number → its next greater; 7 answers both 3 and the 4 that waited under it. Then each number of nums1
// is one lookup, and 7, never answered, gets -1.
import { T, array, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS2 = [4, 1, 3, 7, 2, 5];
const NUMS1 = [4, 7, 2];
const X0 = 84;
const CW = 34;
const GAP = 5;
const X = (i: number): number => X0 + i * (CW + GAP);

type Ptr = [number | null, string];
type View = {
  nums2: CellState[];
  ptrs: Ptr[];
  // The next greater of each number of nums2, under it, once the map has it.
  greater: [number | null, CellState][];
  stack: [number, CellState][];
  nums1: CellState[];
  answer: [number | null, CellState][];
};
type Mark = '' | 'top' | 'pop' | 'push';

const showMap = (m: Map<number, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let greater: Map<number, number> | null = null;
  let stack: number[] | null = null;
  let x: number | null = null;
  let y: number | null = null;
  let answer: number[] | null = null;
  // Where x and y stand: an index of nums2 and of nums1.
  let at: number | null = null;
  let q: number | null = null;
  let popped: number | null = null;
  const vars = (): [string, string][] => [
    ['greater', showMap(greater)],
    ['stack', show(stack)],
    ['x', show(x)],
    ['y', show(y)],
    ['answer', show(answer)],
  ];
  const push = (line: number, en: string, ru: string, mark: Mark = '', found: 'hit' | 'miss' | null = null): void => {
    const all = stack ?? [];
    const top = all.at(-1) ?? null;
    const looking = q !== null;
    const of = q === null ? null : NUMS2.indexOf(NUMS1[q] ?? 0);
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        nums2: NUMS2.map((v, i): CellState => {
          if (looking) return i === of ? 'cur' : 'out';
          if (i === at) return 'cur';
          if ((mark === 'top' && v === top) || (mark === 'pop' && v === popped)) return 'alt';
          if (greater?.has(v)) return 'done';
          return all.includes(v) ? 'fr' : 'new';
        }),
        ptrs: looking ? [] : [[at, 'x']],
        greater: NUMS2.map((v, i): [number | null, CellState] => {
          const g = greater?.get(v);
          if (g === undefined) return [null, 'new'];
          if (looking) return [g, i === of && found === 'hit' ? 'cur' : 'out'];
          return [g, mark === 'pop' && v === popped ? 'cur' : 'done'];
        }),
        stack: all.map((v): [number, CellState] => [v, v !== top ? 'fr' : mark === 'top' ? 'alt' : mark === 'push' ? 'cur' : 'fr']),
        nums1: NUMS1.map((_, k): CellState => (q === null ? 'new' : k === q ? 'cur' : k < q ? 'fr' : 'new')),
        answer: NUMS1.map((_, k): [number | null, CellState] => {
          const v = answer?.[k];
          if (v === undefined) return [null, 'new'];
          return [v, k === q && found ? 'cur' : 'done'];
        }),
      },
    });
  };

  greater = new Map();
  push(1, 'An empty map: number → the next greater number after it in nums2', 'Пустой словарь: число → следующее большее за ним в nums2');
  stack = [];
  push(2, 'An empty stack: no number is waiting yet', 'Стек пуст: ещё никто не ждёт');
  for (const [i, v] of NUMS2.entries()) {
    at = i;
    x = v;
    push(3, `x = ${v}`, `x = ${v}`);
    let answered = 0;
    for (;;) {
      const top = stack.at(-1);
      if (top === undefined) {
        if (answered > 1)
          push(4, `The stack is empty: ${v} answered all ${answered} waiting numbers`, `Стек пуст: ${v} ответило всем ${answered} ждавшим числам`);
        else push(4, 'The stack is empty: nobody to answer', 'Стек пуст: отвечать некому');
        break;
      }
      if (v < top) {
        push(4, `${v} < ${top}: not greater than the top, stop`, `${v} < ${top}: не больше верха, стоп`, 'top');
        break;
      }
      push(4, `${v} > ${top}: greater than the top`, `${v} > ${top}: больше верха`, 'top');
      stack.pop();
      popped = top;
      greater.set(top, v);
      answered++;
      const waited = NUMS2.slice(NUMS2.indexOf(top) + 1, i);
      push(
        5,
        waited.length
          ? `Pop ${top}: greater[${top}] = ${v}. It waited through ${waited.join(' and ')}, smaller than it`
          : `Pop ${top}: greater[${top}] = ${v}`,
        waited.length
          ? `Снимаем ${top}: greater[${top}] = ${v}. Оно ждало, пока шли ${waited.join(' и ')} — меньше него`
          : `Снимаем ${top}: greater[${top}] = ${v}`,
        'pop',
      );
      popped = null;
    }
    stack.push(v);
    push(6, `Push ${v}: it waits for a greater number`, `Кладём ${v}: оно ждёт числа больше`, 'push');
  }
  at = null;
  answer = [];
  push(
    7,
    `nums2 is done. ${stack.join(' and ')} stayed on the stack: nothing greater after them. Now nums1`,
    `nums2 пройден. ${stack.join(' и ')} остались в стеке: больше них дальше нет. Теперь nums1`,
  );
  for (const [k, v] of NUMS1.entries()) {
    q = k;
    y = v;
    push(8, `y = ${v}: look it up`, `y = ${v}: ищем в словаре`);
    const g = greater.get(v);
    answer.push(g ?? -1);
    push(
      g === undefined ? 10 : 9,
      g === undefined ? `${v} is not in greater: nothing after it is bigger, append -1` : `greater[${v}] = ${g}: append ${g}`,
      g === undefined ? `${v} нет в greater: дальше нет числа больше, добавляем -1` : `greater[${v}] = ${g}: добавляем ${g}`,
      '',
      g === undefined ? 'miss' : 'hit',
    );
  }
  q = null;
  push(11, `Return ${show(answer)}`, `Возвращаем ${show(answer)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'next-greater-element-i',
  pattern: 'monotonic-stack',
  titleRu: 'Следующий больший элемент I',
  hook: T('A falling stack over nums2 maps each number to its next greater one, then lookups: O(n + m).', 'Убывающий стек по nums2 заполняет словарь следующих больших, затем поиск — O(n + m).'),
  retold: T(
    `You get two arrays of distinct numbers, and every number of nums1 is also somewhere in nums2. For each number of nums1, find it in nums2 and take the first number to its right that is greater; if there is none, the answer is -1. Our example: nums1 = [${NUMS1.join(', ')}], nums2 = [${NUMS2.join(', ')}] gives [7, -1, 5].`,
    `Даны два массива из различных чисел, и каждое число из nums1 есть где-то в nums2. Для каждого числа из nums1 найдите его в nums2 и возьмите первое число правее, которое больше; если такого нет, ответ -1. Наш пример: nums1 = [${NUMS1.join(', ')}], nums2 = [${NUMS2.join(', ')}] даёт [7, -1, 5].`,
  ),
  example: T(
    `nums1 = [${NUMS1.join(', ')}], nums2 = [${NUMS2.join(', ')}]. One pass over nums2 fills greater, drawn under each number; the stack keeps the numbers still waiting. Then each number of nums1 is one lookup.`,
    `nums1 = [${NUMS1.join(', ')}], nums2 = [${NUMS2.join(', ')}]. Один проход по nums2 заполняет greater — он нарисован под каждым числом; в стеке числа, которые ещё ждут. Потом каждое число из nums1 — один поиск в словаре.`,
  ),
  why: {
    en: [
      'A number waits on the stack until the first greater number comes; that one pops it, so it is exactly its next greater. The numbers on the stack only fall towards the top, so a greater number pops them from the top down and the loop stops at the first one it does not beat.',
      'All numbers are distinct, so the number itself can be the key of the map and the stack can hold numbers, not indices.',
      'A number left on the stack at the end has nothing greater after it. It never gets into the map, so its lookup gives -1.',
    ],
    ru: [
      'Число ждёт в стеке, пока не придёт первое число больше; оно его и снимает — это и есть следующее большее. В стеке числа к верху только убывают, поэтому большее снимает их сверху вниз, и цикл останавливается на первом, которое не меньше нового.',
      'Все числа различны, поэтому ключом словаря может быть само число, и в стеке можно держать числа, а не индексы.',
      'У числа, оставшегося в стеке в конце, дальше нет большего. В словарь оно не попадает, и поиск даёт -1.',
    ],
  },
  complexity: T(
    'Time O(n + m) for n numbers in nums2 and m in nums1: each number of nums2 is pushed once and popped at most once, and each lookup is O(1). Memory O(n) for the map and the stack.',
    'Время O(n + m), где n — длина nums2, m — длина nums1: каждое число из nums2 кладётся в стек один раз и снимается не больше одного раза, а поиск в словаре — O(1). Память O(n) на словарь и стек.',
  ),
  code: [
    'function nextGreaterElement(nums1, nums2):',
    '    greater = empty map  // number → next greater',
    '    stack = empty stack',
    '    for x in nums2:',
    '        while stack not empty and x > top of stack:',
    '            greater[pop from stack] = x',
    '        push x onto stack',
    '    answer = empty list',
    '    for y in nums1:',
    '        if y in greater: append greater[y] to answer',
    '        else: append -1 to answer',
    '    return answer',
  ],
  legend: [
    ['new', T('not reached', 'ещё не дошли')],
    ['cur', T('current number', 'текущее число')],
    ['fr', T('waiting on the stack', 'ждёт в стеке')],
    ['alt', T('top being checked', 'проверяемый верх')],
    ['done', T('next greater found', 'следующее большее найдено')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: NUMS2, states: view.nums2, y: 24, w: CW, gap: GAP, h: 34, x0: X0, ptrs: view.ptrs });
    let s = a.svg + text(8, 41, 'nums2', 'th', 'start');
    s += text(8, 109, 'greater', 'th', 'start');
    view.greater.forEach(([v, st], i) => (s += cell(X(i), 94, CW, 30, st, v ?? undefined)));
    s += text(8, 157, 'stack', 'th', 'start');
    if (!view.stack.length) s += text(X0, 157, '—', 'ts', 'start');
    view.stack.forEach(([v, st], k) => (s += cell(X(k), 142, CW, 30, st, v)));
    if (view.stack.length) s += text(X(view.stack.length) + 2, 157, ru ? '← верх' : '← top', 'ts', 'start');
    s += text(8, 205, 'nums1', 'th', 'start');
    view.nums1.forEach((st, k) => (s += cell(X(k), 190, CW, 30, st, NUMS1[k])));
    s += text(8, 245, 'answer', 'th', 'start');
    view.answer.forEach(([v, st], k) => (s += cell(X(k), 230, CW, 30, st, v ?? undefined)));
    return svg(268, s, `nums1 = [${NUMS1.join(', ')}], nums2 = [${NUMS2.join(', ')}]`);
  },
  check(fs) {
    const want = NUMS1.map((v) => NUMS2.slice(NUMS2.indexOf(v) + 1).find((u) => u > v) ?? -1);
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'answer')?.[1];
    return last?.line === 11 && got === show(want) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${show(want)}` };
  },
};

export default walkthrough;
