// 219. Contains Duplicate II, on our own example: a map from number to the last index it was seen at.
// Two repeats are too far apart and only move the index on; the third is close enough.
import { T, array, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [7, 3, 9, 7, 4, 9, 4];
const K = 2;
const showMap = (m: Map<number, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

type View = {
  states: CellState[];
  entries: [string, CellState][];
  i: number | null;
  // A repeat being measured: the earlier index, and whether it is close enough.
  gap: { from: number; near: boolean } | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let last: Map<number, number> | null = null;
  let i: number | null = null;
  let x: number | null = null;
  let gap: View['gap'] = null;
  let stored = false;
  let answer = false;
  const vars = (): [string, string][] => [
    ['last', showMap(last)],
    ['i', i === null ? '–' : String(i)],
    ['x', x === null ? '–' : String(x)],
  ];
  const view = (): View => ({
    states: NUMS.map((_, k) => {
      if (gap && (k === gap.from || k === i)) return answer ? 'done' : gap.near ? 'cur' : 'alt';
      if (k === i) return 'cur';
      return i !== null && k < i ? 'fr' : 'new';
    }),
    entries: [...(last ?? [])].map(([v, k]): [string, CellState] => [
      `${v}: ${k}`,
      gap && v === x && !stored ? (answer ? 'done' : gap.near ? 'cur' : 'alt') : stored && v === x ? 'cur' : 'fr',
    ]),
    i,
    gap,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  last = new Map();
  push(1, 'Start with an empty map: number → the last index it was seen at', 'Начинаем с пустого словаря: число → последний индекс, где оно было');
  for (i = 0; i < NUMS.length; i++) {
    x = null;
    gap = null;
    stored = false;
    push(2, `i = ${i}`, `i = ${i}`);
    x = NUMS[i] ?? 0;
    push(3, `x = nums[${i}] = ${x}`, `x = nums[${i}] = ${x}`);
    const j = last.get(x);
    if (j !== undefined) {
      const d = i - j;
      gap = { from: j, near: d <= K };
      if (d <= K) {
        push(4, `${x} was at index ${j}: ${i} − ${j} = ${d}, not more than k = ${K}`, `${x} было на индексе ${j}: ${i} − ${j} = ${d}, не больше k = ${K}`);
        answer = true;
        push(5, `Two ${x}s are close enough: return true`, `Два числа ${x} стоят достаточно близко: возвращаем true`);
        return f;
      }
      push(4, `${x} was at index ${j}, but ${i} − ${j} = ${d} > k = ${K}: too far`, `${x} было на индексе ${j}, но ${i} − ${j} = ${d} > k = ${K}: слишком далеко`);
      last.set(x, i);
      stored = true;
      push(6, `Move ${x} on to index ${i}: the next ${x} will be measured from here`, `Переносим ${x} на индекс ${i}: следующее ${x} будем мерить отсюда`);
    } else {
      push(4, `${x} is not in the map: seen for the first time`, `${x} в словаре нет: встретилось впервые`);
      last.set(x, i);
      stored = true;
      push(6, `Remember that ${x} is at index ${i}`, `Запоминаем, что ${x} стоит на индексе ${i}`);
    }
  }
  i = null;
  x = null;
  gap = null;
  stored = false;
  push(7, 'No repeat was close enough: return false', 'Ни один повтор не оказался достаточно близко: возвращаем false');
  return f;
}

const Y = 48;

const walkthrough: Walkthrough<View> = {
  slug: 'contains-duplicate-ii',
  pattern: 'hash-map',
  titleRu: 'Содержит дубликат II',
  hook: T('A map keeps the last index of each number; a repeat checks its distance to it: O(n) time.', 'Словарь хранит последний индекс каждого числа, повтор сравнивает расстояние до него, — O(n).'),
  retold: T(
    `You get an array of numbers and a number k. Find out whether two equal numbers stand at indices no more than k apart. Our example: [${NUMS.join(', ')}] and k = ${K} — yes: the 7s and the 9s are too far apart, but the 4s at indices 4 and 6 are exactly 2 apart.`,
    `Дан массив чисел и число k. Нужно понять, есть ли два одинаковых числа, индексы которых отличаются не больше чем на k. Наш пример: [${NUMS.join(', ')}] и k = ${K} — да: семёрки и девятки стоят слишком далеко, а четвёрки на индексах 4 и 6 — ровно в 2 шагах.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], k = ${K}. Above the array is the distance to the earlier copy, below it the map: number and its last index.`,
    `[${NUMS.join(', ')}], k = ${K}. Над массивом — расстояние до прошлой копии, под ним словарь: число и его последний индекс.`,
  ),
  why: {
    en: [
      'Only the nearest earlier copy matters: if any copy is close enough, the latest one is. So the map keeps just the last index of each number.',
      'A repeat that is too far is not an answer, but it takes over the index: the next copy of the number is measured from it, not from an older one.',
      'Check first, store after, as in Two Sum: a number never measures the distance to itself.',
    ],
    ru: [
      'Важна только ближайшая прошлая копия: если хоть одна достаточно близко, то и последняя тоже. Поэтому словарь хранит для числа только последний индекс.',
      'Повтор, который слишком далеко, — ещё не ответ, но он забирает индекс себе: следующую копию числа мерим от него, а не от более старой.',
      'Сначала проверяем, потом записываем, как в Two Sum: число не мерит расстояние до самого себя.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, map lookups are O(1). Memory O(n) for the map; keeping only the last k numbers in a set brings it down to O(k).',
    'Время O(n): один проход, поиск в словаре O(1). Память O(n) на словарь; если хранить в множестве только последние k чисел, будет O(k).',
  ),
  code: [
    'function containsNearbyDuplicate(nums, k):',
    '    last = empty map',
    '    for i from 0 to len(nums) - 1:',
    '        x = nums[i]',
    '        if x in last and i - last[x] <= k:',
    '            return true',
    '        last[x] = i',
    '    return false',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('seen', 'уже видели')],
    ['cur', T('current number', 'текущее число')],
    ['alt', T('a copy too far', 'копия слишком далеко')],
    ['done', T('close enough', 'достаточно близко')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, y: Y, ptrs: [[view.i, 'i']] });
    let s = a.svg;
    if (view.gap && view.i !== null) {
      // A bracket over the two copies with the distance between them.
      const x1 = a.X(view.gap.from) + a.w / 2;
      const x2 = a.X(view.i) + a.w / 2;
      const d = view.i - view.gap.from;
      s += `<path class="ed-${view.gap.near ? 'cur' : 'alt'}" fill="none" d="M${x1} ${Y - 20} V${Y - 28} H${x2} V${Y - 20}"/>`;
      s += text((x1 + x2) / 2, Y - 36, `${d} ${d <= K ? '≤' : '>'} k`, 'th sm');
    }
    s += row('last', view.entries, 132, { sub: 'x: i', w: 44 });
    return svg(170, s, `[${NUMS.join(', ')}], k = ${K}`);
  },
  check(fs) {
    const lastFrame = fs.at(-1);
    if (!lastFrame) return { ok: false, msg: 'no steps' };
    const got = lastFrame.line === 5 ? true : lastFrame.line === 7 ? false : null;
    let want = false;
    for (let a = 0; a < NUMS.length; a++) for (let b = a + 1; b <= a + K && b < NUMS.length; b++) if (NUMS[a] === NUMS[b]) want = true;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
