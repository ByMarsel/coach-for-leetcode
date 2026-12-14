// 30. Substring with Concatenation of All Words, on our own example: the window holds n words and moves a whole word
// at a time, so one pass only sees words that start at offset, offset + L, … The pass from 0 finds the answer at 6,
// and only the pass from 1 finds the one at 1.
import { T, array, edge, pointer, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const S = 'stobeabeto';
export const WORDS = ['to', 'be'];
const L = WORDS[0]?.length ?? 1;
const N = WORDS.length;
const en = (s: string): string => `"${s}"`;
const ru = (s: string): string => `«${s}»`;
const showMap = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

type View = {
  states: CellState[];
  right: number | null;
  // Where this pass's words start; each one is underlined.
  offset: number | null;
  need: [string, CellState][];
  seen: [string, CellState][];
  found: number[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let len: number | null = null;
  let n: number | null = null;
  let need: Map<string, number> | null = null;
  let found: number[] | null = null;
  let offset: number | null = null;
  let seen: Map<string, number> | null = null;
  let right: number | null = null;
  let word: string | null = null;
  let start: number | null = null;
  let old: string | null = null;
  const show = (v: number | null): string => (v === null ? '–' : String(v));
  const vars = (): [string, string][] => [
    ['L', show(len)],
    ['n', show(n)],
    ['need', showMap(need)],
    ['found', found === null ? '–' : `[${found.join(', ')}]`],
    ['offset', show(offset)],
    ['seen', showMap(seen)],
    ['right', show(right)],
    ['word', word === null ? '–' : `"${word}"`],
    ['start', show(start)],
    ['old', old === null ? '–' : `"${old}"`],
  ];
  // lo..hi (letters) is the window; inc and dec are the first letters of the word coming in and going out.
  const view = (
    lo: number,
    hi: number,
    { inc = -1, dec = -1, changed = '', match = false }: { inc?: number; dec?: number; changed?: string; match?: boolean } = {},
  ): View => ({
    states: [...S].map((_, j): CellState => {
      if (inc >= 0 && j >= inc && j < inc + L) return 'cur';
      if (dec >= 0 && j >= dec && j < dec + L) return 'alt';
      if (j >= lo && j <= hi) return match ? 'done' : 'fr';
      return j < lo && offset !== null && j >= offset ? 'out' : 'new';
    }),
    right,
    offset,
    need: [...(need ?? [])].map(([k, v]): [string, CellState] => [`${k}: ${v}`, match ? 'done' : 'fr']),
    seen: [...(seen ?? [])].map(([k, v]): [string, CellState] => [
      `${k}: ${v}`,
      k === changed ? 'cur' : match && need?.has(k) ? 'done' : v === 0 ? 'out' : need?.has(k) && v <= (need.get(k) ?? 0) ? 'fr' : 'alt',
    ]),
    found: [...(found ?? [])],
  });
  const push = (line: number, v: View, capEn: string, capRu: string): void => {
    f.push({ line, vars: vars(), cap: T(capEn, capRu), view: v });
  };

  len = L;
  push(1, view(0, -1), `Every word has ${L} letters: L = ${L}`, `В каждом слове ${L} буквы: L = ${L}`);
  n = N;
  push(2, view(0, -1), `n = ${N} words: the window is ${N} words, ${N * L} letters long`, `n = ${N} слова: окно длиной ${N} слова, ${N * L} буквы`);
  need = new Map();
  for (const w of WORDS) need.set(w, (need.get(w) ?? 0) + 1);
  push(3, view(0, -1), `Count the words: the window has to hold ${showMap(need)}`, `Считаем слова: в окне должно быть ${showMap(need)}`);
  found = [];
  push(4, view(0, -1), 'Nothing found yet: found is empty', 'Пока ничего не нашли: found пустой');
  for (let o = 0; o < L; o++) {
    offset = o;
    const starts = Array.from({ length: Math.floor((S.length - o) / L) }, (_, k) => o + k * L);
    push(
      5,
      view(0, -1),
      o === 0
        ? `offset = 0: cut s into words from index 0: ${starts.map((k) => en(S.slice(k, k + L))).join(', ')}`
        : `offset = ${o}: the pass from 0 never looks at words that start at an odd index. Cut again from ${o}: ${starts.map((k) => en(S.slice(k, k + L))).join(', ')}`,
      o === 0
        ? `offset = 0: режем s на слова с индекса 0: ${starts.map((k) => ru(S.slice(k, k + L))).join(', ')}`
        : `offset = ${o}: проход от 0 не видит слов, которые начинаются с нечётного индекса. Режем заново с ${o}: ${starts.map((k) => ru(S.slice(k, k + L))).join(', ')}`,
    );
    seen = new Map();
    push(6, view(0, -1), 'A new pass, a new empty window: seen = {}', 'Новый проход — новое пустое окно: seen = {}');
    for (let r = o; r <= S.length - L; r += L) {
      right = r;
      const lo = Math.max(o, r - N * L);
      push(7, view(lo, r - 1, { inc: r }), `right = ${r}`, `right = ${r}`);
      word = S.slice(r, r + L);
      push(8, view(lo, r - 1, { inc: r }), `word = s[${r} .. ${r + L - 1}] = ${en(word)}`, `word = s[${r} .. ${r + L - 1}] = ${ru(word)}`);
      seen.set(word, (seen.get(word) ?? 0) + 1);
      push(
        9,
        view(lo, r - 1, { inc: r, changed: word }),
        need.has(word) ? `seen[${word}] = ${seen.get(word)}` : `seen[${word}] = ${seen.get(word)}: ${en(word)} is not one of the words`,
        need.has(word) ? `seen[${word}] = ${seen.get(word)}` : `seen[${word}] = ${seen.get(word)}: ${ru(word)} — не из наших слов`,
      );
      const st = r - (N - 1) * L;
      const from = Math.max(o, st);
      const full = st >= o;
      start = st;
      push(
        10,
        view(lo, r - 1, { inc: r }),
        full
          ? `start = ${r} - (${N} - 1) · ${L} = ${st}: the window of ${N} words starts here`
          : `start = ${r} - (${N} - 1) · ${L} = ${st}, before offset: the window does not have ${N} words yet`,
        full
          ? `start = ${r} - (${N} - 1) · ${L} = ${st}: отсюда начинается окно из ${N} слов`
          : `start = ${r} - (${N} - 1) · ${L} = ${st}, левее offset: в окне ещё нет ${N} слов`,
      );
      const out = st - L;
      if (out >= o) {
        push(
          11,
          view(lo, r - 1, { inc: r }),
          `${st} - ${L} = ${out} ≥ offset: the word at ${out}, just before the window, has to leave`,
          `${st} - ${L} = ${out} ≥ offset: слово с индекса ${out}, сразу перед окном, должно уйти`,
        );
        old = S.slice(out, out + L);
        push(12, view(from, r - 1, { inc: r, dec: out }), `old = s[${out} .. ${st - 1}] = ${en(old)}`, `old = s[${out} .. ${st - 1}] = ${ru(old)}`);
        seen.set(old, (seen.get(old) ?? 0) - 1);
        push(
          13,
          view(from, r - 1, { inc: r, dec: out, changed: old }),
          `seen[${old}] = ${seen.get(old)}. The window is ${en(S.slice(from, r + L))}`,
          `seen[${old}] = ${seen.get(old)}. Окно — ${ru(S.slice(from, r + L))}`,
        );
      } else {
        push(
          11,
          view(lo, r + L - 1),
          `${st} - ${L} = ${out} < offset: nothing leaves yet`,
          `${st} - ${L} = ${out} < offset: пока ничего не уходит`,
        );
      }
      const win = S.slice(from, r + L);
      const ok = [...need].every(([w, c]) => (seen?.get(w) ?? 0) === c);
      if (!ok) {
        const short = [...need].filter(([w, c]) => (seen?.get(w) ?? 0) < c).map(([w]) => w);
        push(
          14,
          view(from, r + L - 1),
          full
            ? `${en(win)} is not ${WORDS.map(en).join(' and ')} in some order: ${short.map(en).join(', ')} missing`
            : `Only one word in the window: ${short.map(en).join(', ')} missing`,
          full
            ? `${ru(win)} — не ${WORDS.map(ru).join(' и ')} в каком-то порядке: нет ${short.map(ru).join(', ')}`
            : `В окне пока одно слово: нет ${short.map(ru).join(', ')}`,
        );
        continue;
      }
      push(
        14,
        view(from, r + L - 1, { match: true }),
        `seen has every word as many times as need: ${en(win)} is made of the words`,
        `В seen каждое слово столько раз, сколько в need: ${ru(win)} собрано из слов`,
      );
      found.push(st);
      push(15, view(from, r + L - 1, { match: true }), `The window starts at ${st}: found = [${found.join(', ')}]`, `Окно начинается с ${st}: found = [${found.join(', ')}]`);
    }
  }
  offset = null;
  seen = null;
  right = null;
  word = null;
  start = null;
  old = null;
  f.push({
    line: 16,
    vars: vars(),
    cap: T(
      `return [${found.join(', ')}]: in the order the passes found them; any order is a correct answer`,
      `возвращаем [${found.join(', ')}]: в том порядке, в каком их нашли проходы; подходит любой порядок`,
    ),
    view: {
      states: [...S].map((_, j): CellState => (found?.some((k) => j >= k && j < k + N * L) ? 'done' : 'new')),
      right: null,
      offset: null,
      need: [...need].map(([k, v]): [string, CellState] => [`${k}: ${v}`, 'fr']),
      seen: [],
      found: [...found],
    },
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'substring-with-concatenation-of-all-words',
  pattern: 'sliding-window',
  titleRu: 'Подстрока из конкатенации всех слов',
  hook: T('Slide a window of n words a word at a time, once per offset below L, comparing counts: O(|s| · (L + n)).', 'Окно из n слов сдвигаем по слову, отдельно для каждого сдвига до L, и сверяем счётчики — O(|s| · (L + n)).'),
  retold: T(
    `You get a string s and a list of words, all of the same length. Find every index in s where all the words stand one after another, each used once, in any order. Our example: s = ${en(S)}, words = [${WORDS.map(en).join(', ')}] — the answer is [6, 1]: "beto" at 6 and "tobe" at 1.`,
    `Дана строка s и список слов одинаковой длины. Найди все индексы в s, с которых подряд стоят все слова, каждое по одному разу, в любом порядке. Наш пример: s = ${ru(S)}, words = [${WORDS.map(ru).join(', ')}] — ответ [6, 1]: «beto» с индекса 6 и «tobe» с индекса 1.`,
  ),
  example: T(
    `s = ${en(S)}, words = [${WORDS.map(en).join(', ')}]. The words of the current pass are underlined; under s are need, seen and found.`,
    `s = ${ru(S)}, words = [${WORDS.map(ru).join(', ')}]. Слова текущего прохода подчёркнуты; под s — need, seen и found.`,
  ),
  why: {
    en: [
      'An answer is n words in a row, so the window is a fixed n · L letters and moves a whole word at a time: one word comes in, one leaves, and seen is updated in O(1).',
      'Moving by a word only visits starts offset, offset + L, …, so the passes from 0 to L - 1 together try every start. Here "tobe" at 1 is seen only by the pass from 1.',
      'The window holds exactly n words, so if every word has its count from need, nothing else fits in: the window is the words in some order.',
    ],
    ru: [
      'Ответ — это n слов подряд, поэтому окно фиксированное, n · L букв, и сдвигается на целое слово: одно слово входит, одно уходит, seen обновляется за O(1).',
      'Сдвиг на слово проходит только начала offset, offset + L, …, поэтому проходы от 0 до L - 1 вместе пробуют каждое начало. Здесь «tobe» с индекса 1 видит только проход от 1.',
      'В окне ровно n слов, поэтому если у каждого слова счётчик как в need, места для чужих не остаётся: окно — это наши слова в каком-то порядке.',
    ],
  },
  complexity: T(
    'Time O(|s| · (L + n)): the L passes together take about |s| steps, and each step cuts a word of L letters and checks need, which holds at most n words. Memory O(n · L + |s|): need holds the words, and seen keeps every word met in a pass, at 0 once it has left.',
    'Время O(|s| · (L + n)): L проходов вместе дают около |s| шагов, и на каждом шаге вырезается слово из L букв и проверяется need, где не больше n слов. Память O(n · L + |s|): need хранит слова, а seen — каждое слово, встреченное за проход, даже ушедшее, со счётчиком 0.',
  ),
  code: [
    'function findSubstring(s, words):',
    '    L = len(words[0])',
    '    n = len(words)',
    '    need = count of each word in words',
    '    found = empty list',
    '    for offset from 0 to L - 1:',
    '        seen = empty map  // missing keys: 0',
    '        for right from offset to len(s) - L, step L:',
    '            word = s[right .. right + L - 1]',
    '            seen[word] = seen[word] + 1',
    '            start = right - (n - 1) * L',
    '            if start - L >= offset:',
    '                old = s[start - L .. start - 1]',
    '                seen[old] = seen[old] - 1',
    '            if every w in need has seen[w] == need[w]:',
    '                add start to found',
    '    return found',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('window', 'окно')],
    ['cur', T('word coming in', 'входящее слово')],
    ['alt', T('word going out, not needed', 'уходящее слово, лишнее')],
    ['out', T('left the window', 'вышло из окна')],
    ['done', T('made of the words', 'собрано из слов')],
  ],
  frames,
  render(view) {
    const Y = 28;
    const H = 36;
    const a = array({ values: [...S], states: view.states, y: Y, h: H });
    let s = a.svg;
    // This pass's words, each underlined under its two letters.
    if (view.offset !== null)
      for (let k = view.offset; k + L <= S.length; k += L) s += edge(a.X(k) + 2, Y + H + 5, a.X(k + L - 1) + a.w - 2, Y + H + 5, 'tree');
    if (view.right !== null) s += pointer(a.X(view.right) + a.w / 2, Y + H + 10, 'right');
    // Two-letter words make wide entries: the rows start further left so five of them fit.
    s += row('need', view.need, 116, { x0: 64, w: 52, gap: 4 });
    s += row('seen', view.seen, 154, { x0: 64, w: 52, gap: 4 });
    s += row('found', view.found.map((k): [number, CellState] => [k, 'done']), 192, { x0: 64 });
    return svg(230, s, `s = "${S}", words = ${WORDS.join(', ')}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const key = (a: string[]): string => [...a].sort().join();
    const want: number[] = [];
    for (let i = 0; i + N * L <= S.length; i++) {
      const parts = Array.from({ length: N }, (_, j) => S.slice(i + j * L, i + j * L + L));
      if (key(parts) === key(WORDS)) want.push(i);
    }
    const got = last.line === 16 ? [...last.view.found].sort((p, q) => p - q) : null;
    return JSON.stringify(got) === JSON.stringify(want) ? { ok: true } : { ok: false, msg: `returned ${JSON.stringify(got)}, brute force ${JSON.stringify(want)}` };
  },
};

export default walkthrough;
