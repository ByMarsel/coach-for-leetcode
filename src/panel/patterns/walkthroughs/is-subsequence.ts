// 392. Is Subsequence, on our own example: j walks the long string every step, i walks the short one only on a match.
import { T, array, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

// The run: "cat" in "chart" is a subsequence.
const SHORT = 'cat';
const LONG = 'chart';
// The one line at the end of the run: "tac" in "chart" is not.
export const SWAPPED = 'tac';

// s on top, t below, both from the same left edge with the same cell width, like the card's two-arrays run.
const X0 = 72;
const YS = 24;
const YT = 132;
const H = 40;

// The greedy walk of the pseudocode: is s a subsequence of t?
export const greedy = (s: string, t: string): boolean => {
  let i = 0;
  for (let j = 0; i < s.length && j < t.length; j++) if (s[i] === t[j]) i++;
  return i === s.length;
};

// Brute force for the tests: try every way to pick len(s) letters of t, left to right.
export const bruteForce = (s: string, t: string): boolean => {
  const pick = (i: number, from: number): boolean => {
    if (i === s.length) return true;
    for (let j = from; j < t.length; j++) if (t[j] === s[i] && pick(i + 1, j + 1)) return true;
    return false;
  };
  return pick(0, 0);
};

const en = (c: string | undefined): string => `"${c ?? ''}"`;
const ru = (c: string | undefined): string => `«${c ?? ''}»`;

type View = {
  s: CellState[];
  t: CellState[];
  i: number | null;
  j: number | null;
  // Matched letters as [index in s, index in t]; each pair is joined by a line.
  pairs: [number, number][];
  answer: boolean | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let i: number | null = null;
  let j: number | null = null;
  const pairs: [number, number][] = [];
  // Letters of t that j passed without a match.
  const skipped = new Set<number>();
  let answer: boolean | null = null;
  const vars = (): [string, string][] => [
    ['i', show(i)],
    ['j', show(j)],
    ['s[i]', show(i === null ? null : SHORT[i])],
    ['t[j]', show(j === null ? null : LONG[j])],
  ];
  const view = (): View => ({
    s: [...SHORT].map((_, k): CellState => (pairs.some(([a]) => a === k) ? 'done' : k === i ? 'cur' : 'fr')),
    t: [...LONG].map((_, k): CellState => (pairs.some(([, b]) => b === k) ? 'done' : skipped.has(k) ? 'out' : k === j ? 'cur' : 'fr')),
    i,
    j,
    pairs: pairs.map(([a, b]) => [a, b]),
    answer,
  });
  const push = (line: number, capEn: string, capRu: string): void => {
    f.push({ line, vars: vars(), cap: T(capEn, capRu), view: view() });
  };

  i = 0;
  push(1, `i starts at the first letter of s, ${en(SHORT[i])}: the letter to find first`, `i — на первой букве s, ${ru(SHORT[i])}: её ищем первой`);
  j = 0;
  push(2, `j starts at the first letter of t, ${en(LONG[j])}`, `j — на первой букве t, ${ru(LONG[j])}`);
  while (i < SHORT.length && j < LONG.length) {
    push(
      3,
      `${i} < ${SHORT.length} and ${j} < ${LONG.length}: there are letters left to find and letters left to look at`,
      `${i} < ${SHORT.length} и ${j} < ${LONG.length}: ещё есть что искать и где искать`,
    );
    const a = SHORT[i];
    const b = LONG[j];
    const match = a === b;
    if (match) {
      push(4, `s[${i}] = ${en(a)} and t[${j}] = ${en(b)}: the same letter`, `s[${i}] = ${ru(a)} и t[${j}] = ${ru(b)}: одна и та же буква`);
      pairs.push([i, j]);
      i++;
      push(
        5,
        i < SHORT.length
          ? `${en(a)} is found at t[${j}]: i moves on to ${en(SHORT[i])}, the next letter to find`
          : `${en(a)} is found at t[${j}]: i = ${i}, every letter of s is found`,
        i < SHORT.length
          ? `${ru(a)} нашлась в t[${j}]: i переходит к ${ru(SHORT[i])}, следующей букве`
          : `${ru(a)} нашлась в t[${j}]: i = ${i}, все буквы s найдены`,
      );
    } else {
      push(
        4,
        `s[${i}] = ${en(a)} and t[${j}] = ${en(b)} differ: ${en(b)} is not the letter we need`,
        `s[${i}] = ${ru(a)} и t[${j}] = ${ru(b)} — разные буквы: ${ru(b)} нам не нужна`,
      );
      skipped.add(j);
    }
    j++;
    const next = LONG[j];
    if (j >= LONG.length) push(6, `j = ${j}: t is over`, `j = ${j}: строка t закончилась`);
    else if (match) push(6, `j moves on to ${en(next)}`, `j переходит к ${ru(next)}`);
    else push(6, `${en(b)} is skipped: j moves on to ${en(next)}`, `${ru(b)} пропускаем: j переходит к ${ru(next)}`);
  }
  if (i >= SHORT.length)
    push(3, `${i} < ${SHORT.length} is false: nothing left to find, the loop ends`, `${i} < ${SHORT.length} неверно: искать больше нечего, цикл закончился`);
  else
    push(
      3,
      `${j} < ${LONG.length} is false: t is over before ${en(SHORT[i])} is found, the loop ends`,
      `${j} < ${LONG.length} неверно: t закончилась раньше, чем нашлась ${ru(SHORT[i])}, цикл закончился`,
    );
  answer = i === SHORT.length;
  // The one line about "tac": its "t" is the last letter of "chart" (the tests hold that).
  const tacEn = `With ${en(SWAPPED)} it would be false: the only ${en(SWAPPED[0])} in ${en(LONG)} is its last letter, so nothing is left for ${en(SWAPPED[1])} and ${en(SWAPPED[2])} after it`;
  const tacRu = `Для ${ru(SWAPPED)} было бы false: единственная ${ru(SWAPPED[0])} в ${ru(LONG)} — последняя буква, и после неё для ${ru(SWAPPED[1])} и ${ru(SWAPPED[2])} ничего не осталось`;
  push(
    7,
    answer ? `i = ${i} = len(s): return true. ${tacEn}` : `i = ${i}, but len(s) = ${SHORT.length}: return false`,
    answer ? `i = ${i} = len(s): возвращаем true. ${tacRu}` : `i = ${i}, а len(s) = ${SHORT.length}: возвращаем false`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'is-subsequence',
  pattern: 'two-pointers',
  titleRu: 'Проверка подпоследовательности',
  hook: T('j walks the long string every step, i moves along the short one only on a match: O(n).', 'j идёт по длинной строке каждый шаг, i сдвигается по короткой только при совпадении — O(n).'),
  retold: T(
    `You get two strings, a short one and a long one. Find out whether you can get the short one from the long one by crossing out some of its letters, without changing the order of the rest. Our examples: "${SHORT}" in "${LONG}" — yes; "${SWAPPED}" in "${LONG}" — no.`,
    `Даны две строки, короткая и длинная. Нужно понять, можно ли получить короткую из длинной, вычёркивая в длинной буквы и не меняя порядок оставшихся. Наши примеры: «${SHORT}» в «${LONG}» — да; «${SWAPPED}» в «${LONG}» — нет.`,
  ),
  example: T(
    `s = "${SHORT}", t = "${LONG}". j walks along t every step, i walks along s only when the letters match.`,
    `s = «${SHORT}», t = «${LONG}». j идёт по t на каждом шаге, i идёт по s, только когда буквы совпали.`,
  ),
  why: {
    en: [
      'Taking the first matching letter of t is never worse than taking a later one: whatever fits after a later match also fits after the earlier one, because more of t is left.',
      'A letter of t that is not the one we look for is of no use later either: the next letters of s have to come after the current one, and this letter is before it.',
      'If i reaches the end of s, every letter is found in order: yes. If t runs out first, a letter of s has no place after the ones before it: no.',
    ],
    ru: [
      'Взять первую подходящую букву t никогда не хуже, чем более позднюю: всё, что поместится после поздней, поместится и после ранней — после неё t осталось больше.',
      'Буква t, которая не равна искомой, не пригодится и потом: следующие буквы s должны стоять после текущей, а эта буква — раньше неё.',
      'Если i дошёл до конца s, все буквы нашлись по порядку: да. Если раньше кончилась t, какой-то букве s не нашлось места после предыдущих: нет.',
    ],
  },
  complexity: T(
    'Time O(n), where n is the length of t: j moves one letter every step, so the loop runs at most n times. Memory O(1): only two indices.',
    'Время O(n), где n — длина t: j сдвигается на букву каждый шаг, поэтому цикл идёт не больше n раз. Память O(1): только два индекса.',
  ),
  code: [
    'function isSubsequence(s, t):',
    '    i = 0',
    '    j = 0',
    '    while i < len(s) and j < len(t):',
    '        if s[i] == t[j]:',
    '            i = i + 1',
    '        j = j + 1',
    '    return i == len(s)',
  ],
  legend: [
    ['fr', T('not reached yet', 'ещё не дошли')],
    ['cur', T('under a pointer', 'под указателем')],
    ['done', T('matched', 'совпали')],
    ['out', T('skipped in t', 'пропущены в t')],
  ],
  frames,
  render(view) {
    const bottom = array({ values: [...LONG], states: view.t, y: YT, x0: X0, ptrs: [[view.j, 'j']] });
    const top = array({ values: [...SHORT], states: view.s, y: YS, x0: X0, w: bottom.w, ptrs: [[view.i, 'i']] });
    // A matched pair: from under its letter in s down to just above the index of its letter in t.
    const lines = view.pairs
      .map(([a, b]) => edge(top.X(a) + top.w / 2, YS + H + 2, bottom.X(b) + bottom.w / 2, YT - 22, 'tree'))
      .join('');
    const labels = text(8, YS + H / 2, 's', 'th', 'start') + text(8, YT + H / 2, 't', 'th', 'start');
    return svg(YT + H + 40, labels + lines + top.svg + bottom.svg, `"${SHORT}" in "${LONG}"`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 7 ? last.view.answer : null;
    const want = bruteForce(SHORT, LONG);
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
