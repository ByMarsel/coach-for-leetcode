// 76. Minimum Window Substring, on our own example: need counts what the window still lacks, missing counts the
// letters of t not yet covered. The window grows until missing is 0, then shrinks while it stays 0. The key step:
// dropping the first "a" keeps missing at 0, because a spare "a" is still inside.
import { T, array, cell, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const S = 'baxcab';
export const TT = 'abc';
const en = (s: string): string => `"${s}"`;
const ru = (s: string): string => `«${s}»`;
const showNeed = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

type View = {
  states: CellState[];
  left: number | null;
  right: number | null;
  need: [string, number, CellState][];
  missing: string;
  best: string;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let need: Map<string, number> | null = null;
  let missing: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  let best: string | null = null;
  let bestAt = -1;
  const show = (v: number | null): string => (v === null ? '–' : String(v));
  const vars = (): [string, string][] => [
    ['need', showNeed(need)],
    ['missing', show(missing)],
    ['left', show(left)],
    ['right', show(right)],
    ['best', best === null ? '–' : `"${best}"`],
  ];
  // The window is left..hi; inc is the letter just taken in, dec the one leaving; covered marks a window with missing = 0.
  const view = (
    hi: number,
    { inc = -1, dec = -1, changed = '', covered = false, done = false }: { inc?: number; dec?: number; changed?: string; covered?: boolean; done?: boolean } = {},
  ): View => {
    const lo = left ?? 0;
    return {
      states: [...S].map((_, j): CellState => {
        if (done) return bestAt >= 0 && j >= bestAt && j < bestAt + (best ?? '').length ? 'done' : 'new';
        if (j === dec) return 'alt';
        if (j === inc) return 'cur';
        if (j >= lo && j <= hi) return covered ? 'done' : 'fr';
        return j < lo ? 'out' : 'new';
      }),
      left: done ? null : left,
      right: done ? null : right,
      need: [...(need ?? [])].map(([k, v]): [string, number, CellState] => [k, v, k === changed ? 'cur' : v < 0 ? 'alt' : v === 0 ? 'out' : 'new']),
      missing: show(missing),
      best: best === null ? '–' : `"${best}"`,
    };
  };
  const push = (line: number, v: View, capEn: string, capRu: string): void => {
    f.push({ line, vars: vars(), cap: T(capEn, capRu), view: v });
  };

  need = new Map();
  for (const c of TT) need.set(c, (need.get(c) ?? 0) + 1);
  push(1, view(-1), `Count the letters of t: the window has to collect ${showNeed(need)}`, `Считаем буквы t: окно должно собрать ${showNeed(need)}`);
  missing = TT.length;
  push(2, view(-1), `missing = ${missing}: none of the ${TT.length} letters of t is in the window yet`, `missing = ${missing}: ни одной из ${TT.length} букв t в окне пока нет`);
  left = 0;
  push(3, view(-1), 'The window starts at index 0', 'Окно начинается с индекса 0');
  best = '';
  push(4, view(-1), 'No window found yet: best is empty', 'Окна ещё не нашли: best пустая');
  for (let r = 0; r < S.length; r++) {
    right = r;
    const c = S.charAt(r);
    push(5, view(r - 1, { inc: r }), `right = ${r}: ${en(c)} comes in`, `right = ${r}: входит ${ru(c)}`);
    const had = need.get(c) ?? 0;
    if (had > 0) {
      push(6, view(r - 1, { inc: r }), `need[${c}] = ${had} > 0: the window lacks ${en(c)}, and here it is`, `need[${c}] = ${had} > 0: окну не хватает ${ru(c)}, и вот она`);
      missing--;
      push(7, view(r - 1, { inc: r }), `One letter of t fewer to find: missing = ${missing}`, `Найти осталось на одну букву t меньше: missing = ${missing}`);
    } else {
      push(
        6,
        view(r - 1, { inc: r }),
        TT.includes(c)
          ? `need[${c}] = ${had}: the window already has enough ${en(c)}, this one is a spare`
          : `need[${c}] = ${had}: ${en(c)} is not in t at all`,
        TT.includes(c)
          ? `need[${c}] = ${had}: ${ru(c)} в окне уже хватает, эта — запасная`
          : `need[${c}] = ${had}: ${ru(c)} в t вообще нет`,
      );
    }
    need.set(c, had - 1);
    push(
      8,
      view(r, { changed: c }),
      `need[${c}] = ${had - 1}${had - 1 < 0 ? `: below 0, one ${en(c)} more than t needs` : ''}`,
      `need[${c}] = ${had - 1}${had - 1 < 0 ? `: меньше 0, ${ru(c)} больше, чем нужно t` : ''}`,
    );
    for (;;) {
      const win = S.slice(left, r + 1);
      if (missing !== 0) {
        push(9, view(r), `missing = ${missing}: ${en(win)} does not cover t yet`, `missing = ${missing}: ${ru(win)} ещё не покрывает t`);
        break;
      }
      push(9, view(r, { covered: true }), `missing = 0: ${en(win)} has every letter of t`, `missing = 0: в ${ru(win)} есть все буквы t`);
      const len = r - left + 1;
      if (best === '' || len < best.length) {
        push(
          10,
          view(r, { covered: true }),
          best === '' ? `best is empty: this is the first window that covers t` : `Length ${len} < ${best.length}: shorter than ${en(best)}`,
          best === '' ? `best пустая: это первое окно, которое покрывает t` : `Длина ${len} < ${best.length}: короче, чем ${ru(best)}`,
        );
        best = win;
        bestAt = left;
        push(11, view(r, { covered: true }), `best = ${en(best)}`, `best = ${ru(best)}`);
      } else {
        push(
          10,
          view(r, { covered: true }),
          `Length ${len} is not less than ${best.length}: ${en(best)} stays`,
          `Длина ${len} не меньше ${best.length}: остаётся ${ru(best)}`,
        );
      }
      const d = S.charAt(left);
      need.set(d, (need.get(d) ?? 0) + 1);
      const now = need.get(d) ?? 0;
      push(
        12,
        view(r, { dec: left, changed: d }),
        `Drop ${en(d)} from the left: need[${d}] = ${now}`,
        `Убираем слева ${ru(d)}: need[${d}] = ${now}`,
      );
      if (now > 0) {
        push(13, view(r, { dec: left }), `need[${d}] = ${now} > 0: the window now lacks ${en(d)}`, `need[${d}] = ${now} > 0: теперь окну не хватает ${ru(d)}`);
        missing++;
        push(14, view(r, { dec: left }), `missing = ${missing}: the window no longer covers t`, `missing = ${missing}: окно больше не покрывает t`);
      } else {
        push(
          13,
          view(r, { dec: left }),
          TT.includes(d)
            ? `need[${d}] = ${now}, not above 0: another ${en(d)} is still inside, missing stays 0`
            : `need[${d}] = ${now}, not above 0: t has no ${en(d)}, nothing is lost`,
          TT.includes(d)
            ? `need[${d}] = ${now}, не больше 0: в окне осталась ещё одна ${ru(d)}, missing остаётся 0`
            : `need[${d}] = ${now}, не больше 0: в t нет ${ru(d)}, ничего не потеряли`,
        );
      }
      left++;
      push(15, view(r), `The window now starts at ${left}`, `Теперь окно начинается с ${left}`);
    }
  }
  right = null;
  f.push({
    line: 16,
    vars: vars(),
    cap: T(`return ${en(best)}: the shortest piece of s with every letter of t`, `возвращаем ${ru(best)}: самый короткий кусок s со всеми буквами t`),
    view: view(-1, { done: true }),
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'minimum-window-substring',
  pattern: 'sliding-window',
  titleRu: 'Минимальное окно подстроки',
  hook: T('Slide a window, count the letters of t it still lacks, and shrink while none are missing: O(n + m).', 'Скользящее окно считает недостающие буквы t; пока их нет, сжимаем его слева — O(n + m).'),
  retold: T(
    `You get two strings, s and t. Find the shortest piece of s, letters in a row, that contains every letter of t, as many times as t has it. If there is none, the answer is an empty string. Our example: s = ${en(S)}, t = ${en(TT)} — the answer is "cab".`,
    `Даны две строки, s и t. Найди самый короткий кусок s из подряд идущих букв, в котором есть все буквы t, причём столько раз, сколько их в t. Если такого нет, ответ — пустая строка. Наш пример: s = ${ru(S)}, t = ${ru(TT)} — ответ «cab».`,
  ),
  example: T(
    `s = ${en(S)}, t = ${en(TT)}. Under s is need: how many of each letter the window still lacks. 0 is faded, below 0 means a spare.`,
    `s = ${ru(S)}, t = ${ru(TT)}. Под s — need: сколько каких букв окну ещё не хватает. 0 — бледный, меньше 0 — запасная буква.`,
  ),
  why: {
    en: [
      'missing is the number of letters of t the window still lacks. It changes only when a count crosses 0, so "does the window cover t?" is answered in O(1) instead of comparing counts.',
      'A letter whose count is below 0 is a spare: dropping it keeps missing at 0. So the window shrinks past spares and letters t does not need, and stops only when it loses a letter it has to have.',
      'For every right the window is shrunk as far as it still covers t, so the shortest covering window ending at right is measured, and best keeps the shortest of them.',
    ],
    ru: [
      'missing — сколько букв t окну ещё не хватает. Оно меняется, только когда счётчик переходит через 0, поэтому вопрос «покрывает ли окно t?» решается за O(1), без сравнения счётчиков.',
      'Буква со счётчиком меньше 0 — запасная: если её убрать, missing останется 0. Поэтому окно сужается мимо запасных и ненужных t букв и останавливается, только когда теряет обязательную.',
      'Для каждого right окно сужается, пока оно ещё покрывает t, поэтому измеряется самое короткое покрывающее окно, которое кончается на right, а best хранит самое короткое из них.',
    ],
  },
  complexity: T(
    'Time O(n + m), where n and m are the lengths of s and t: t is counted once, and each letter of s comes into the window once and leaves at most once. Memory O(k) for the counts of k different letters.',
    'Время O(n + m), где n и m — длины s и t: t считается один раз, а каждая буква s один раз входит в окно и не больше одного раза выходит. Память O(k) на счётчики k разных букв.',
  ),
  code: [
    'function minWindow(s, t):',
    '    need = count of each letter in t  // missing keys: 0',
    '    missing = len(t)',
    '    left = 0',
    '    best = ""',
    '    for right from 0 to len(s) - 1:',
    '        if need[s[right]] > 0:',
    '            missing = missing - 1',
    '        need[s[right]] = need[s[right]] - 1',
    '        while missing == 0:',
    '            if best == "" or right - left + 1 < len(best):',
    '                best = s[left .. right]',
    '            need[s[left]] = need[s[left]] + 1',
    '            if need[s[left]] > 0:',
    '                missing = missing + 1',
    '            left = left + 1',
    '    return best',
  ],
  legend: [
    ['new', T('not reached yet, still lacking', 'ещё не дошли, не хватает')],
    ['fr', T('window', 'окно')],
    ['cur', T('letter coming in', 'входящая буква')],
    ['alt', T('letter going out, a spare', 'уходящая буква, запасная')],
    ['out', T('left the window, count 0', 'вышло из окна, счётчик 0')],
    ['done', T('covers t', 'покрывает t')],
  ],
  frames,
  render(view) {
    const a = array({ values: [...S], states: view.states, ptrs: [[view.left, 'left'], [view.right, 'right']] });
    let s = a.svg;
    const Y = 132;
    const X0 = 104;
    s += text(8, Y + 16, 'need', 'th', 'start');
    if (!view.need.length) s += text(X0, Y + 16, '—', 'ts', 'start');
    view.need.forEach(([key, v, st], k) => (s += text(X0 + k * 36 + 15, Y - 10, key, 'ts') + cell(X0 + k * 36, Y, 30, 32, st, v)));
    s += text(8, 192, 'missing', 'th', 'start') + text(84, 192, view.missing, 't', 'start');
    s += text(160, 192, 'best', 'th', 'start') + text(204, 192, view.best, 't', 'start');
    return svg(208, s, `s = "${S}", t = "${TT}"`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    let want = '';
    const covers = (w: string): boolean => [...new Set(TT)].every((c) => [...w].filter((x) => x === c).length >= [...TT].filter((x) => x === c).length);
    for (let i = 0; i < S.length; i++)
      for (let j = i; j < S.length; j++) {
        const w = S.slice(i, j + 1);
        if (covers(w) && (want === '' || w.length < want.length)) want = w;
      }
    const got = last.line === 16 ? (last.vars.find(([k]) => k === 'best')?.[1] ?? '').replace(/^"|"$/g, '') : null;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
