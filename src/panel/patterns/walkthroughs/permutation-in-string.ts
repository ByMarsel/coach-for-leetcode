// 567. Permutation in String, on our own example: a window as long as s1 slides along s2 and one map, need, says how
// many of each letter the window still lacks. "toll" has the right letters but the wrong counts; "loto" brings every
// count to 0.
import { T, array, cell, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const S1 = 'loot';
export const S2 = 'tollotool';
const M = S1.length;
const en = (s: string): string => `"${s}"`;
const ru = (s: string): string => `«${s}»`;
const showNeed = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

type View = {
  states: CellState[];
  right: number | null;
  need: [string, number, CellState][];
  // What the run returned, null before a return.
  answer: boolean | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let m: number | null = null;
  let need: Map<string, number> | null = null;
  let right: number | null = null;
  let answer: boolean | null = null;
  const vars = (): [string, string][] => [
    ['m', m === null ? '–' : String(m)],
    ['need', showNeed(need)],
    ['right', right === null ? '–' : String(right)],
  ];
  // lo..hi is the window; inc is the letter just taken in, dec the one just given back; changed is the count touched.
  const view = (lo: number, hi: number, { inc = -1, dec = -1, changed = [] as string[], found = false } = {}): View => ({
    states: [...S2].map((_, j): CellState =>
      found && j >= lo && j <= hi ? 'done' : j === inc ? 'cur' : j === dec ? 'alt' : j >= lo && j <= hi ? 'fr' : j < lo ? 'out' : 'new',
    ),
    right,
    need: [...(need ?? [])].map(([k, v]): [string, number, CellState] => [
      k,
      v,
      found ? 'done' : changed.includes(k) ? 'cur' : v < 0 ? 'alt' : v === 0 ? 'out' : 'new',
    ]),
    answer,
  });
  const push = (line: number, v: View, capEn: string, capRu: string): void => {
    f.push({ line, vars: vars(), cap: T(capEn, capRu), view: v });
  };
  // What the counts say about the window, in words.
  const state = (): [string, string] => {
    const lack = [...(need ?? [])].filter(([, v]) => v > 0);
    const extra = [...(need ?? [])].filter(([, v]) => v < 0);
    const lackEn = lack.map(([k, v]) => `${v} × ${en(k)}`).join(', ');
    const lackRu = lack.map(([k, v]) => `${v} × ${ru(k)}`).join(', ');
    const extraEn = extra.map(([k, v]) => `${-v} × ${en(k)}`).join(', ');
    const extraRu = extra.map(([k, v]) => `${-v} × ${ru(k)}`).join(', ');
    if (!extra.length) return [`still lacking ${lackEn}`, `ещё не хватает ${lackRu}`];
    return [`${extraEn} too many and ${lackEn} short`, `лишнее: ${extraRu}, не хватает: ${lackRu}`];
  };

  m = M;
  push(1, view(0, -1), `s1 has ${M} letters: the window is ${M} letters long`, `В s1 ${M} буквы: окно длиной ${M}`);
  need = new Map();
  for (const c of S1) need.set(c, (need.get(c) ?? 0) + 1);
  push(
    2,
    view(0, -1),
    `Count the letters of s1: the window has to collect ${showNeed(need)}`,
    `Считаем буквы s1: окно должно собрать ${showNeed(need)}`,
  );
  for (let r = 0; r < S2.length; r++) {
    right = r;
    const c = S2.charAt(r);
    const lo = Math.max(0, r - M);
    push(3, view(lo, r - 1, { inc: r }), `right = ${r}: ${en(c)} comes in`, `right = ${r}: входит ${ru(c)}`);
    need.set(c, (need.get(c) ?? 0) - 1);
    push(4, view(lo, r - 1, { inc: r, changed: [c] }), `need[${c}] = ${need.get(c)}`, `need[${c}] = ${need.get(c)}`);
    const from = Math.max(0, r - M + 1);
    if (r >= M) {
      const d = S2.charAt(r - M);
      push(
        5,
        view(lo, r - 1, { inc: r }),
        `${r} ≥ m = ${M}: the window has ${M + 1} letters, ${en(d)} at index ${r - M} has to leave`,
        `${r} ≥ m = ${M}: в окне ${M + 1} букв, ${ru(d)} с индексом ${r - M} должна уйти`,
      );
      need.set(d, (need.get(d) ?? 0) + 1);
      push(
        6,
        view(from, r - 1, { inc: r, dec: r - M, changed: [d] }),
        `${en(d)} goes back: need[${d}] = ${need.get(d)}. The window is ${en(S2.slice(from, r + 1))}`,
        `${ru(d)} возвращается: need[${d}] = ${need.get(d)}. Окно — ${ru(S2.slice(from, r + 1))}`,
      );
    } else {
      push(5, view(0, r), `${r} < m = ${M}: nothing leaves yet`, `${r} < m = ${M}: пока ничего не уходит`);
    }
    const win = S2.slice(from, r + 1);
    const zero = [...need.values()].every((v) => v === 0);
    if (!zero) {
      const [sEn, sRu] = state();
      const sameSet = r >= M - 1 && [...new Set(win)].sort().join('') === [...new Set(S1)].sort().join('');
      push(
        7,
        view(from, r),
        r < M - 1
          ? `Not every count is 0: the window is not full yet, ${sEn}`
          : sameSet
            ? `${en(win)} has the same letters as s1, but not as many of each: ${sEn}`
            : `${en(win)}: ${sEn}`,
        r < M - 1
          ? `Не все счётчики 0: окно ещё не набралось, ${sRu}`
          : sameSet
            ? `В ${ru(win)} те же буквы, что в s1, но не в том количестве: ${sRu}`
            : `${ru(win)}: ${sRu}`,
      );
      continue;
    }
    push(7, view(from, r, { found: true }), `Every count in need is 0: ${en(win)} has exactly the letters of s1`, `Все счётчики need равны 0: в ${ru(win)} ровно буквы s1`);
    answer = true;
    push(
      8,
      view(from, r, { found: true }),
      `return true: ${en(win)} at index ${from} is a permutation of ${en(S1)}, the rest of s2 is never read`,
      `возвращаем true: ${ru(win)} с индекса ${from} — перестановка ${ru(S1)}, остаток s2 даже не читаем`,
    );
    return f;
  }
  right = null;
  answer = false;
  push(9, view(0, -1), 'No window had every count at 0: return false', 'Ни в одном окне счётчики не обнулились: возвращаем false');
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'permutation-in-string',
  pattern: 'sliding-window',
  titleRu: 'Перестановка в строке',
  hook: T('A window as long as s1 slides over s2 with letter counts; all zero means a match, O(26 · n).', 'Окно длины s1 скользит по s2 со счётчиками букв; все нули — перестановка найдена, O(26 · n).'),
  retold: T(
    `You get two strings, s1 and s2. Find out whether s2 contains s1 with its letters in some order, as one piece of letters in a row. Our example: s1 = ${en(S1)}, s2 = ${en(S2)} — yes: "loto" at index 3.`,
    `Даны две строки, s1 и s2. Нужно понять, есть ли в s2 кусок подряд идущих букв, который состоит из букв s1 в каком-то порядке. Наш пример: s1 = ${ru(S1)}, s2 = ${ru(S2)} — да: «loto» с индекса 3.`,
  ),
  example: T(
    `s1 = ${en(S1)}, s2 = ${en(S2)}. Under s2 is need: how many of each letter the window still lacks. 0 is faded, below 0 means too many.`,
    `s1 = ${ru(S1)}, s2 = ${ru(S2)}. Под s2 — need: сколько каких букв окну ещё не хватает. 0 — бледный, меньше 0 — лишняя буква.`,
  ),
  why: {
    en: [
      'A permutation of s1 is exactly as long as s1, so only windows of that length can be one, and the window slides one letter at a time over every place it could start.',
      'need starts as the counts of s1; a letter coming in takes one away, a letter leaving gives one back. Every count is 0 exactly when the window has the same letters as s1, each the same number of times.',
      'Having the right letters is not enough: "toll" has l, o and t, but one "l" too many and one "o" short. That is why the map keeps counts, not a set.',
    ],
    ru: [
      'Перестановка s1 той же длины, что и s1, поэтому подходят только окна этой длины, а окно сдвигается на одну букву и проходит все места, где она могла бы начаться.',
      'need начинается со счётчиков s1; вошедшая буква отнимает единицу, ушедшая возвращает. Все счётчики равны 0 ровно тогда, когда в окне те же буквы, что в s1, и столько же раз каждая.',
      'Мало, чтобы буквы были те же: в «toll» есть l, o и t, но одна «l» лишняя и одной «o» не хватает. Поэтому словарь хранит счётчики, а не множество.',
    ],
  },
  complexity: T(
    'Time O(26 · n), where n is the length of s2: each letter comes in and leaves once, and checking need looks at most at 26 counts. Memory O(1): at most 26 counts.',
    'Время O(26 · n), где n — длина s2: каждая буква один раз входит и один раз выходит, а проверка need смотрит не больше 26 счётчиков. Память O(1): не больше 26 счётчиков.',
  ),
  code: [
    'function checkInclusion(s1, s2):',
    '    m = len(s1)',
    '    need = count of each letter in s1  // missing keys: 0',
    '    for right from 0 to len(s2) - 1:',
    '        need[s2[right]] = need[s2[right]] - 1',
    '        if right >= m:',
    '            need[s2[right - m]] = need[s2[right - m]] + 1',
    '        if every count in need is 0:',
    '            return true',
    '    return false',
  ],
  legend: [
    ['new', T('not reached yet, still lacking', 'ещё не дошли, не хватает')],
    ['fr', T('window', 'окно')],
    ['cur', T('letter coming in', 'входящая буква')],
    ['alt', T('letter going out, too many', 'уходящая буква, лишняя')],
    ['out', T('left the window, count 0', 'вышло из окна, счётчик 0')],
    ['done', T('a permutation of s1', 'перестановка s1')],
  ],
  frames,
  render(view) {
    const a = array({ values: [...S2], states: view.states, ptrs: [[view.right, 'right']] });
    let s = a.svg;
    const Y = 132;
    const X0 = 104;
    s += text(8, Y + 16, 'need', 'th', 'start');
    if (!view.need.length) s += text(X0, Y + 16, '—', 'ts', 'start');
    view.need.forEach(([key, v, st], k) => (s += text(X0 + k * 36 + 15, Y - 10, key, 'ts') + cell(X0 + k * 36, Y, 30, 32, st, v)));
    s += text(240, Y + 16, `s1 = "${S1}"`, 'ts', 'start');
    return svg(176, s, `s1 = "${S1}", s2 = "${S2}"`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const sorted = [...S1].sort().join('');
    let want = false;
    for (let i = 0; i + M <= S2.length; i++) if ([...S2.slice(i, i + M)].sort().join('') === sorted) want = true;
    const got = last.line === 8 || last.line === 9 ? last.view.answer : null;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
