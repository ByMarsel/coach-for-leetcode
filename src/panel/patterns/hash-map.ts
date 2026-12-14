import { T, svg, cell, edge, array, row, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import count from './hash-map-count.ts';

const NUMS = [2, 11, 6, 15, 3, 8];
const TARGET = 19;
const showMap = (m: Map<number, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : show(null));

type View = { states: CellState[]; entries: [string, CellState][]; i: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let seen: Map<number, number> | null = null;
  let i: number | null = null;
  let need: number | null = null;
  const vars = (): [string, string][] => [['seen', showMap(seen)], ['i', show(i)], ['need', show(need)]];
  const view = ({ partner = null, justStored = false, answer = false }: { partner?: number | null; justStored?: boolean; answer?: boolean } = {}): View => ({
    states: NUMS.map((_, k) => {
      if (answer && (k === partner || k === i)) return 'done';
      if (k === partner) return 'alt';
      if (k === i) return 'cur';
      return i !== null && k < i ? 'fr' : 'new';
    }),
    entries: [...(seen ?? [])].map(([v, k]) => [`${v}: ${k}`, k === partner ? (answer ? 'done' : 'alt') : justStored && k === i ? 'cur' : 'fr']),
    i,
  });
  const push = (line: number, v: View, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: v });

  seen = new Map<number, number>();
  push(1, view(), 'Start with an empty map', 'Начинаем с пустого словаря');
  for (i = 0; i < NUMS.length; i++) {
    const x = NUMS[i] ?? 0;
    push(2, view(), `Take nums[${i}] = ${x}`, `Берём nums[${i}] = ${x}`);
    need = TARGET - x;
    push(3, view(), `${x} needs ${TARGET} - ${x} = ${need}`, `Для ${x} нужно ${TARGET} - ${x} = ${need}`);
    const j = seen.get(need);
    if (j !== undefined) {
      push(4, view({ partner: j }), `${need} is in the map, at index ${j}`, `${need} есть в словаре: индекс ${j}`);
      push(5, view({ partner: j, answer: true }), `${need} + ${x} = ${TARGET}: return [${j}, ${i}]`, `${need} + ${x} = ${TARGET}: возвращаем [${j}, ${i}]`);
      return f;
    }
    push(4, view(), `${need} is not in the map`, `${need} в словаре нет`);
    seen.set(x, i);
    push(6, view({ justStored: true }), `Remember that ${x} is at index ${i}`, `Запоминаем, что ${x} стоит на индексе ${i}`);
  }
  return f;
}

const pattern: Pattern<View> = {
  id: 'hash-map',
  group: 'arrays',
  order: 1,
  name: T('Hash map', 'Хеш-таблица'),
  short: T('Know at once if you have seen it before', 'Быстро узнать, встречалось ли такое раньше'),
  label: T('Find a pair', 'Найти пару'),
  variants: [count],
  example: T(
    `you are given the numbers [${NUMS.join(', ')}]. Find two of them that add up to ${TARGET} and return their indices. Answer: [1, 5], that is 11 and 8.`,
    `даны числа [${NUMS.join(', ')}]. Найти два из них с суммой ${TARGET} и вернуть их индексы. Ответ: [1, 5] — это 11 и 8.`,
  ),
  recognise: T(
    'a pair with a given sum or difference, duplicates, counting values, or any "have I seen this before?" question.',
    'пара с заданной суммой или разностью, дубликаты, подсчёт значений или любой вопрос «видел ли я это раньше?».',
  ),
  idea: T(
    'Keep everything you have seen in a hash table: it answers "have I seen this?" at once, without looking through the data again. So one pass is enough instead of comparing every item with every other.',
    'Запоминаем всё, что уже видели, в хеш-таблице: она сразу отвечает «было такое или нет?», не просматривая данные заново. Поэтому хватает одного прохода вместо сравнения каждого элемента со всеми.',
  ),
  how: {
    en: [
      'Decide what you will need to find later: a partner, a repeat, a count.',
      'Pick the key you will search by and what to store with it: an index, a count.',
      'Walk the input once. For each item, first look up what it needs.',
      'Then store the item, so the items after it can find it.',
    ],
    ru: [
      'Реши, что понадобится искать: партнёра, повтор, счётчик.',
      'Выбери ключ для поиска и что хранить вместе с ним: индекс, счётчик.',
      'Пройди вход один раз. Для каждого элемента сначала поищи то, что ему нужно.',
      'Потом сохрани элемент, чтобы его нашли следующие.',
    ],
  },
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
    return svg(150, a.svg + map);
  },
  uses: [
    {
      name: T('Python', 'Python'),
      text: T(
        'A Python dict is a hash table. Python looks up module variables and object attributes in dicts too, so a hash table is at work in almost every line of a program.',
        'Словарь dict в Python — это хеш-таблица. В словарях Python ищет и переменные модуля, и атрибуты объектов, так что хеш-таблица работает почти в каждой строке программы.',
      ),
    },
    {
      name: T('Redis', 'Redis'),
      text: T(
        'Redis keeps all its keys in a hash table, so reading a value by its key is instant however many keys there are.',
        'Redis хранит все ключи в хеш-таблице, поэтому значение по ключу находится сразу, сколько бы ключей ни было.',
      ),
    },
    {
      name: T('Databases', 'Базы данных'),
      text: T(
        "To join two tables, PostgreSQL can put the smaller one into a hash table by key, then walk the bigger one and find each row's partner at once. This is called a hash join.",
        'Чтобы соединить две таблицы, PostgreSQL может сложить меньшую в хеш-таблицу по ключу, а потом пройти по большой и для каждой строки сразу найти пару. Это называется hash join.',
      ),
    },
  ],
  thumb() {
    // Key → value: three rows of a dictionary, the middle key is looked up and its value found.
    const rows: [number, CellState, CellState][] = [[2, 'fr', 'fr'], [12, 'cur', 'alt'], [22, 'fr', 'fr']];
    const s = rows
      .map(([y, k, v]) => `${cell(1.5, y, 11, 8, k)}${edge(14.5, y + 4, 24, y + 4, 'new')}<path class="ptr" d="M28 ${y + 4} l-4.5 -3 v6z"/>${cell(29.5, y, 17, 8, v)}`)
      .join('');
    return `<svg viewBox="0 0 48 32">${s}</svg>`;
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.view.states.flatMap((s, k) => (s === 'done' ? [k] : []));
    const want: [number, number][] = [];
    for (const [a, x] of NUMS.entries()) for (const [b, y] of NUMS.entries()) if (b > a && x + y === TARGET) want.push([a, b]);
    const pair = want[0];
    if (want.length !== 1 || !pair) return { ok: false, msg: `the example should have one pair, brute force finds ${want.length}` };
    return last.line === 5 && got.join() === pair.join() ? { ok: true } : { ok: false, msg: `answer [${got}], brute force [${pair}]` };
  },
};

export default pattern;
