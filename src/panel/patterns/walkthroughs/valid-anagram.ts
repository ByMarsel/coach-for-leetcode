// 242. Valid Anagram, on our own example: count the letters of s, take the letters of t away, nothing may go below 0.
import { T, cell, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const S = 'secure';
const TT = 'rescue';
const CW = 30;
const GAP = 6;
const X0 = 100;
const X = (k: number): number => X0 + k * (CW + GAP);
const S_Y = 8;
const T_Y = 52;
const COUNT_Y = 116;
const showCount = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

// result is what the run returned, null before a return.
type View = { s: CellState[]; t: CellState[]; count: [string, number, CellState][]; result: boolean | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let count: Map<string, number> | null = null;
  let c: string | null = null;
  // How far each pass has gone; the cell at the index is the current one.
  let si = -1;
  let ti = -1;
  let changed: string | null = null;
  let result: boolean | null = null;
  const tStates: CellState[] = [...TT].map(() => 'new');
  const vars = (): [string, string][] => [
    ['count', showCount(count)],
    ['c', c ?? '–'],
  ];
  const view = (): View => ({
    s: [...S].map((_, k): CellState => (result ? 'done' : k < si || ti >= 0 ? 'fr' : k === si ? 'cur' : 'new')),
    t: tStates.map((st, k): CellState => (result ? 'done' : k === ti ? 'cur' : st)),
    count: [...(count ?? [])].map(([key, v]): [string, number, CellState] => [
      key,
      v,
      result ? 'done' : v < 0 ? 'alt' : key === changed ? 'cur' : v === 0 ? 'out' : 'fr',
    ]),
    result,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  push(1, `Both words have ${S.length} letters: the lengths match`, `В обоих словах по ${S.length} букв: длины совпадают`);
  count = new Map();
  push(3, 'Start with an empty map: every letter counts 0', 'Начинаем с пустого словаря: у каждой буквы счётчик 0');
  for (si = 0; si < S.length; si++) {
    c = S[si] ?? '';
    changed = null;
    push(4, `Next letter of s: ${c}`, `Следующая буква s: ${c}`);
    count.set(c, (count.get(c) ?? 0) + 1);
    changed = c;
    const n = count.get(c) ?? 0;
    push(5, n === 1 ? `First ${c}: count[${c}] = 1` : `One more ${c}: count[${c}] = ${n}`, n === 1 ? `Первая ${c}: count[${c}] = 1` : `Ещё одна ${c}: count[${c}] = ${n}`);
  }
  si = S.length;
  for (ti = 0; ti < TT.length; ti++) {
    c = TT[ti] ?? '';
    changed = null;
    push(6, `Next letter of t: ${c}`, `Следующая буква t: ${c}`);
    const n = (count.get(c) ?? 0) - 1;
    count.set(c, n);
    changed = c;
    tStates[ti] = n < 0 ? 'alt' : 'fr';
    push(
      7,
      n > 0 ? `Take one ${c} away: count[${c}] = ${n}, one more is left` : `Take one ${c} away: count[${c}] = ${n}`,
      n > 0 ? `Снимаем одну ${c}: count[${c}] = ${n}, ещё одна осталась` : `Снимаем одну ${c}: count[${c}] = ${n}`,
    );
    if (n < 0) {
      push(8, `count[${c}] is below 0: t has more ${c} than s`, `count[${c}] ниже 0: в t букв ${c} больше, чем в s`);
      result = false;
      push(9, 'Return false', 'Возвращаем false');
      return f;
    }
    push(8, n === 0 ? `count[${c}] = 0: every ${c} of s is used` : `count[${c}] = ${n}, not below 0`, n === 0 ? `count[${c}] = 0: все ${c} из s потрачены` : `count[${c}] = ${n}, не ниже 0`);
  }
  ti = -1;
  changed = null;
  result = true;
  push(
    10,
    'Nothing went below 0 and the lengths are equal, so every count is 0: return true',
    'Ничего не ушло ниже 0, а длины равны, значит, все счётчики 0: возвращаем true',
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'valid-anagram',
  pattern: 'hash-map',
  titleRu: 'Проверка анаграммы',
  hook: T('Count letters up for s and down for t; any count below 0 means no: O(n) time, O(1) memory.', 'Буквы s прибавляем к счётчику, буквы t вычитаем; ушло ниже 0 — не анаграмма, O(n).'),
  retold: T(
    `You get two words, s and t. Find out whether the letters of s can be rearranged to make t. Our example: "${S}" and "${TT}" — yes, both have the same letters, two e's included.`,
    `Даны два слова, s и t. Нужно понять, можно ли переставить буквы s так, чтобы получилось t. Наш пример: «${S}» и «${TT}» — да, буквы одни и те же, включая две e.`,
  ),
  example: T(
    `s = "${S}", t = "${TT}". Under the words is the map: letter and its count.`,
    `s = «${S}», t = «${TT}». Под словами — словарь: буква и её счётчик.`,
  ),
  why: {
    en: [
      'Anagrams have the same letters the same number of times, only in a different order. So compare counts, not positions.',
      's adds one for each of its letters, t takes one away. A count below 0 means t has that letter more times than s: false at once.',
      'The lengths are equal, so if nothing went below 0, nothing is left above 0 either: every count is 0, and the answer is true.',
    ],
    ru: [
      'У анаграмм одни и те же буквы одинаковое число раз, только в другом порядке. Поэтому сравниваем счётчики, а не позиции.',
      's добавляет единицу за каждую свою букву, t снимает. Счётчик ниже 0 — в t этой буквы больше, чем в s: сразу false.',
      'Длины равны, поэтому если ничего не ушло ниже 0, то и выше 0 ничего не осталось: все счётчики 0, ответ true.',
    ],
  },
  complexity: T(
    'Time O(n): one pass over each word. Memory O(1): at most 26 counts for lowercase letters, however long the words.',
    'Время O(n): по одному проходу по каждому слову. Память O(1): для строчных букв не больше 26 счётчиков, какой бы длины ни были слова.',
  ),
  code: [
    'function isAnagram(s, t):',
    '    if len(s) != len(t):',
    '        return false',
    '    count = empty map  // missing keys: 0',
    '    for each c in s:',
    '        count[c] = count[c] + 1',
    '    for each c in t:',
    '        count[c] = count[c] - 1',
    '        if count[c] < 0:',
    '            return false',
    '    return true',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current letter', 'текущая буква')],
    ['fr', T('counted', 'посчитано')],
    ['out', T('count is 0', 'счётчик 0')],
    ['alt', T('below 0', 'ниже 0')],
    ['done', T('anagram', 'анаграмма')],
  ],
  frames,
  render(view) {
    let s = text(8, S_Y + 16, 's', 'th', 'start') + text(8, T_Y + 16, 't', 'th', 'start');
    view.s.forEach((st, k) => (s += cell(X(k), S_Y, CW, 32, st, S[k])));
    view.t.forEach((st, k) => (s += cell(X(k), T_Y, CW, 32, st, TT[k])));
    s += text(8, COUNT_Y + 16, 'count', 'th', 'start');
    if (!view.count.length) s += text(X0, COUNT_Y + 16, '—', 'ts', 'start');
    view.count.forEach(([key, v, st], k) => (s += text(X(k) + CW / 2, COUNT_Y - 10, key, 'ts') + cell(X(k), COUNT_Y, CW, 32, st, v)));
    return svg(156, s, `${S}, ${TT}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.view.result;
    const want = [...S].sort().join('') === [...TT].sort().join('');
    return (last.line === 10 || last.line === 9 || last.line === 2) && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
