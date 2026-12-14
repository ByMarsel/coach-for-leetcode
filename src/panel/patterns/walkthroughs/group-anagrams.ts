// 49. Group Anagrams, on our own example: each word's letters in alphabetical order make its key,
// and a map from key to group collects the words that share it.
import { T, W, array, cell, edge, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const WORDS = ['arc', 'stop', 'car', 'pots', 'rat', 'tops'];

export const keyOf = (word: string): string => [...word].sort().join('');
const en = (s: string): string => `"${s}"`;
const ru = (s: string): string => `«${s}»`;
const list = (ws: readonly string[]): string => `[${ws.join(', ')}]`;
const groupsEn = (n: number): string => `${n} ${n === 1 ? 'group' : 'groups'}`;
// Russian plurals: 1 группа, 2–4 группы, 5+ групп; enough for a list this short.
const groupsRu = (n: number): string => `${n} ${n === 1 ? 'группа' : n >= 2 && n <= 4 ? 'группы' : 'групп'}`;

// One row of the map: the key, then the words of its group, each with its state on the drawing.
export type Group = { key: string; keyState: CellState; words: [string, CellState][] };

export type View = {
  words: CellState[];
  // The current word, for the pointer, and its key from the step the key is worked out.
  word: number | null;
  key: string | null;
  groups: Group[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let groups: Map<string, string[]> | null = null;
  let word: string | null = null;
  let key: string | null = null;
  let at: number | null = null;
  // The word just added to its group, lit on that step only.
  let added: number | null = null;
  let done = false;
  const vars = (): [string, string][] => [
    ['word', word ?? '–'],
    ['key', key ?? '–'],
    ['groups', groups ? `{${[...groups].map(([k, ws]) => `${k}: ${list(ws)}`).join(', ')}}` : '–'],
  ];
  const view = (): View => ({
    words: WORDS.map((_, k): CellState => {
      if (done) return 'done';
      if (k === at) return 'cur';
      return at !== null && k < at ? 'fr' : 'new';
    }),
    word: done ? null : at,
    key: done ? null : key,
    groups: [...(groups ?? [])].map(([k, ws]) => ({
      key: k,
      keyState: done ? 'done' : k === key && at !== null ? 'cur' : 'fr',
      words: ws.map((w): [string, CellState] => [w, done ? 'done' : added !== null && w === WORDS[added] ? 'cur' : 'fr']),
    })),
  });
  const push = (line: number, capEn: string, capRu: string) => f.push({ line, vars: vars(), cap: T(capEn, capRu), view: view() });

  groups = new Map();
  push(1, 'Start with an empty map: no groups yet', 'Начинаем с пустого словаря: групп пока нет');
  for (const [i, w] of WORDS.entries()) {
    at = i;
    word = w;
    key = null;
    added = null;
    push(2, `Next word: ${en(w)}`, `Следующее слово: ${ru(w)}`);
    key = keyOf(w);
    push(3, `Its letters in alphabetical order: ${en(key)}. That is the key`, `Его буквы по алфавиту: ${ru(key)}. Это ключ`);
    const g = groups.get(key);
    if (!g) {
      push(4, `No group has the key ${en(key)} yet`, `Группы с ключом ${ru(key)} ещё нет`);
      groups.set(key, []);
      push(5, `Open an empty group for ${en(key)}`, `Заводим пустую группу для ${ru(key)}`);
    } else
      push(
        4,
        `The group ${en(key)} is already there: ${list(g)}. ${en(w)} is their anagram`,
        `Группа ${ru(key)} уже есть: ${list(g)}. ${ru(w)} — их анаграмма`,
      );
    const group = groups.get(key) ?? [];
    group.push(w);
    added = i;
    push(6, `Add ${en(w)} to the group ${en(key)}: ${list(group)}`, `Кладём ${ru(w)} в группу ${ru(key)}: ${list(group)}`);
  }
  done = true;
  added = null;
  push(
    7,
    `Every word is in its group: return the ${groupsEn(groups.size)}`,
    `Все слова разложены: возвращаем ${groupsRu(groups.size)}`,
  );
  return f;
}

// The drawing: the words in a row with the current one under a pointer and its key below it,
// then the map, one row per group: the key, an arrow, the words of the group.
const WY = 28;
const WH = 36;
const CW = 48;
const GAP = 6;
const HEAD_Y = 128;
const ROW0 = 144;
const ROW_H = 30;
const ROW_GAP = 8;
const KEY_W = 52;
const WORDS_X = 84;

function render(v: View, lang: 'en' | 'ru'): string {
  const a = array({ values: WORDS, states: v.words, y: WY, w: CW, gap: GAP, h: WH, ptrs: [[v.word, 'word']] });
  let s = a.svg;
  if (v.word !== null && v.key !== null) {
    const label = `key = ${v.key}`;
    const half = label.length * 3.3;
    const x = Math.min(Math.max(a.X(v.word) + CW / 2, half + 2), W - half - 2);
    s += text(x, WY + WH + 42, label, 'th sm');
  }
  s += text(8, HEAD_Y, 'groups', 'th', 'start');
  s += text(64, HEAD_Y, lang === 'ru' ? 'ключ → слова' : 'key → words', 'ts', 'start');
  if (!v.groups.length) s += text(8, ROW0 + ROW_H / 2, '—', 'ts', 'start');
  v.groups.forEach((g, r) => {
    const y = ROW0 + r * (ROW_H + ROW_GAP);
    s += cell(8, y, KEY_W, ROW_H, g.keyState, g.key);
    s += edge(8 + KEY_W + 2, y + ROW_H / 2, WORDS_X - 2, y + ROW_H / 2, 'new', { arrow: true });
    if (!g.words.length) s += text(WORDS_X + 4, y + ROW_H / 2, '—', 'ts', 'start');
    g.words.forEach(([w, st], k) => (s += cell(WORDS_X + k * (CW + GAP), y, CW, ROW_H, st, w)));
  });
  return svg(ROW0 + 3 * (ROW_H + ROW_GAP), s, list(WORDS));
}

// Brute force without sorting: two words are anagrams when every letter appears in both the same number of times.
const anagrams = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  const count = new Map<string, number>();
  for (const c of a) count.set(c, (count.get(c) ?? 0) + 1);
  for (const c of b) count.set(c, (count.get(c) ?? 0) - 1);
  return [...count.values()].every((n) => n === 0);
};

export const bruteGroups = (words: readonly string[]): string[][] => {
  const out: string[][] = [];
  for (const w of words) {
    const g = out.find((x) => anagrams(x[0] ?? '', w));
    if (g) g.push(w);
    else out.push([w]);
  }
  return out;
};

const walkthrough: Walkthrough<View> = {
  slug: 'group-anagrams',
  pattern: 'hash-map',
  titleRu: 'Группировка анаграмм',
  hook: T('The sorted letters are the key, and a map collects the words per key: O(n · k log k).', 'Ключ — буквы слова по алфавиту, а словарь собирает слова по ключу, O(n · k log k).'),
  retold: T(
    `You get a list of words. Put them into groups so that each group holds the words made of the same letters, only in a different order. Our example: ${list(WORDS)} — three groups: [arc, car], [stop, pots, tops] and [rat].`,
    `Дан список слов. Нужно разложить их по группам так, чтобы в каждой группе были слова из одних и тех же букв, только в другом порядке. Наш пример: ${list(WORDS)} — три группы: [arc, car], [stop, pots, tops] и [rat].`,
  ),
  example: T(
    `words ${list(WORDS)}. A word's key is its letters in alphabetical order; the map keeps one group per key.`,
    `слова ${list(WORDS)}. Ключ слова — его буквы по алфавиту; в словаре по группе на каждый ключ.`,
  ),
  why: {
    en: [
      'Anagrams have the same letters in another order. Put the letters in alphabetical order and all anagrams turn into one string: "arc" and "car" both become "acr". That string is the key.',
      'The map finds the group of a key at once, so one pass over the words is enough: no word is compared with every other.',
      'A word whose key is new opens its own group. "rat" has no anagram here, so its group holds it alone.',
    ],
    ru: [
      'У анаграмм одни и те же буквы в другом порядке. Если расставить буквы по алфавиту, все анаграммы превратятся в одну строку: и «arc», и «car» дают «acr». Эта строка и есть ключ.',
      'Словарь сразу находит группу по ключу, поэтому хватает одного прохода по словам: каждое слово не сравниваем со всеми остальными.',
      'Слово с новым ключом заводит свою группу. У «rat» анаграмм нет, и в его группе оно одно.',
    ],
  },
  complexity: T(
    'Time O(n · k log k): n words, and the letters of each word, k of them, are sorted. Counting the 26 letters instead of sorting makes the key in O(k). Memory O(n · k): every word goes into the map once.',
    'Время O(n · k log k): n слов, и буквы каждого, а их k, сортируем. Если вместо сортировки считать 26 букв, ключ строится за O(k). Память O(n · k): каждое слово один раз попадает в словарь.',
  ),
  code: [
    'function groupAnagrams(words):',
    '    groups = empty map',
    '    for each word in words:',
    '        key = sort(word)',
    '        if key not in groups:',
    '            groups[key] = empty list',
    '        add word to groups[key]',
    '    return values of groups',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current word and its key', 'текущее слово и его ключ')],
    ['fr', T('in a group', 'в группе')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.view.groups.map((g) => g.words.map(([w]) => w));
    const want = bruteGroups(WORDS);
    return last.line === 7 && JSON.stringify(got) === JSON.stringify(want)
      ? { ok: true }
      : { ok: false, msg: `returned ${JSON.stringify(got)}, brute force ${JSON.stringify(want)}` };
  },
};

export default walkthrough;
