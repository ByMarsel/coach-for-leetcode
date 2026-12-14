// 503. Next Greater Element II, on our own example: the array is a circle, so i runs over it twice and j = i mod n.
// The first lap answers what it can and leaves 6, 5 and 3 waiting; on the second lap j comes back to index 0,
// and its 6 answers 3 and 5 from behind. 6 itself is the largest and keeps -1.
import { T, array, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [6, 2, 5, 1, 3];
const N = NUMS.length;
const X0 = 84;
const CW = 34;
const GAP = 5;
const X = (i: number): number => X0 + i * (CW + GAP);

type Ptr = [number | null, string];
type View = {
  nums: CellState[];
  ptrs: Ptr[];
  answer: [number, CellState][] | null;
  stack: [number, CellState][];
  // 1 or 2 while the loop runs.
  lap: number | null;
};
type Mark = '' | 'top' | 'pop' | 'push';

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let n: number | null = null;
  let answer: number[] | null = null;
  let stack: number[] | null = null;
  let i: number | null = null;
  let j: number | null = null;
  let popped: number | null = null;
  const solved = new Set<number>();
  const vars = (): [string, string][] => [
    ['n', show(n)],
    ['answer', show(answer)],
    ['stack', show(stack)],
    ['i', show(i)],
    ['j', show(j)],
  ];
  const push = (line: number, en: string, ru: string, mark: Mark = ''): void => {
    const end = line === 10;
    const all = stack ?? [];
    const top = all.at(-1) ?? null;
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        nums: NUMS.map((_, k): CellState => {
          if (end) return solved.has(k) ? 'done' : 'fr';
          if (k === j) return 'cur';
          if ((mark === 'top' && k === top) || (mark === 'pop' && k === popped)) return 'alt';
          if (solved.has(k)) return 'done';
          return all.includes(k) ? 'fr' : 'new';
        }),
        ptrs: end || j === null ? [] : [[j, 'j']],
        answer: answer ? answer.map((v, k): [number, CellState] => [v, mark === 'pop' && k === popped ? 'cur' : solved.has(k) ? 'done' : 'new']) : null,
        stack: all.map((k): [number, CellState] => [k, k !== top ? 'fr' : mark === 'top' ? 'alt' : mark === 'push' ? 'cur' : 'fr']),
        lap: i === null || end ? null : i < N ? 1 : 2,
      },
    });
  };

  n = N;
  push(1, `n = ${N}`, `n = ${N}`);
  answer = NUMS.map(() => -1);
  push(2, 'Every answer starts at -1: what stays if nothing greater comes', 'Все ответы пока -1: так и останется, если большего не найдётся');
  stack = [];
  push(3, 'An empty stack of indices still waiting', 'Пустой стек индексов, которые ещё ждут');
  for (i = 0; i < 2 * N; i++) {
    j = i % N;
    const x = NUMS[j] ?? 0;
    push(4, i === N ? `i = ${i}: the first lap is over, now the second` : `i = ${i}`, i === N ? `i = ${i}: первый круг пройден, идёт второй` : `i = ${i}`);
    push(
      5,
      i < N
        ? `j = ${i} mod ${N} = ${j}: nums[${j}] = ${x}`
        : i === N
          ? `j = ${i} mod ${N} = ${j}: back at nums[0] = ${x}, which comes right after the last number`
          : `j = ${i} mod ${N} = ${j}: nums[${j}] = ${x} again`,
      i < N
        ? `j = ${i} mod ${N} = ${j}: nums[${j}] = ${x}`
        : i === N
          ? `j = ${i} mod ${N} = ${j}: снова nums[0] = ${x} — оно идёт сразу за последним числом`
          : `j = ${i} mod ${N} = ${j}: снова nums[${j}] = ${x}`,
    );
    for (;;) {
      const top = stack.at(-1);
      if (top === undefined) {
        push(6, 'The stack is empty: nobody to answer', 'Стек пуст: отвечать некому');
        break;
      }
      const onTop = NUMS[top] ?? 0;
      if (x <= onTop) {
        const sign = x < onTop ? '<' : '=';
        push(
          6,
          x === onTop && top === j
            ? `${x} = ${onTop}: the top is index ${j} itself, and a number is not greater than itself`
            : `${x} ${sign} ${onTop}: not greater than nums[${top}], stop`,
          x === onTop && top === j
            ? `${x} = ${onTop}: на верху сам индекс ${j}, а число не больше самого себя`
            : `${x} ${sign} ${onTop}: не больше nums[${top}], стоп`,
          'top',
        );
        break;
      }
      push(6, `${x} > ${onTop}: greater than nums[${top}]`, `${x} > ${onTop}: больше nums[${top}]`, 'top');
      stack.pop();
      popped = top;
      answer[top] = x;
      solved.add(top);
      push(
        7,
        i < N ? `Pop index ${top}: answer[${top}] = ${x}` : `Pop index ${top}: answer[${top}] = ${x}, found past the end, at the start`,
        i < N ? `Снимаем индекс ${top}: answer[${top}] = ${x}` : `Снимаем индекс ${top}: answer[${top}] = ${x} — нашли за концом, в начале`,
        'pop',
      );
      popped = null;
    }
    if (i < N) {
      push(8, `${i} < ${N}: still the first lap`, `${i} < ${N}: ещё первый круг`);
      stack.push(j);
      push(9, `Push index ${j}: ${x} waits for a greater number`, `Кладём индекс ${j}: ${x} ждёт числа больше`, 'push');
    } else if (stack.includes(j))
      push(8, `${i} ≥ ${N}: second lap, index ${j} is on the stack already, no push`, `${i} ≥ ${N}: второй круг, индекс ${j} уже в стеке, не кладём`);
    else push(8, `${i} ≥ ${N}: second lap, index ${j} already has its answer, no push`, `${i} ≥ ${N}: второй круг, у индекса ${j} уже есть ответ, не кладём`);
  }
  // The loop has ended on its last value.
  i = 2 * N - 1;
  const left = stack.map((k) => NUMS[k]).join(', ');
  push(
    10,
    `Two laps are done. Still waiting: ${left}, the largest, nothing around the circle is greater. Return ${show(answer)}`,
    `Два круга пройдены. Ждать осталось ${left} — самому большому, больше него по кругу нет. Возвращаем ${show(answer)}`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'next-greater-element-ii',
  pattern: 'monotonic-stack',
  titleRu: 'Следующий больший элемент II',
  hook: T('Two laps around the array with a stack of waiting indices cover the circle: O(n).', 'Два круга по массиву со стеком ждущих индексов решают задачу на кольце за O(n).'),
  retold: T(
    `The array is a circle: after the last number comes the first one again. For every number, find the first greater number going forward around the circle; if there is none, the answer is -1. Our example: [${NUMS.join(', ')}] gives [-1, 5, 6, 3, 6].`,
    `Массив замкнут в круг: после последнего числа снова идёт первое. Для каждого числа найдите первое большее, если идти вперёд по кругу; если такого нет, ответ -1. Наш пример: [${NUMS.join(', ')}] даёт [-1, 5, 6, 3, 6].`,
  ),
  example: T(
    `[${NUMS.join(', ')}] in a circle. i runs over the array twice and j = i mod n is the real index; under the numbers are the answers, and the stack keeps the indices still waiting.`,
    `[${NUMS.join(', ')}] по кругу. i проходит массив дважды, а j = i mod n — настоящий индекс; под числами ответы, в стеке индексы, которые ещё ждут.`,
  ),
  why: {
    en: [
      'Going around the circle from any index, the next greater number is at most n − 1 steps away. Two laps cover that for every index, the last ones included.',
      'The first lap pushes every index once. The second lap only answers the indices still waiting: it pushes nothing, so no index is answered twice and none waits for itself.',
      'Whatever is left on the stack after two laps is the largest number, maybe repeated: nothing in the whole circle beats it, so -1 is right.',
    ],
    ru: [
      'Если идти по кругу от любого индекса, следующее большее не дальше n − 1 шагов. Два круга покрывают это для каждого индекса, включая последние.',
      'Первый круг кладёт каждый индекс один раз. Второй только отвечает тем, кто ещё ждёт: он ничего не кладёт, поэтому никто не получает ответ дважды и никто не ждёт сам себя.',
      'Что осталось в стеке после двух кругов — это самое большое число, возможно повторённое: во всём круге его никто не побил, поэтому -1 верно.',
    ],
  },
  complexity: T(
    'Time O(n): 2n steps of the loop, and each index is pushed once and popped at most once. Memory O(n) for the stack and the answer.',
    'Время O(n): 2n шагов цикла, и каждый индекс кладётся один раз и снимается не больше одного раза. Память O(n) на стек и ответ.',
  ),
  code: [
    'function nextGreaterElements(nums):',
    '    n = len(nums)',
    '    answer = list of n times -1',
    '    stack = empty stack  // indices still waiting',
    '    for i from 0 to 2 * n - 1:',
    '        j = i mod n',
    '        while stack not empty and nums[j] > nums[top]:',
    '            answer[pop from stack] = nums[j]',
    '        if i < n:',
    '            push j onto stack',
    '    return answer',
  ],
  legend: [
    ['new', T('not reached', 'ещё не дошли')],
    ['cur', T('nums[j], the current number', 'nums[j], текущее число')],
    ['fr', T('waiting on the stack', 'ждёт в стеке')],
    ['alt', T('top being checked', 'проверяемый верх')],
    ['done', T('next greater found', 'следующее большее найдено')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: NUMS, states: view.nums, y: 24, w: CW, gap: GAP, h: 36, x0: X0, ptrs: view.ptrs });
    let s = a.svg + text(8, 42, 'nums', 'th', 'start');
    if (view.lap !== null) s += text(352, 42, ru ? `круг ${view.lap} из 2` : `lap ${view.lap} of 2`, 'ts', 'end');
    s += text(8, 117, 'answer', 'th', 'start');
    NUMS.forEach((_, k) => {
      const [v, st] = view.answer?.[k] ?? [undefined, 'new' as CellState];
      s += cell(X(k), 102, CW, 30, st, v);
    });
    s += text(8, 173, 'stack', 'th', 'start');
    if (!view.stack.length) s += text(X0, 173, '—', 'ts', 'start');
    view.stack.forEach(([k, st], d) => {
      s += text(X(d) + CW / 2, 150, k, 'ts');
      s += cell(X(d), 158, CW, 30, st, NUMS[k]);
    });
    if (view.stack.length) s += text(X(view.stack.length) + 2, 173, ru ? '← верх' : '← top', 'ts', 'start');
    return svg(196, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const want = NUMS.map((x, k) => {
      for (let d = 1; d < N; d++) {
        const y = NUMS[(k + d) % N] ?? 0;
        if (y > x) return y;
      }
      return -1;
    });
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'answer')?.[1];
    return last?.line === 10 && got === show(want) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${show(want)}` };
  },
};

export default walkthrough;
