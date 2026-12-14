// 3. Longest Substring Without Repeating Characters, on our own example: a map from letter to the last index it was
// seen at lets left jump past a repeat in one step. A letter seen before left is not a repeat: it is outside the window.
import { T, array, row, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const S = 'abcbdae';
const en = (c: string): string => `"${c}"`;
const ru = (c: string): string => `«${c}»`;
const showMap = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

type View = {
  states: CellState[];
  left: number | null;
  right: number | null;
  entries: [string, CellState][];
  // The letter being looked up was seen, but before left: outside the window.
  stale: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let last: Map<string, number> | null = null;
  let left: number | null = null;
  let right: number | null = null;
  let c: string | null = null;
  let best: number | null = null;
  let bestAt = 0;
  // The map entry being looked at and how it is drawn.
  let focus: { key: string; state: CellState } | null = null;
  let stale = false;
  const show = (v: number | null): string => (v === null ? '–' : String(v));
  const vars = (): [string, string][] => [
    ['last', showMap(last)],
    ['left', show(left)],
    ['right', show(right)],
    ['c', c ?? '–'],
    ['best', show(best)],
  ];
  // The window is left..hi; the letter at right is drawn as current until it is stored.
  const view = (hi: number, { cur = -1, repeat = -1, done = false }: { cur?: number; repeat?: number; done?: boolean } = {}): View => ({
    states: [...S].map((_, j): CellState => {
      if (done) return j >= bestAt && j < bestAt + (best ?? 0) ? 'done' : 'new';
      if (j === cur) return 'cur';
      if (j === repeat) return 'alt';
      const lo = left ?? 0;
      return j >= lo && j <= hi ? 'fr' : j < lo ? 'out' : 'new';
    }),
    left: done ? null : left,
    right: done ? null : right,
    entries: [...(last ?? [])].map(([k, v]): [string, CellState] => [
      `${k}: ${v}`,
      focus?.key === k ? focus.state : done ? 'fr' : v < (left ?? 0) ? 'out' : 'fr',
    ]),
    stale,
  });
  const push = (line: number, v: View, capEn: string, capRu: string): void => {
    f.push({ line, vars: vars(), cap: T(capEn, capRu), view: v });
  };

  last = new Map();
  push(1, view(-1), 'Start with an empty map: letter → the last index it was seen at', 'Начинаем с пустого словаря: буква → последний индекс, где она была');
  left = 0;
  push(2, view(-1), 'The window starts at index 0', 'Окно начинается с индекса 0');
  best = 0;
  push(3, view(-1), 'No window measured yet: best = 0', 'Ни одного окна ещё не измерили: best = 0');
  for (let r = 0; r < S.length; r++) {
    right = r;
    focus = null;
    stale = false;
    push(4, view(r - 1, { cur: r }), `right = ${r}`, `right = ${r}`);
    c = S.charAt(r);
    push(5, view(r - 1, { cur: r }), `c = s[${r}] = ${en(c)}`, `c = s[${r}] = ${ru(c)}`);
    const j = last.get(c);
    if (j === undefined) {
      push(6, view(r - 1, { cur: r }), `${en(c)} is not in the map: seen for the first time`, `${ru(c)} в словаре нет: встретилась впервые`);
    } else if (j < left) {
      focus = { key: c, state: 'out' };
      stale = true;
      push(
        6,
        view(r - 1, { cur: r }),
        `${en(c)} was at index ${j}, but ${j} < left = ${left}: that ${en(c)} has already left the window. No repeat, left stays`,
        `${ru(c)} была на индексе ${j}, но ${j} < left = ${left}: та ${ru(c)} уже вышла из окна. Это не повтор, left не двигаем`,
      );
      stale = false;
    } else {
      focus = { key: c, state: 'alt' };
      push(
        6,
        view(r - 1, { cur: r, repeat: j }),
        `${en(c)} was at index ${j}, inside the window (${j} ≥ left = ${left}): a repeat`,
        `${ru(c)} была на индексе ${j}, внутри окна (${j} ≥ left = ${left}): повтор`,
      );
      const from = left;
      left = j + 1;
      const passed = S.slice(from, left);
      push(
        7,
        view(r - 1, { cur: r }),
        passed.length > 1
          ? `left jumps to ${j} + 1 = ${left}, just past the old ${en(c)}: ${[...passed].map(en).join(' and ')} leave the window in one step`
          : `left moves to ${j} + 1 = ${left}: the old ${en(c)} leaves`,
        passed.length > 1
          ? `left прыгает на ${j} + 1 = ${left}, сразу за старую ${ru(c)}: ${[...passed].map(ru).join(' и ')} уходят из окна за один шаг`
          : `left сдвигается на ${j} + 1 = ${left}: старая ${ru(c)} уходит`,
      );
    }
    last.set(c, r);
    focus = { key: c, state: 'cur' };
    push(8, view(r), `Remember that ${en(c)} is now at index ${r}`, `Запоминаем, что ${ru(c)} теперь на индексе ${r}`);
    focus = null;
    const len = r - left + 1;
    const prev = best;
    best = Math.max(best, len);
    if (best > prev) bestAt = left;
    const win = S.slice(left, r + 1);
    push(
      9,
      view(r),
      best > prev ? `${en(win)} is ${len} long and beats ${prev}: best = ${best}` : `${en(win)} is ${len} long, not more than ${prev}`,
      best > prev ? `Длина ${ru(win)} — ${len}, больше ${prev}: best = ${best}` : `Длина ${ru(win)} — ${len}, не больше ${prev}`,
    );
  }
  const top = S.slice(bestAt, bestAt + best);
  f.push({
    line: 10,
    vars: vars(),
    cap: T(`return ${best}: the longest piece without repeats is ${en(top)}`, `возвращаем ${best}: самый длинный кусок без повторов — ${ru(top)}`),
    view: view(-1, { done: true }),
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'longest-substring-without-repeating-characters',
  pattern: 'sliding-window',
  titleRu: 'Самая длинная подстрока без повторов',
  hook: T('A map of the last index of each letter lets left jump past a repeat at once: O(n).', 'Карта последних индексов букв позволяет left сразу перепрыгнуть повтор — O(n).'),
  retold: T(
    `You get a string. Find the length of its longest piece of letters in a row where no letter repeats. Our example: ${en(S)} — the answer is 5, the piece "cbdae".`,
    `Дана строка. Найди длину самого длинного куска подряд идущих букв, в котором ни одна буква не повторяется. Наш пример: ${ru(S)} — ответ 5, кусок «cbdae».`,
  ),
  example: T(
    `s = ${en(S)}. Under the string is the map: letter and the last index it was seen at; faded entries point before left.`,
    `s = ${ru(S)}. Под строкой — словарь: буква и последний индекс, где она была; бледные записи указывают левее left.`,
  ),
  why: {
    en: [
      'Any piece without repeats that ends at right can start no earlier than one past the last copy of s[right]. So left jumps straight there instead of stepping one letter at a time.',
      'The map is never cleaned, so it may hold a letter that has already left the window. The check last[c] ≥ left tells the two apart: a copy before left is no repeat, and left never moves back.',
      'The window has no repeats after every step, and each right is measured once, so the longest such piece is the best of these lengths.',
    ],
    ru: [
      'Любой кусок без повторов, который кончается на right, может начаться не раньше, чем сразу после прошлой копии s[right]. Поэтому left прыгает прямо туда, а не идёт по одной букве.',
      'Словарь не чистится, в нём может остаться буква, которая уже вышла из окна. Проверка last[c] ≥ left их различает: копия левее left — не повтор, и left никогда не едет назад.',
      'После каждого шага в окне нет повторов, и каждый right измеряется один раз, поэтому самый длинный такой кусок — лучшая из этих длин.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, map lookups are O(1), and left only jumps forward. Memory O(k), where k is the number of different letters.',
    'Время O(n): один проход, поиск в словаре O(1), а left только прыгает вперёд. Память O(k), где k — число разных букв.',
  ),
  code: [
    'function lengthOfLongestSubstring(s):',
    '    last = empty map',
    '    left = 0',
    '    best = 0',
    '    for right from 0 to len(s) - 1:',
    '        c = s[right]',
    '        if c in last and last[c] >= left:',
    '            left = last[c] + 1',
    '        last[c] = right',
    '        best = max(best, right - left + 1)',
    '    return best',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('window', 'окно')],
    ['cur', T('current letter', 'текущая буква')],
    ['alt', T('the repeat', 'повтор')],
    ['out', T('left the window', 'вышло из окна')],
    ['done', T('longest piece', 'самый длинный кусок')],
  ],
  frames,
  render(view) {
    const a = array({ values: [...S], states: view.states, ptrs: [[view.left, 'left'], [view.right, 'right']] });
    const s = a.svg + row('last', view.entries, 126, { sub: 'c: i', w: 44 });
    return svg(164, s, `s = "${S}"`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    let want = 0;
    for (let i = 0; i < S.length; i++) for (let j = i; j < S.length; j++) if (new Set(S.slice(i, j + 1)).size === j - i + 1) want = Math.max(want, j - i + 1);
    const got = last.line === 10 ? Number(last.vars.find(([k]) => k === 'best')?.[1]) : null;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
