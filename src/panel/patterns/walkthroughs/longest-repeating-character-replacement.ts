// 424. Longest Repeating Character Replacement, on our own example: the window may keep its most frequent letter and
// change the rest, at most k of them. When "C" comes in, one step from the left is not enough: dropping a "B" also
// lowers the largest count, so the window has to give up an "A" as well.
import { T, array, cell, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const S = 'ABABBCB';
export const K = 1;
const en = (c: string): string => `"${c}"`;
const ru = (c: string): string => `«${c}»`;
const showCount = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

// The letter the window keeps: the one with the largest count, the first in the alphabet on a tie.
const keeper = (count: Map<string, number>): string => {
  let best = '';
  for (const [k, v] of [...count].sort(([a], [b]) => a.localeCompare(b))) if (best === '' || v > (count.get(best) ?? 0)) best = k;
  return best;
};

type View = {
  states: CellState[];
  left: number | null;
  right: number | null;
  count: [string, number, CellState][];
  // length − largest count = letters to change, and whether that is at most k; null when nothing is measured.
  changes: { len: number; most: number; ok: boolean } | null;
};

const LETTERS = [...new Set(S)].sort();

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let count: Map<string, number> | null = null;
  let left: number | null = null;
  let right: number | null = null;
  let best: number | null = null;
  let bestAt = 0;
  const show = (v: number | null): string => (v === null ? '–' : String(v));
  const vars = (): [string, string][] => [
    ['count', showCount(count)],
    ['left', show(left)],
    ['right', show(right)],
    ['best', show(best)],
  ];
  // The window is left..hi; inc is the letter just counted, dec the one leaving; measure draws the letters to change.
  const view = (
    hi: number,
    { inc = -1, dec = -1, measure = false, changed = '', done = false }: { inc?: number; dec?: number; measure?: boolean; changed?: string; done?: boolean } = {},
  ): View => {
    const lo = left ?? 0;
    const c = count ?? new Map<string, number>();
    const keep = keeper(c);
    const len = hi - lo + 1;
    const most = c.get(keep) ?? 0;
    return {
      states: [...S].map((ch, j): CellState => {
        if (done) return j >= bestAt && j < bestAt + (best ?? 0) ? 'done' : 'new';
        if (j === dec) return 'alt';
        if (j === inc) return 'cur';
        if (j >= lo && j <= hi) return measure && ch !== keep ? 'alt' : 'fr';
        return j < lo ? 'out' : 'new';
      }),
      left: done ? null : left,
      right: done ? null : right,
      count: LETTERS.filter((k) => c.has(k)).map((k): [string, number, CellState] => [k, c.get(k) ?? 0, k === changed ? 'cur' : measure && k === keep ? 'done' : 'fr']),
      changes: measure && len > 0 ? { len, most, ok: len - most <= K } : null,
    };
  };
  const push = (line: number, v: View, capEn: string, capRu: string): void => {
    f.push({ line, vars: vars(), cap: T(capEn, capRu), view: v });
  };
  // The while check in words: length, the kept letter and how many letters would have to change.
  const measured = (r: number): [string, string, boolean] => {
    const c = count ?? new Map<string, number>();
    const keep = keeper(c);
    const lo = left ?? 0;
    const len = r - lo + 1;
    const most = c.get(keep) ?? 0;
    const need = len - most;
    const win = S.slice(lo, r + 1);
    const ok = need <= K;
    return [
      `${en(win)}: length ${len}, the largest count is ${most} (${en(keep)}), so ${len} - ${most} = ${need} ${need === 1 ? 'letter has' : 'letters have'} to change, ${ok ? `not more than k = ${K}` : `more than k = ${K}`}`,
      `${ru(win)}: длина ${len}, наибольший счётчик ${most} (${ru(keep)}), значит менять ${len} - ${most} = ${need}, ${ok ? `не больше k = ${K}` : `больше k = ${K}`}`,
      ok,
    ];
  };

  count = new Map();
  push(1, view(-1), 'Start with an empty map: every letter counts 0', 'Начинаем с пустого словаря: у каждой буквы счётчик 0');
  left = 0;
  push(2, view(-1), 'The window starts at index 0', 'Окно начинается с индекса 0');
  best = 0;
  push(3, view(-1), 'No window measured yet: best = 0', 'Ни одного окна ещё не измерили: best = 0');
  for (let r = 0; r < S.length; r++) {
    right = r;
    const c = S.charAt(r);
    push(4, view(r - 1, { inc: r }), `right = ${r}: ${en(c)} comes in`, `right = ${r}: входит ${ru(c)}`);
    count.set(c, (count.get(c) ?? 0) + 1);
    push(5, view(r, { inc: r, changed: c }), `count[${c}] = ${count.get(c)}`, `count[${c}] = ${count.get(c)}`);
    let shrunk = 0;
    for (;;) {
      const [capEn, capRu, ok] = measured(r);
      if (ok) {
        push(6, view(r, { measure: true }), shrunk ? `${capEn}: the window is good again` : capEn, shrunk ? `${capRu}: окно снова хорошее` : capRu);
        break;
      }
      push(
        6,
        view(r, { measure: true }),
        `${capEn}: shrink from the left`,
        `${capRu}: сужаем слева`,
      );
      const d = S.charAt(left);
      const keepBefore = keeper(count);
      const mostBefore = count.get(keepBefore) ?? 0;
      count.set(d, (count.get(d) ?? 0) - 1);
      const keepAfter = keeper(count);
      const mostAfter = count.get(keepAfter) ?? 0;
      push(
        7,
        view(r, { dec: left, changed: d }),
        mostAfter < mostBefore
          ? `Drop ${en(d)}: count[${d}] = ${count.get(d)}. The largest count falls too, from ${mostBefore} to ${mostAfter}`
          : `Drop ${en(d)}: count[${d}] = ${count.get(d)}`,
        mostAfter < mostBefore
          ? `Убираем ${ru(d)}: count[${d}] = ${count.get(d)}. Вместе с ним падает и наибольший счётчик, с ${mostBefore} до ${mostAfter}`
          : `Убираем ${ru(d)}: count[${d}] = ${count.get(d)}`,
      );
      left++;
      push(8, view(r), `The window now starts at ${left}`, `Теперь окно начинается с ${left}`);
      shrunk++;
    }
    const len = r - left + 1;
    const prev = best;
    best = Math.max(best, len);
    if (best > prev) bestAt = left;
    const win = S.slice(left, r + 1);
    push(
      9,
      view(r, { measure: true }),
      best > prev ? `${en(win)} is ${len} long and beats ${prev}: best = ${best}` : `${en(win)} is ${len} long, not more than ${prev}: best stays ${best}`,
      best > prev ? `Длина ${ru(win)} — ${len}, больше ${prev}: best = ${best}` : `Длина ${ru(win)} — ${len}, не больше ${prev}: best остаётся ${best}`,
    );
  }
  const top = S.slice(bestAt, bestAt + best);
  const keep = keeper(new Map([...top].map((ch) => [ch, [...top].filter((x) => x === ch).length])));
  const fixed = keep.repeat(top.length);
  f.push({
    line: 10,
    vars: vars(),
    cap: T(
      `return ${best}: change ${K} letter in ${en(top)} and it becomes ${en(fixed)}`,
      `возвращаем ${best}: поменяй ${K} букву в ${ru(top)}, и получится ${ru(fixed)}`,
    ),
    view: view(-1, { done: true }),
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'longest-repeating-character-replacement',
  pattern: 'sliding-window',
  titleRu: 'Самая длинная подстрока из одной буквы после замен',
  hook: T('A window may change all but its most frequent letter; shrink it while that is over k: O(26 · n).', 'Окно меняет все буквы, кроме самой частой; сжимаем его, пока замен больше k, — O(26 · n).'),
  retold: T(
    `You get a string of capital letters and a number k. You may change at most k letters to any other letters. Find the length of the longest piece of one repeated letter you can get. Our example: ${en(S)} and k = ${K} — the answer is 4: change the "A" in "BABB" and get "BBBB".`,
    `Дана строка из заглавных букв и число k. Можно заменить не больше k букв на любые другие. Найди длину самого длинного куска из одной повторяющейся буквы, который так можно получить. Наш пример: ${ru(S)} и k = ${K} — ответ 4: замени «A» в «BABB» и получишь «BBBB».`,
  ),
  example: T(
    `s = ${en(S)}, k = ${K}. In the window the letters to change are marked; under the string are the counts, the largest one marked as kept.`,
    `s = ${ru(S)}, k = ${K}. В окне отмечены буквы на замену; под строкой — счётчики, наибольший отмечен как оставленный.`,
  ),
  why: {
    en: [
      'In a window it is cheapest to keep its most frequent letter and change all the others: that takes the length minus the largest count changes. The window is good when this is at most k.',
      'A good window stays good when it loses a letter from the left, so for each right it is enough to shrink until the window is good again: what is left is the longest good window ending at right.',
      'Shrinking may take more than one step: dropping a letter can lower the largest count, and then the window needs as many changes as before.',
    ],
    ru: [
      'В окне выгоднее всего оставить самую частую букву и заменить остальные: замен нужно столько, сколько длина минус наибольший счётчик. Окно хорошее, если замен не больше k.',
      'Хорошее окно остаётся хорошим, если убрать букву слева, поэтому для каждого right достаточно сужать, пока окно снова не станет хорошим: что осталось — самое длинное хорошее окно, которое кончается на right.',
      'Сужение может занять не один шаг: убранная буква может уменьшить наибольший счётчик, и тогда замен нужно столько же, сколько было.',
    ],
  },
  complexity: T(
    'Time O(26 · n): each letter comes in and leaves once, and the largest count is found among at most 26 counts. Memory O(1): at most 26 counts.',
    'Время O(26 · n): каждая буква один раз входит и один раз выходит, а наибольший счётчик ищется среди не больше чем 26. Память O(1): не больше 26 счётчиков.',
  ),
  code: [
    'function characterReplacement(s, k):',
    '    count = empty map  // missing keys: 0',
    '    left = 0',
    '    best = 0',
    '    for right from 0 to len(s) - 1:',
    '        count[s[right]] = count[s[right]] + 1',
    '        while (right - left + 1) - largest(count) > k:',
    '            count[s[left]] = count[s[left]] - 1',
    '            left = left + 1',
    '        best = max(best, right - left + 1)',
    '    return best',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('window', 'окно')],
    ['cur', T('letter coming in', 'входящая буква')],
    ['alt', T('to change, or leaving', 'на замену или уходит')],
    ['out', T('left the window', 'вышло из окна')],
    ['done', T('the letter kept, best window', 'оставленная буква, лучшее окно')],
  ],
  frames,
  render(view) {
    const a = array({ values: [...S], states: view.states, ptrs: [[view.left, 'left'], [view.right, 'right']] });
    let s = a.svg;
    const Y = 132;
    const X0 = 104;
    s += text(8, Y + 16, 'count', 'th', 'start');
    if (!view.count.length) s += text(X0, Y + 16, '—', 'ts', 'start');
    view.count.forEach(([key, v, st], k) => (s += text(X0 + k * 36 + 15, Y - 10, key, 'ts') + cell(X0 + k * 36, Y, 30, 32, st, v)));
    if (view.changes) {
      const { len, most, ok } = view.changes;
      s += text(8, 190, `${len} - ${most} = ${len - most} ${ok ? '≤' : '>'} k`, 'th', 'start');
    }
    return svg(206, s, `s = "${S}", k = ${K}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    let want = 0;
    for (let i = 0; i < S.length; i++)
      for (let j = i; j < S.length; j++) {
        const w = [...S.slice(i, j + 1)];
        const most = Math.max(...w.map((ch) => w.filter((x) => x === ch).length));
        if (w.length - most <= K) want = Math.max(want, w.length);
      }
    const got = last.line === 10 ? Number(last.vars.find(([k]) => k === 'best')?.[1]) : null;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
