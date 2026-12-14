// 139. Word Break, on our own string seashell and the words sea, seas and hell. ok[i] says whether the first i letters
// split into words; from every true cell each word that fits is laid down and marks the cell where it ends. The run
// shows the dead end after sea (no word starts at shell) and the way through seas, so ok[8] is reached only from ok[4].
import { T, array, cell, edge, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const S = 'seashell';
const WORDS = ['sea', 'seas', 'hell'] as const;
const L = S.length;
const q = (w: string, lang: 'en' | 'ru'): string => (lang === 'en' ? `"${w}"` : `«${w}»`);

// Brute force: try every first word that fits and split the rest the same way; the first split found, or null.
const split = (from: number): string[] | null => {
  if (from === L) return [];
  for (const w of WORDS) {
    if (!S.startsWith(w, from)) continue;
    const rest = split(from + w.length);
    if (rest) return [w, ...rest];
  }
  return null;
};
const BRUTE = split(0);

type Tried = { at: number; w: string; fits: boolean };
type View = { ok: boolean[]; i: number | null; word: string | null; tried: Tried | null; path: number[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let ok: boolean[] | null = null;
  let i: number | null = null;
  let w: string | null = null;
  const fmt = (a: readonly boolean[] | null): string => (a ? `[${a.join(', ')}]` : '–');
  const push = (line: number, en: string, ru: string, look: Partial<Omit<View, 'ok'>> = {}): void => {
    f.push({
      line,
      vars: [['ok', fmt(ok)], ['i', i === null ? '–' : String(i)], ['w', w === null ? '–' : w]],
      cap: T(en, ru),
      view: { ok: ok ? [...ok] : [], i, word: w, tried: null, path: [], ...look },
    });
  };
  const head = (n: number, lang: 'en' | 'ru'): string => q(S.slice(0, n), lang);

  ok = Array.from({ length: L + 1 }, () => false);
  push(1, `ok[i]: can the first i letters of ${S} be split into words? ${L + 1} cells, all false for now`, `ok[i]: можно ли первые i букв ${S} разбить на слова? ${L + 1} клеток, пока все false`);
  ok[0] = true;
  push(2, 'ok[0] = true: the empty start needs no words', 'ok[0] = true: пустое начало не требует слов', { i: 0 });
  for (let a = 0; a < L; a++) {
    i = a;
    w = null;
    push(3, a ? `i = ${a}: the position right after ${head(a, 'en')}` : 'i = 0: the start of the string', a ? `i = ${a}: позиция сразу после ${head(a, 'ru')}` : 'i = 0: начало строки');
    if (!ok[a]) {
      push(5, `ok[${a}] is false: no split of ${head(a, 'en')} ends here, so no word can start here`, `ok[${a}] — false: ни одно разбиение ${head(a, 'ru')} здесь не кончается, значит, и слово отсюда не начать`);
      continue;
    }
    for (const word of WORDS) {
      w = word;
      const fits = S.startsWith(word, a);
      const tried: Tried = { at: a, w: word, fits };
      const shown = S.slice(a, a + word.length);
      const deadEnd = a > 0 && WORDS.every((x) => !S.startsWith(x, a)) && word === WORDS.at(-1);
      push(
        7,
        fits
          ? `${q(shown, 'en')} from index ${a} is the word ${word}`
          : `${q(shown, 'en')} from index ${a} is not ${word}${deadEnd ? `. No word starts at ${q(S.slice(a), 'en')}: ${head(a, 'en')} splits, but leads nowhere` : ''}`,
        fits
          ? `${q(shown, 'ru')} с индекса ${a} — это слово ${word}`
          : `${q(shown, 'ru')} с индекса ${a} — не ${word}${deadEnd ? `. С ${q(S.slice(a), 'ru')} не начинается ни одно слово: ${head(a, 'ru')} разбивается, но дальше хода нет` : ''}`,
        { tried },
      );
      if (fits) {
        const end = a + word.length;
        ok[end] = true;
        push(
          8,
          end === L
            ? `ok[${end}] = true: ${word} ends exactly at the end of ${S}, and it starts where ok[${a}] is true`
            : a
              ? `ok[${end}] = true: ${head(end, 'en')} splits, ${head(a, 'en')} and then ${word}`
              : `ok[${end}] = true: ${head(end, 'en')} is a word itself`,
          end === L
            ? `ok[${end}] = true: ${word} кончается ровно в конце ${S} и начинается там, где ok[${a}] = true`
            : a
              ? `ok[${end}] = true: ${head(end, 'ru')} разбивается, ${head(a, 'ru')} и потом ${word}`
              : `ok[${end}] = true: ${head(end, 'ru')} — само по себе слово`,
          { tried },
        );
      }
    }
  }
  // The pseudocode returns only true or false; the split is traced back for the picture.
  const path = [L];
  const used: string[] = [];
  for (let e = L; e > 0; ) {
    const end = e;
    const word = WORDS.find((x) => x.length <= end && ok?.[end - x.length] && S.startsWith(x, end - x.length));
    if (!word) break;
    used.unshift(word);
    e -= word.length;
    path.unshift(e);
  }
  i = null;
  w = null;
  push(
    9,
    ok[L] ? `Answer: ok[${L}] = true, ${S} = ${used.join(' + ')}` : `Answer: ok[${L}] = false, ${S} does not split`,
    ok[L] ? `Ответ: ok[${L}] = true, ${S} = ${used.join(' + ')}` : `Ответ: ok[${L}] = false, ${S} не разбивается`,
    { path: ok[L] ? path : [] },
  );
  return f;
}

// The drawing: the words on top, then the letters, then the table ok. ok[i] sits on the border before letter i,
// so a word laid from ok[i] ends right above the cell it marks.
const CW = 30;
const GAP = 6;
const OX = 36;
const LETTER_Y = 54;
const LH = 28;
const OK_Y = 104;
const CH = 28;
const ARROW_Y = OK_Y + CH + 8;
const X = (k: number): number => OX + k * (CW + GAP);

function render(view: View): string {
  let s = row('words', WORDS.map((x): [string, CellState] => [x, x === view.word ? 'cur' : 'new']), 6, { x0: 84, w: 44 });
  s += text(8, LETTER_Y + LH / 2, 's', 'th', 'start') + text(8, OK_Y + CH / 2, 'ok', 'th', 'start');
  const { tried, path } = view;
  const done = path.length > 0;
  [...S].forEach((ch, k) => {
    const inWord = tried !== null && k >= tried.at && k < tried.at + tried.w.length;
    // In the answer the words take turns: one coloured, the next plain.
    const part = path.findIndex((p, n) => k >= p && k < (path[n + 1] ?? -1));
    const st: CellState = done ? (part % 2 === 0 ? 'done' : 'fr') : inWord ? (tried.fits ? 'alt' : 'out') : 'new';
    s += cell(X(k) + (CW + GAP) / 2, LETTER_Y, CW, LH, st, ch);
  });
  const table = array({
    values: view.ok.map((v) => (v ? '✓' : '')),
    states: view.ok.map((v, k): CellState => (path.includes(k) ? 'done' : k === view.i ? 'cur' : v ? 'fr' : 'new')),
    y: OK_Y,
    w: CW,
    gap: GAP,
    h: CH,
    x0: OX,
  });
  s += table.svg;
  const mid = (k: number): number => X(k) + CW / 2;
  if (tried?.fits) {
    const end = tried.at + tried.w.length;
    s += edge(mid(tried.at), ARROW_Y, mid(end) - 4, ARROW_Y, 'alt', { arrow: true, curve: 8 + tried.w.length * 5 });
  }
  if (done) path.slice(1).forEach((k, n) => (s += edge(mid(path[n] ?? 0), ARROW_Y, mid(k) - 4, ARROW_Y, 'alt', { arrow: true, curve: 8 + (k - (path[n] ?? 0)) * 5 })));
  return svg(ARROW_Y + 34, s, `${S}: ${WORDS.join(', ')}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'word-break',
  pattern: 'dp',
  titleRu: 'Разбиение строки на слова',
  hook: T('ok[i] marks prefixes that split into words; from each true index try every word: O(n · words · length).', 'ok[i] отмечает префиксы, делимые на слова; от каждой true-позиции пробуем все слова — O(n · слов · длина).'),
  retold: T(
    `You get a string and a list of words. Can the string be cut into pieces so that every piece is a word from the list? A word may be used many times. Our example: ${q(S, 'en')} with the words ${WORDS.join(', ')} — yes, ${BRUTE?.join(' + ') ?? 'no split'}.`,
    `Даны строка и список слов. Можно ли разрезать строку на куски так, чтобы каждый кусок был словом из списка? Слово можно брать много раз. Наш пример: ${q(S, 'ru')} и слова ${WORDS.join(', ')} — да, ${BRUTE?.join(' + ') ?? 'не разбивается'}.`,
  ),
  example: T(
    `${q(S, 'en')}, words ${WORDS.join(', ')}. Watch the split after sea: it is a real split, and still a dead end.`,
    `${q(S, 'ru')}, слова ${WORDS.join(', ')}. Смотрите на разбиение после sea: оно настоящее, но ведёт в тупик.`,
  ),
  why: {
    en: [
      'A split of the first j letters ends with some word w, and before it the first j − len(w) letters split too. So ok[j] is true exactly when a true cell lies one word before it, and laying every word from every true cell finds them all.',
      'A true cell is not enough on its own: after sea the rest shell starts with no word, and that branch just stops. The word seas leads to ok[4], and from there hell reaches the end.',
      'Brute force cuts the string in every possible way, and the ways to continue from the same index are tried again and again. The table answers each index once.',
    ],
    ru: [
      'Разбиение первых j букв кончается каким-то словом w, а перед ним разбиваются первые j − len(w) букв. Значит, ok[j] = true ровно тогда, когда за одно слово до него стоит клетка true, и если класть каждое слово от каждой клетки true, найдутся все такие.',
      'Одной клетки true мало: после sea остаток shell не начинается ни с одного слова, и эта ветка просто обрывается. Слово seas ведёт в ok[4], а оттуда hell доходит до конца.',
      'Перебор режет строку всеми способами и снова и снова пробует продолжения с одного и того же индекса. Таблица отвечает на каждый индекс один раз.',
    ],
  },
  complexity: T(
    'Time O(n × words × length of a word): from each of the n positions every word is compared letter by letter. Memory O(n) for the table.',
    'Время O(n × слова × длина слова): из каждой из n позиций каждое слово сравнивается по буквам. Память O(n) на таблицу.',
  ),
  code: [
    'function wordBreak(s, words):',
    '    ok = array of size len(s) + 1, all false',
    '    ok[0] = true  // the empty start',
    '    for i from 0 to len(s) - 1:',
    '        if not ok[i]:',
    '            continue  // no split ends at i',
    '        for each w in words:',
    '            if s from i starts with w:',
    '                ok[i + len(w)] = true',
    '    return ok[len(s)]',
  ],
  legend: [
    ['cur', T('i: this position', 'i: эта позиция')],
    ['fr', T('true: a split ends here', 'true: здесь кончается разбиение')],
    ['alt', T('the word fits', 'слово подходит')],
    ['out', T('the word does not fit', 'слово не подходит')],
    ['done', T('answer and its split', 'ответ и его разбиение')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'ok')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no ok in the last step' };
    const got = (JSON.parse(shown) as boolean[]).at(-1);
    if (got !== (BRUTE !== null)) return { ok: false, msg: `ok ${got}, brute force ${BRUTE !== null}` };
    const { path } = last.view;
    const pieces = path.slice(1).map((e, n) => S.slice(path[n] ?? 0, e));
    const fine = !got || (path[0] === 0 && path.at(-1) === L && pieces.every((p) => (WORDS as readonly string[]).includes(p)));
    return fine ? { ok: true } : { ok: false, msg: `drawn split ${pieces.join(' + ')}` };
  },
};

export default walkthrough;
