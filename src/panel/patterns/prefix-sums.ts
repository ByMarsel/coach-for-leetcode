import { T, svg, text, cell, edge, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import bothSides from './prefix-sums-both-sides.ts';

const NUMS = [2, -1, 1, 5, 2, 2, 3];
const K = 7;
const STEP = 38;
const CW = 32;
const PW = 30;
// Prefix j sits in the gap before nums[j].
const gapX = (j: number): number => 73 + j * STEP;
const showMap = (m: Map<number, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : show(null));
const sumText = (vals: number[]): string => vals.map((v, n) => (n === 0 ? String(v) : v < 0 ? ` - ${-v}` : ` + ${v}`)).join('');
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const d = n % 10;
  const h = n % 100;
  return d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const enTimes = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

type View = { nums: CellState[]; prefix: [number | null, CellState][]; brackets: [number, number][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let count: number | null = null;
  let prefix: number | null = null;
  let seen: Map<number, number> | null = null;
  let x: number | null = null;
  let need: number | null = null;
  let at: number | null = null;
  const P: number[] = [];
  const vars = (): [string, string][] => [['count', show(count)], ['prefix', show(prefix)], ['seen', showMap(seen)], ['x', show(x)], ['need', show(need)]];
  const view = ({ now = null, matches = [], subarrays = false, end = false }: { now?: number | null; matches?: number[]; subarrays?: boolean; end?: boolean } = {}): View => {
    const first = subarrays ? Math.min(...matches) : Infinity;
    const cur = at;
    return {
      nums: NUMS.map((_, k) => (end || (cur !== null && k < cur && k < first) ? 'fr' : cur !== null && k >= first && k <= cur ? 'done' : k === cur ? 'cur' : 'new')),
      prefix: Array.from({ length: NUMS.length + 1 }, (_, j) => [
        P[j] ?? null,
        P[j] === undefined ? 'new' : j === now ? 'cur' : matches.includes(j) ? 'alt' : 'fr',
      ]),
      brackets: subarrays && cur !== null ? matches.map((j): [number, number] => [j, cur + 1]).sort((a, b) => b[0] - a[0]) : [],
    };
  };
  const push = (line: number, v: View, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: v });

  count = 0;
  push(1, view(), 'No subarrays found yet: count = 0', 'Пока ничего не нашли: count = 0');
  prefix = 0;
  P[0] = 0;
  push(2, view({ now: 0 }), 'Nothing added yet: prefix = 0', 'Пока ничего не сложили: prefix = 0');
  seen = new Map([[0, 1]]);
  push(3, view(), 'Prefix 0 (the empty start) is seen once', 'Префикс 0 (пустое начало) встречен один раз');
  for (at = 0; at < NUMS.length; at++) {
    x = NUMS[at] ?? 0;
    push(4, view(), `Next number: ${x}`, `Следующее число: ${x}`);
    const before = prefix;
    prefix += x;
    P[at + 1] = prefix;
    const now = at + 1;
    push(5, view({ now }), `Running sum: ${sumText([before, x])} = ${prefix}`, `Сумма с начала: ${sumText([before, x])} = ${prefix}`);
    need = prefix - K;
    push(6, view({ now }), `Need an earlier prefix ${prefix} - ${K} = ${need}`, `Нужен прошлый префикс ${prefix} - ${K} = ${need}`);
    const c = seen.get(need);
    if (c !== undefined) {
      const matches = P.slice(0, now).flatMap((p, j) => (p === need ? [j] : []));
      push(
        7,
        view({ now, matches }),
        `Prefix ${need} was seen ${enTimes(c)}`,
        `Префикс ${need} встречался ${c} ${ruPlural(c, 'раз', 'раза', 'раз')}`,
      );
      count += c;
      push(
        8,
        view({ now, matches, subarrays: true }),
        c === 1 ? `Found ${sumText(NUMS.slice(matches[0], now))} = ${K}: count = ${count}` : `${c} subarrays end here: count = ${count}`,
        c === 1
          ? `Нашли ${sumText(NUMS.slice(matches[0], now))} = ${K}: count = ${count}`
          : `Здесь кончаются ${c} ${ruPlural(c, 'подмассив', 'подмассива', 'подмассивов')}: count = ${count}`,
      );
    } else {
      push(7, view({ now }), `Prefix ${need} was never seen`, `Префикса ${need} ещё не было`);
    }
    seen.set(prefix, (seen.get(prefix) ?? 0) + 1);
    push(9, view({ now }), `Store ${prefix}: seen[${prefix}] = ${seen.get(prefix)}`, `Сохраняем ${prefix}: seen[${prefix}] = ${seen.get(prefix)}`);
  }
  push(
    10,
    view({ end: true }),
    `${count} subarrays in total: return ${count}`,
    `Всего ${count} ${ruPlural(count, 'подмассив', 'подмассива', 'подмассивов')}: возвращаем ${count}`,
  );
  return f;
}

const pattern: Pattern<View> = {
  id: 'prefix-sums',
  group: 'arrays',
  order: 4,
  name: T('Prefix sums', 'Префиксные суммы'),
  short: T('Many sums of stretches of one array', 'Много сумм отрезков одного массива'),
  label: T('Subarray sum', 'Сумма подмассива'),
  variants: [bothSides],
  example: T(
    `how many subarrays of [${NUMS.join(', ')}] (elements in a row, with no gaps) add up to exactly ${K}? Answer: 4.`,
    `сколько в [${NUMS.join(', ')}] подмассивов (элементов подряд, без пропусков) с суммой ровно ${K}? Ответ: 4.`,
  ),
  recognise: T(
    'the sum of a contiguous range: how many subarrays sum to k, many questions about the sum from i to j, or negative numbers that break a sliding window.',
    'сумма непрерывного отрезка: сколько подмассивов дают k, много вопросов о сумме от i до j или отрицательные числа, из-за которых не работает скользящее окно.',
  ),
  idea: T(
    'Work out running totals from the start once. Then the sum of any stretch is the difference of two ready numbers, and nothing has to be added up again.',
    'Один раз считаем накопленные суммы от начала. Тогда сумма любого отрезка — это разность двух готовых чисел, и складывать отрезок заново не нужно.',
  ),
  how: {
    en: [
      'Rewrite the sum of a range as the difference of two running sums.',
      'Decide what to remember about earlier prefixes: how often each appeared, its first index, or only that it appeared.',
      'Put the empty prefix, 0, in the map first, so ranges that start at index 0 count too.',
      'For each number: update the running sum, look up the prefix you need, then store the current one.',
    ],
    ru: [
      'Перепиши сумму отрезка как разность двух накопленных сумм.',
      'Реши, что помнить о прошлых префиксах: сколько раз встречался, первый индекс или только сам факт.',
      'Сначала положи в словарь пустой префикс 0, чтобы считались и отрезки от начала.',
      'Для каждого числа: обнови сумму, поищи нужный префикс, потом сохрани текущий.',
    ],
  },
  code: [
    'function countSubarrays(nums, k):',
    '    count = 0',
    '    prefix = 0',
    '    seen = map {0: 1}  // missing keys: 0',
    '    for each x in nums:',
    '        prefix = prefix + x',
    '        need = prefix - k',
    '        if need in seen:',
    '            count = count + seen[need]',
    '        seen[prefix] = seen[prefix] + 1',
    '    return count',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('already seen', 'уже пройдено')],
    ['cur', T('current', 'текущее')],
    ['alt', T('earlier prefix equal to need', 'прошлый префикс, равный need')],
    ['done', T('subarray with sum k', 'подмассив с суммой k')],
  ],
  frames,
  render(view) {
    let s = text(8, 27, 'nums', 'ts', 'start') + text(8, 73, 'prefix', 'ts', 'start');
    view.nums.forEach((st, k) => (s += cell(gapX(k) + 3, 10, CW, 34, st, NUMS[k])));
    view.prefix.forEach(([v, st], j) => (s += edge(gapX(j), 46, gapX(j), 56, 'new') + cell(gapX(j) - PW / 2, 58, PW, 30, st, v)));
    view.brackets.forEach(([a, b], m) => {
      const y = 96 + 10 * m;
      s += cell(gapX(a) - 1.5, 90, 3, y - 87, 'done') + cell(gapX(b) - 1.5, 90, 3, y - 87, 'done') + cell(gapX(a) - 1.5, y, gapX(b) - gapX(a) + 3, 3, 'done');
    });
    return svg(116, s);
  },
  uses: [
    {
      name: T('Face detection', 'Поиск лиц на фото'),
      text: T(
        'The Viola–Jones detector, which ships with OpenCV, needs the brightness sum of many rectangles. It first builds a table of running sums, and then the sum of any rectangle takes four numbers from it.',
        'Детектор Виолы — Джонса, который есть в OpenCV, много раз считает сумму яркости в прямоугольниках. Для этого он заранее строит таблицу накопленных сумм, и сумма любого прямоугольника берётся из четырёх её чисел.',
      ),
    },
    {
      name: T('Sorting on a GPU', 'Сортировка на видеокарте'),
      text: T(
        "Radix sort counts how many numbers fall into each bucket, and the running sums of those counts say where each bucket starts in the output. NVIDIA's CUB library sorts this way.",
        'Radix sort считает, сколько чисел попало в каждую корзину, а накопленные суммы этих счётчиков говорят, с какого места писать каждую корзину. Так сортирует библиотека CUB от NVIDIA.',
      ),
    },
    {
      name: T('SQL', 'SQL'),
      text: T(
        'The window function SUM(...) OVER (ORDER BY ...) gives a running total: for each row, the sum of all rows up to it. Those are exactly the running sums.',
        'Оконная функция SUM(...) OVER (ORDER BY ...) считает нарастающий итог: для каждой строки сумму всех строк до неё. Это и есть накопленные суммы.',
      ),
    },
  ],
  thumb() {
    // Running totals only grow: a staircase. The gap between two steps (orange and blue) is the sum between them.
    const bars: [number, CellState][] = [[6, 'fr'], [11, 'alt'], [16, 'fr'], [21, 'fr'], [26, 'cur']];
    return `<svg viewBox="0 0 48 32">${bars.map(([h, st], k) => cell(1 + k * 9.5, 30 - h, 8, h, st)).join('')}</svg>`;
  },
  check(fs) {
    let brute = 0;
    for (let a = 0; a < NUMS.length; a++) {
      let s = 0;
      for (const v of NUMS.slice(a)) if ((s += v) === K) brute++;
    }
    const got = Number(fs.at(-1)?.vars.find(([k]) => k === 'count')?.[1]);
    const wrong = fs.flatMap((fr) => fr.view.brackets).find(([a, b]) => NUMS.slice(a, b).reduce((p, q) => p + q, 0) !== K);
    if (wrong) return { ok: false, msg: `drawn subarray ${wrong} does not sum to ${K}` };
    return got === brute ? { ok: true } : { ok: false, msg: `count ${got}, brute force ${brute}` };
  },
};

export default pattern;
