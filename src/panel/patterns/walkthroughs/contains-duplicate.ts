// 217. Contains Duplicate, on our own example: one pass with a set of the numbers seen so far.
import { T, array, row, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [4, 9, 1, 7, 9, 2];

type View = { states: CellState[]; entries: [number, CellState][]; i: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let seen: Set<number> | null = null;
  let x: number | null = null;
  let i: number | null = null;
  const vars = (): [string, string][] => [
    ['seen', seen ? `{${[...seen].join(', ')}}` : '–'],
    ['x', x === null ? '–' : String(x)],
  ];
  // twin: the earlier copy of x once it is found; added: x has just gone into the set.
  const view = ({ twin = null, added = false }: { twin?: number | null; added?: boolean } = {}): View => ({
    states: NUMS.map((_, k) => {
      if (twin !== null && (k === twin || k === i)) return 'done';
      if (k === i) return 'cur';
      return i !== null && k < i ? 'fr' : 'new';
    }),
    entries: [...(seen ?? [])].map((v): [number, CellState] => [v, twin !== null && v === x ? 'done' : added && v === x ? 'cur' : 'fr']),
    i,
  });
  const push = (line: number, v: View, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: v });

  seen = new Set<number>();
  push(1, view(), 'Start with an empty set: no number seen yet', 'Начинаем с пустого множества: ещё ни одного числа не видели');
  for (i = 0; i < NUMS.length; i++) {
    x = NUMS[i] ?? 0;
    push(2, view(), `Next number: x = ${x}`, `Следующее число: x = ${x}`);
    if (seen.has(x)) {
      const twin = NUMS.indexOf(x);
      push(3, view({ twin }), `${x} is already in the set: it stood at index ${twin}`, `${x} уже есть в множестве: оно стояло на индексе ${twin}`);
      push(4, view({ twin }), `${x} appears twice: return true`, `${x} встречается дважды: возвращаем true`);
      return f;
    }
    push(3, view(), `${x} is not in the set: not seen before`, `${x} в множестве нет: раньше не встречалось`);
    seen.add(x);
    push(5, view({ added: true }), `Remember ${x}`, `Запоминаем ${x}`);
  }
  i = null;
  x = null;
  push(6, view(), 'No number came twice: return false', 'Ни одно число не встретилось дважды: возвращаем false');
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'contains-duplicate',
  pattern: 'hash-map',
  titleRu: 'Содержит дубликаты',
  hook: T('Keep a set of seen numbers; the first number already in it is a repeat: O(n) time.', 'Храним множество встреченных чисел; первое число, которое уже есть в нём, — повтор, O(n).'),
  retold: T(
    `You get an array of numbers. Find out whether some number appears in it at least twice. Our example: [${NUMS.join(', ')}] — yes, 9 appears twice.`,
    `Дан массив чисел. Нужно понять, есть ли в нём число, которое встречается хотя бы дважды. Наш пример: [${NUMS.join(', ')}] — да, 9 встречается два раза.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. Below the array is the set of numbers seen so far.`,
    `[${NUMS.join(', ')}]. Под массивом — множество чисел, которые уже встретились.`,
  ),
  why: {
    en: [
      'All we need to know about a number is whether we have met it before. A set stores exactly that and answers at once, without walking back over the array.',
      'The first number already in the set is a repeat: the answer is true, and the rest of the array does not matter.',
      'If the array ends with no hit, every number went into the set as new, so all of them differ: false.',
    ],
    ru: [
      'Про число нужно знать одно: встречали ли его раньше. Множество хранит ровно это и отвечает сразу, без прохода по массиву назад.',
      'Первое же число, которое уже есть в множестве, — повтор: ответ true, остаток массива не важен.',
      'Если массив кончился без совпадений, каждое число попало в множество как новое, значит, все разные: false.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, a set lookup is O(1) on average. Sorting and comparing neighbours would take O(n log n). Memory O(n): the set may hold every number.',
    'Время O(n): один проход, поиск в множестве в среднем O(1). Сортировка и сравнение соседей заняли бы O(n log n). Память O(n): в множестве могут оказаться все числа.',
  ),
  code: [
    'function containsDuplicate(nums):',
    '    seen = empty set',
    '    for each x in nums:',
    '        if x in seen:',
    '            return true',
    '        add x to seen',
    '    return false',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('in the set', 'в множестве')],
    ['cur', T('current number', 'текущее число')],
    ['done', T('the repeat', 'повтор')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: [[view.i, 'x']] });
    return svg(150, a.svg + row('seen', view.entries, 112), `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 4 ? true : last.line === 6 ? false : null;
    const want = new Set(NUMS).size < NUMS.length;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
