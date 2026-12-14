// 1. Two Sum, on our own example: one pass with a map from number to index, the lookup before the store.
// The pair is two equal numbers, so the run shows why the first 5 cannot pair with itself.
import { T, array, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [5, 1, 8, 6, 5, 3];
const TARGET = 10;
const showMap = (m: Map<number, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : show(null));

type View = { states: CellState[]; entries: [string, CellState][]; i: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let seen: Map<number, number> | null = null;
  let i: number | null = null;
  let need: number | null = null;
  const vars = (): [string, string][] => [
    ['seen', showMap(seen)],
    ['i', show(i)],
    ['need', show(need)],
  ];
  const view = ({ partner = null, stored = false, answer = false }: { partner?: number | null; stored?: boolean; answer?: boolean } = {}): View => ({
    states: NUMS.map((_, k) => {
      if (answer && (k === partner || k === i)) return 'done';
      if (k === partner) return 'alt';
      if (k === i) return 'cur';
      return i !== null && k < i ? 'fr' : 'new';
    }),
    entries: [...(seen ?? [])].map(([v, k]) => [`${v}: ${k}`, k === partner ? (answer ? 'done' : 'alt') : stored && k === i ? 'cur' : 'fr']),
    i,
  });
  const push = (line: number, v: View, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: v });

  seen = new Map<number, number>();
  push(1, view(), 'Start with an empty map: no number seen yet', 'Начинаем с пустого словаря: ещё ни одного числа не видели');
  for (i = 0; i < NUMS.length; i++) {
    const x = NUMS[i] ?? 0;
    push(2, view(), `Take nums[${i}] = ${x}`, `Берём nums[${i}] = ${x}`);
    need = TARGET - x;
    push(3, view(), `${x} needs ${TARGET} − ${x} = ${need}`, `Для ${x} нужно ${TARGET} − ${x} = ${need}`);
    const j = seen.get(need);
    if (j !== undefined) {
      push(4, view({ partner: j }), `${need} is in the map: the ${need} at index ${j}`, `${need} есть в словаре: это ${need} на индексе ${j}`);
      push(5, view({ partner: j, answer: true }), `${need} + ${x} = ${TARGET}: return [${j}, ${i}]`, `${need} + ${x} = ${TARGET}: возвращаем [${j}, ${i}]`);
      return f;
    }
    if (need === x)
      push(
        4,
        view(),
        `${need} is not in the map: this ${x} is not stored yet, so it cannot pair with itself`,
        `${need} в словаре нет: само это ${x} ещё не записано, поэтому в пару с собой не встанет`,
      );
    else push(4, view(), `${need} is not in the map`, `${need} в словаре нет`);
    seen.set(x, i);
    push(6, view({ stored: true }), `Only now remember that ${x} is at index ${i}`, `Только теперь запоминаем, что ${x} стоит на индексе ${i}`);
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'two-sum',
  pattern: 'hash-map',
  titleRu: 'Два числа с заданной суммой',
  hook: T('One pass with a map of seen numbers: look up target − x first, then store x, O(n).', 'Один проход со словарём увиденных чисел: сначала ищем target − x, потом сохраняем x, — O(n).'),
  retold: T(
    `You get an array of numbers and a target sum. Find two different elements that add up to the target and return their indices. There is exactly one such pair. Our example: [${NUMS.join(', ')}] with the sum ${TARGET} — the answer is [0, 4], the two fives.`,
    `Дан массив чисел и сумма. Нужно найти два разных элемента, которые дают эту сумму, и вернуть их индексы. Такая пара ровно одна. Наш пример: [${NUMS.join(', ')}] и сумма ${TARGET} — ответ [0, 4], две пятёрки.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], sum ${TARGET}. Below the array is the map: number and the index it stands at.`,
    `[${NUMS.join(', ')}], сумма ${TARGET}. Под массивом — словарь: число и индекс, на котором оно стоит.`,
  ),
  why: {
    en: [
      'Each number knows its partner in advance: the target minus the number. The only question is whether we have met it already, and the map answers that at once.',
      'Look up first, store after. Otherwise the first 5 would find itself in the map and return [0, 0].',
      'If the pair is at j < i, then by the time we reach i the number at j is in the map. So the pair is never missed, and one pass is enough.',
    ],
    ru: [
      'Каждое число заранее знает свою пару: сумма минус само число. Вопрос только в том, встречали ли мы её раньше, и словарь отвечает на него сразу.',
      'Сначала ищем, потом записываем. Иначе первая 5 нашла бы в словаре саму себя и вернула [0, 0].',
      'Если пара стоит на j < i, то когда мы дойдём до i, число с индекса j уже будет в словаре. Значит, пару не пропустим, и хватает одного прохода.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, and a lookup or a store in the map takes O(1) on average. Memory O(n): the map may hold every number.',
    'Время O(n): один проход, а поиск и запись в словаре в среднем O(1). Память O(n): в словаре могут оказаться все числа.',
  ),
  code: [
    'function twoSum(nums, target):',
    '    seen = empty map',
    '    for i from 0 to len(nums) - 1:',
    '        need = target - nums[i]',
    '        if need in seen:',
    '            return [seen[need], i]',
    '        seen[nums[i]] = i',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('in the map', 'в словаре')],
    ['cur', T('current number', 'текущее число')],
    ['alt', T('its partner', 'его пара')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: NUMS, states: view.states, ptrs: [[view.i, 'i']] });
    const map = row('seen', view.entries, 112, { sub: lang === 'ru' ? 'число: индекс' : 'number: index', w: 44 });
    return svg(150, a.svg + map, `[${NUMS.join(', ')}], ${TARGET}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.view.states.flatMap((s, k) => (s === 'done' ? [k] : []));
    const want: [number, number][] = [];
    for (let a = 0; a < NUMS.length; a++) for (let b = a + 1; b < NUMS.length; b++) if ((NUMS[a] ?? 0) + (NUMS[b] ?? 0) === TARGET) want.push([a, b]);
    const pair = want[0];
    if (want.length !== 1 || !pair) return { ok: false, msg: `the example should have one pair, brute force finds ${want.length}` };
    return last.line === 5 && got.join() === pair.join() ? { ok: true } : { ok: false, msg: `answer [${got}], brute force [${pair}]` };
  },
};

export default walkthrough;
