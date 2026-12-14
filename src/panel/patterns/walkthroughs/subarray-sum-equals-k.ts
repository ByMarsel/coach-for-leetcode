// 560. Subarray Sum Equals K, on our own example: running sums and a map of how often each was seen.
// Two of the four subarrays start at index 0 and are found only thanks to the empty prefix, {0: 1}.
import { T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [1, 2, -1, 3, -2, 2];
const K = 3;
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
  const view = ({ now = null, matches = [], found = false, end = false }: { now?: number | null; matches?: number[]; found?: boolean; end?: boolean } = {}): View => {
    const first = found ? Math.min(...matches) : Infinity;
    const cur = at;
    return {
      nums: NUMS.map((_, k) => (end || (cur !== null && k < cur && k < first) ? 'fr' : cur !== null && k >= first && k <= cur ? 'done' : k === cur ? 'cur' : 'new')),
      prefix: Array.from({ length: NUMS.length + 1 }, (_, j) => [
        P[j] ?? null,
        P[j] === undefined ? 'new' : j === now ? 'cur' : matches.includes(j) ? 'alt' : 'fr',
      ]),
      brackets: found && cur !== null ? matches.map((j): [number, number] => [j, cur + 1]).sort((a, b) => b[0] - a[0]) : [],
    };
  };
  const push = (line: number, v: View, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: v });

  count = 0;
  push(1, view(), 'No subarrays found yet: count = 0', 'Пока ничего не нашли: count = 0');
  prefix = 0;
  P[0] = 0;
  push(2, view({ now: 0 }), 'Nothing added yet: prefix = 0', 'Пока ничего не сложили: prefix = 0');
  seen = new Map([[0, 1]]);
  push(
    3,
    view(),
    'The empty prefix 0, before index 0, is seen once: it lets subarrays that start at 0 be found',
    'Пустой префикс 0, до индекса 0, встречен один раз: благодаря ему найдутся подмассивы, которые начинаются с 0',
  );
  for (at = 0; at < NUMS.length; at++) {
    x = NUMS[at] ?? 0;
    push(4, view(), `Next number: ${x}`, `Следующее число: ${x}`);
    const before = prefix;
    prefix += x;
    P[at + 1] = prefix;
    const now = at + 1;
    push(5, view({ now }), `Running sum: ${sumText([before, x])} = ${prefix}`, `Сумма с начала: ${sumText([before, x])} = ${prefix}`);
    need = prefix - K;
    push(6, view({ now }), `A subarray ending here sums to ${K} if an earlier prefix is ${prefix} - ${K} = ${need}`, `Подмассив, который кончается здесь, даёт ${K}, если был префикс ${prefix} - ${K} = ${need}`);
    const c = seen.get(need);
    if (c !== undefined) {
      const matches = P.slice(0, now).flatMap((p, j) => (p === need ? [j] : []));
      const fromStart = matches.includes(0);
      push(
        7,
        view({ now, matches }),
        fromStart ? `Prefix ${need} is in seen: it is the empty start, before index 0` : `Prefix ${need} is in seen: it stands before index ${matches[0]}`,
        fromStart ? `Префикс ${need} есть в seen: это пустое начало, до индекса 0` : `Префикс ${need} есть в seen: он стоит перед индексом ${matches[0]}`,
      );
      count += c;
      const found = NUMS.slice(matches[0], now);
      push(
        8,
        view({ now, matches, found: true }),
        found.length === 1 ? `[${K}] alone adds up to ${K}: count = ${count}` : `[${found.join(', ')}] adds up to ${sumText(found)} = ${K}: count = ${count}`,
        found.length === 1 ? `[${K}] сам по себе даёт ${K}: count = ${count}` : `[${found.join(', ')}] даёт ${sumText(found)} = ${K}: count = ${count}`,
      );
    } else {
      push(7, view({ now }), `Prefix ${need} was never seen: no subarray ends here`, `Префикса ${need} не было: здесь подмассив не кончается`);
    }
    seen.set(prefix, (seen.get(prefix) ?? 0) + 1);
    push(9, view({ now }), `Store ${prefix}: seen[${prefix}] = ${seen.get(prefix)}`, `Сохраняем ${prefix}: seen[${prefix}] = ${seen.get(prefix)}`);
  }
  at = null;
  push(10, view({ end: true }), `${count} subarrays in total: return ${count}`, `Всего ${count} ${ruPlural(count, 'подмассив', 'подмассива', 'подмассивов')}: возвращаем ${count}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'subarray-sum-equals-k',
  pattern: 'prefix-sums',
  titleRu: 'Подмассивы с суммой k',
  hook: T('Keep a running sum and a map of earlier sums; each earlier prefix equal to sum − k is a match: O(n).', 'Ведём префиксную сумму и счётчик прошлых сумм: каждый префикс, равный sum − k, даёт подмассив, O(n).'),
  retold: T(
    `You get an array of integers, negative ones included, and a number k. Count the contiguous subarrays whose numbers add up to exactly k. Our example: [${NUMS.join(', ')}] and k = ${K} — the answer is 4: [1, 2], [3], [3, -2, 2] and [1, 2, -1, 3, -2].`,
    `Дан массив целых чисел, среди них бывают отрицательные, и число k. Нужно посчитать непрерывные подмассивы, сумма которых ровно k. Наш пример: [${NUMS.join(', ')}] и k = ${K} — ответ 4: [1, 2], [3], [3, -2, 2] и [1, 2, -1, 3, -2].`,
  ),
  example: T(
    `[${NUMS.join(', ')}], k = ${K}. Under the numbers are the running sums: prefix j stands before nums[j]; a bracket marks a subarray found.`,
    `[${NUMS.join(', ')}], k = ${K}. Под числами — суммы с начала: префикс j стоит перед nums[j]; скобка отмечает найденный подмассив.`,
  ),
  why: {
    en: [
      'The sum of a subarray is the running sum at its end minus the running sum before its start. So a subarray ending here adds up to k exactly when an earlier prefix equals prefix − k, and seen says how many such prefixes there were.',
      'seen starts with {0: 1}, the empty prefix before index 0. Without it, [1, 2] and [1, 2, -1, 3, -2], which start at index 0, would never be counted.',
      'Negative numbers break a sliding window: the sum drops and grows again, as in [1, 2, -1, 3, -2]. A difference of prefixes does not care about signs.',
    ],
    ru: [
      'Сумма подмассива — это сумма с начала до его конца минус сумма до его начала. Значит, подмассив, который кончается здесь, даёт k ровно тогда, когда раньше был префикс prefix − k, а seen говорит, сколько таких префиксов было.',
      'seen начинается с {0: 1} — пустого префикса до индекса 0. Без него [1, 2] и [1, 2, -1, 3, -2], которые начинаются с индекса 0, не посчитались бы.',
      'Из-за отрицательных чисел не работает скользящее окно: сумма падает и снова растёт, как в [1, 2, -1, 3, -2]. Разности префиксов знаки не мешают.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, and a map lookup or update takes O(1) on average. Memory O(n): seen may hold n + 1 different prefixes.',
    'Время O(n): один проход, а поиск и запись в словаре в среднем O(1). Память O(n): в seen может оказаться n + 1 разных префиксов.',
  ),
  code: [
    'function subarraySum(nums, k):',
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
    return svg(116, s, `[${NUMS.join(', ')}], k = ${K}`);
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

export default walkthrough;
