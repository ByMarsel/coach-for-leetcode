// 28. Find the Index of the First Occurrence in a String, on our own example: a window as long as the needle slides
// along the haystack and keeps the sum of its letter codes (a = 1, b = 2, …). Letters are compared only when the sums
// agree; "cbb" has the needle's sum but other letters, a false alarm the letter check catches.
import { T, array, pointer, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const HAY = 'ecbbadfg';
export const NEEDLE = 'bad';
const M = NEEDLE.length;
export const code = (c: string): number => c.charCodeAt(0) - 96;
const en = (s: string): string => `"${s}"`;
const ru = (s: string): string => `«${s}»`;

type View = {
  states: CellState[];
  needle: CellState[];
  right: number | null;
  sum: string;
  target: string;
  // What the run returned, null before a return.
  answer: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let m: number | null = null;
  let target: number | null = null;
  let sum: number | null = null;
  let right: number | null = null;
  let start: number | null = null;
  let answer: number | null = null;
  const show = (v: number | null): string => (v === null ? '–' : String(v));
  const vars = (): [string, string][] => [
    ['m', show(m)],
    ['target', show(target)],
    ['sum', show(sum)],
    ['right', show(right)],
    ['start', show(start)],
  ];
  // lo..hi is in the sum; inc is the letter just added, dec the one just taken away; hit colours the window.
  const view = (
    lo: number,
    hi: number,
    { inc = -1, dec = -1, hit, sumNote, needle = 'fr' }: { inc?: number; dec?: number; hit?: CellState; sumNote?: string; needle?: CellState } = {},
  ): View => ({
    states: [...HAY].map((_, j): CellState =>
      j >= lo && j <= hi && hit ? hit : j === inc ? 'cur' : j === dec ? 'alt' : j >= lo && j <= hi ? 'fr' : j < lo ? 'out' : 'new',
    ),
    needle: [...NEEDLE].map(() => needle),
    right,
    sum: sumNote ?? show(sum),
    target: show(target),
    answer,
  });
  const push = (line: number, v: View, capEn: string, capRu: string): void => {
    f.push({ line, vars: vars(), cap: T(capEn, capRu), view: v });
  };

  m = M;
  push(1, view(0, -1), `The needle has ${M} letters: every window is ${M} letters long`, `В образце ${M} буквы: каждое окно длиной ${M}`);
  target = [...NEEDLE].reduce((p, c) => p + code(c), 0);
  const parts = [...NEEDLE].map((c) => `${c} = ${code(c)}`).join(', ');
  const adds = [...NEEDLE].map(code).join(' + ');
  push(2, view(0, -1), `Letter codes of the needle: ${parts}. target = ${adds} = ${target}`, `Коды букв образца: ${parts}. target = ${adds} = ${target}`);
  sum = 0;
  push(3, view(0, -1), 'The window is empty: sum = 0', 'Окно пустое: sum = 0');
  for (let r = 0; r < HAY.length; r++) {
    right = r;
    const c = HAY.charAt(r);
    const lo = Math.max(0, r - M);
    push(4, view(lo, r - 1, { inc: r }), `right = ${r}: ${en(c)} comes in, its code is ${code(c)}`, `right = ${r}: входит ${ru(c)}, её код ${code(c)}`);
    const before = sum;
    sum += code(c);
    const added = `${before} + ${code(c)} = ${sum}`;
    push(5, view(lo, r - 1, { inc: r, sumNote: added }), `sum = ${added}`, `sum = ${added}`);
    const from = Math.max(0, r - M + 1);
    if (r >= M) {
      const d = HAY.charAt(r - M);
      push(
        6,
        view(lo, r - 1, { inc: r }),
        `${r} ≥ m = ${M}: the window has ${M + 1} letters, ${en(d)} at index ${r - M} has to leave`,
        `${r} ≥ m = ${M}: в окне ${M + 1} буквы, ${ru(d)} с индексом ${r - M} должна уйти`,
      );
      const mid = sum;
      sum -= code(d);
      const taken = `${mid} - ${code(d)} = ${sum}`;
      push(
        7,
        view(from, r - 1, { inc: r, dec: r - M, sumNote: taken }),
        `sum = ${taken}: the sum of ${en(HAY.slice(from, r + 1))}`,
        `sum = ${taken}: это сумма ${ru(HAY.slice(from, r + 1))}`,
      );
    } else {
      push(6, view(0, r), `${r} < m = ${M}: nothing leaves yet`, `${r} < m = ${M}: пока ничего не уходит`);
    }
    const win = HAY.slice(from, r + 1);
    if (r < M - 1) {
      push(
        8,
        view(from, r),
        `Only ${r + 1} of ${M} letters so far: no window to check yet`,
        `Пока только ${r + 1} из ${M} букв: проверять ещё нечего`,
      );
      continue;
    }
    if (sum !== target) {
      push(
        8,
        view(from, r),
        `${en(win)} sums to ${sum}, not ${target}: it cannot be ${en(NEEDLE)}, the letters are not even compared`,
        `${ru(win)} даёт ${sum}, а не ${target}: это точно не ${ru(NEEDLE)}, буквы даже не сравниваем`,
      );
      continue;
    }
    push(8, view(from, r), `${en(win)} sums to ${sum} = target: it may be the needle`, `${ru(win)} даёт ${sum} = target: может быть, это образец`);
    start = from;
    push(9, view(from, r), `start = ${r} - ${M} + 1 = ${from}`, `start = ${r} - ${M} + 1 = ${from}`);
    if (win !== NEEDLE) {
      const k = [...win].findIndex((ch, j) => ch !== NEEDLE[j]);
      push(
        10,
        view(from, r, { hit: 'alt', needle: 'alt' }),
        `A false alarm: the same sum ${sum}, but ${en(win[k] ?? '')} ≠ ${en(NEEDLE[k] ?? '')} at letter ${k + 1}. Equal sums do not prove equal letters`,
        `Ложная тревога: сумма та же, ${sum}, но буква ${k + 1}: ${ru(win[k] ?? '')} ≠ ${ru(NEEDLE[k] ?? '')}. Равные суммы ещё не значат равные буквы`,
      );
      continue;
    }
    push(10, view(from, r, { hit: 'done', needle: 'done' }), `Letter by letter, ${en(win)} is the needle`, `Буква за буквой ${ru(win)} совпадает с образцом`);
    answer = from;
    push(
      11,
      view(from, r, { hit: 'done', needle: 'done' }),
      `return ${from}: the needle first starts at index ${from}, the rest of the haystack is never read`,
      `возвращаем ${from}: образец впервые начинается с индекса ${from}, остаток строки даже не читаем`,
    );
    return f;
  }
  right = null;
  start = null;
  answer = -1;
  push(12, view(0, -1), 'No window matched: return -1', 'Ни одно окно не совпало: возвращаем -1');
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-the-index-of-the-first-occurrence-in-a-string',
  pattern: 'sliding-window',
  titleRu: 'Поиск первого вхождения подстроки',
  hook: T('A rolling sum of letter codes skips windows; equal sums get a full check: O(n + m), worst O(n · m).', 'Окно хранит сумму кодов букв, буквы сверяем лишь при равной сумме: O(n + m), в худшем O(n · m).'),
  retold: T(
    `You get two strings, a long haystack and a short needle. Return the index where the needle first appears in the haystack, or -1 if it never does. Our example: ${en(NEEDLE)} in ${en(HAY)} — the answer is 3.`,
    `Даны две строки: длинная и короткий образец. Верни индекс, с которого образец впервые встречается в длинной строке, или -1, если не встречается. Наш пример: ${ru(NEEDLE)} в ${ru(HAY)} — ответ 3.`,
  ),
  example: T(
    `haystack = ${en(HAY)}, needle = ${en(NEEDLE)}. Each letter has a code, a = 1, b = 2, …; the window keeps the sum of its codes.`,
    `haystack = ${ru(HAY)}, needle = ${ru(NEEDLE)}. У каждой буквы есть код, a = 1, b = 2, …; окно хранит сумму своих кодов.`,
  ),
  why: {
    en: [
      'The window is always as long as the needle and moves one letter at a time, so every place the needle could start is checked, the first one first.',
      'If the sums differ, the letters differ: such a window is skipped in O(1). The sum is updated like a running sum, one code in and one out.',
      'Equal sums do not mean equal letters ("cbb" and "bad" both make 7), so a window with the right sum is still compared letter by letter.',
    ],
    ru: [
      'Окно всегда длиной с образец и сдвигается на одну букву, поэтому проверяется каждое место, где мог бы начаться образец, и первое — первым.',
      'Если суммы разные, то и буквы разные: такое окно отбрасывается за O(1). Сумма обновляется, как текущая сумма: один код входит, один выходит.',
      'Равные суммы ещё не значат равные буквы («cbb» и «bad» обе дают 7), поэтому окно с нужной суммой всё равно сравниваем по буквам.',
    ],
  },
  complexity: T(
    'Time: the sums take O(n + m), plus O(m) for each window whose sum matches. With few false alarms that is O(n + m); in the worst case, when nearly every window has the right sum, O(n · m). Memory O(1).',
    'Время: суммы стоят O(n + m), и ещё O(m) за каждое окно с совпавшей суммой. Если ложных тревог мало, выходит O(n + m); в худшем случае, когда нужная сумма почти у каждого окна, O(n · m). Память O(1).',
  ),
  code: [
    'function strStr(haystack, needle):',
    '    m = len(needle)',
    '    target = sum of code(c) for c in needle  // a = 1, …',
    '    sum = 0',
    '    for right from 0 to len(haystack) - 1:',
    '        sum = sum + code(haystack[right])',
    '        if right >= m:',
    '            sum = sum - code(haystack[right - m])',
    '        if right >= m - 1 and sum == target:',
    '            start = right - m + 1',
    '            if haystack[start .. right] == needle:',
    '                return start',
    '    return -1',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('window', 'окно')],
    ['cur', T('letter coming in', 'входящая буква')],
    ['alt', T('letter going out, a false alarm', 'уходящая буква, ложная тревога')],
    ['out', T('left the window', 'вышло из окна')],
    ['done', T('the needle', 'образец')],
  ],
  frames,
  render(view) {
    const Y = 28;
    const H = 40;
    const a = array({ values: [...HAY], states: view.states, y: Y, h: H });
    let s = a.svg;
    // The code of each letter under it, then the pointer below the codes.
    [...HAY].forEach((c, j) => (s += text(a.X(j) + a.w / 2, Y + H + 12, code(c), 'ts')));
    if (view.right !== null) s += pointer(a.X(view.right) + a.w / 2, Y + H + 22, 'right');
    s += row('needle', [...NEEDLE].map((c, j): [string, CellState] => [c, view.needle[j] ?? 'fr']), 140);
    s += text(8, 196, 'sum', 'th', 'start') + text(64, 196, view.sum, 't', 'start');
    s += text(200, 196, 'target', 'th', 'start') + text(260, 196, view.target, 't', 'start');
    return svg(214, s, `${NEEDLE} in ${HAY}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 11 || last.line === 12 ? last.view.answer : null;
    const want = HAY.indexOf(NEEDLE);
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
