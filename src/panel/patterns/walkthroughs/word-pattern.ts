// 290. Word Pattern, on our own example: the same two maps as in Isomorphic Strings, letter → word and word → letter.
import { T, array, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const PATTERN = 'abab';
const S = 'tick tock tick tock';
const WORDS = S.split(' ');
const showMap = (m: Map<string, string> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

type View = {
  letters: CellState[];
  words: CellState[] | null;
  i: number | null;
  toWord: [string, CellState][];
  toLetter: [string, CellState][];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let words: string[] | null = null;
  let toWord: Map<string, string> | null = null;
  let toLetter: Map<string, string> | null = null;
  let i: number | null = null;
  let p: string | null = null;
  let w: string | null = null;
  // The map entry a step looks at, and whether the pair was just stored.
  let look: { map: 'toWord' | 'toLetter'; key: string; clash: boolean } | null = null;
  let stored = false;
  let done = false;
  const vars = (): [string, string][] => [
    ['words', words ? `[${words.join(', ')}]` : '–'],
    ['toWord', showMap(toWord)],
    ['toLetter', showMap(toLetter)],
    ['i', i === null ? '–' : String(i)],
    ['p', p ?? '–'],
    ['w', w ?? '–'],
  ];
  const entries = (m: Map<string, string> | null, name: 'toWord' | 'toLetter'): [string, CellState][] =>
    [...(m ?? [])].map(([k, v]): [string, CellState] => [
      `${k}→${v}`,
      done ? 'done' : look?.map === name && look.key === k ? (look.clash ? 'alt' : 'cur') : stored && (name === 'toWord' ? k === p : k === w) ? 'cur' : 'fr',
    ]);
  const st = (k: number): CellState => (done ? 'done' : k === i ? 'cur' : i !== null && k < i ? 'fr' : 'new');
  const view = (): View => ({
    letters: [...PATTERN].map((_, k) => st(k)),
    words: words ? words.map((_, k) => st(k)) : null,
    i,
    toWord: entries(toWord, 'toWord'),
    toLetter: entries(toLetter, 'toLetter'),
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  words = WORDS;
  push(1, `Split the string at the spaces: ${WORDS.length} words`, `Делим строку по пробелам: ${WORDS.length} слова`);
  push(
    2,
    `${WORDS.length} words and ${PATTERN.length} letters: the counts match`,
    `${WORDS.length} слова и ${PATTERN.length} буквы: количество совпадает`,
  );
  toWord = new Map();
  push(4, 'toWord will say which word each letter stands for', 'toWord будет говорить, какое слово обозначает каждая буква');
  toLetter = new Map();
  push(5, 'toLetter will say which letter each word belongs to', 'toLetter будет говорить, какой букве принадлежит каждое слово');
  for (i = 0; i < PATTERN.length; i++) {
    p = null;
    w = null;
    look = null;
    stored = false;
    push(6, `i = ${i}`, `i = ${i}`);
    p = PATTERN[i] ?? '';
    w = WORDS[i] ?? '';
    push(7, `Letter ${p} stands against the word ${w}`, `Буква ${p} стоит напротив слова ${w}`);
    const known = toWord.get(p);
    if (known !== undefined) {
      look = { map: 'toWord', key: p, clash: known !== w };
      if (known !== w) {
        push(8, `${p} already stands for ${known}, not ${w}`, `${p} уже обозначает ${known}, а не ${w}`);
        push(9, 'Return false', 'Возвращаем false');
        return f;
      }
      push(8, `${p} already stands for ${w}: it agrees`, `${p} уже обозначает ${w}: совпадает`);
    } else push(8, `${p} has no word in toWord yet`, `У ${p} ещё нет слова в toWord`);
    const owner = toLetter.get(w);
    look = owner !== undefined ? { map: 'toLetter', key: w, clash: owner !== p } : null;
    if (owner !== undefined && owner !== p) {
      push(10, `But ${w} already belongs to ${owner}`, `Но ${w} уже принадлежит букве ${owner}`);
      push(11, 'Return false', 'Возвращаем false');
      return f;
    }
    if (owner !== undefined) push(10, `${w} already belongs to ${p}: it agrees`, `${w} уже принадлежит букве ${p}: совпадает`);
    else push(10, `${w} belongs to no letter yet`, `${w} ещё не принадлежит ни одной букве`);
    if (owner === undefined) {
      toWord.set(p, w);
      toLetter.set(w, p);
      look = null;
      stored = true;
      push(12, `Remember the pair: ${p} → ${w} and ${w} → ${p}`, `Запоминаем пару: ${p} → ${w} и ${w} → ${p}`);
    } else {
      look = null;
      push(12, `The pair ${p} → ${w} is already there, it stays`, `Пара ${p} → ${w} уже есть, она остаётся`);
    }
  }
  i = null;
  done = true;
  push(13, 'Every letter met the same word, and every word the same letter: return true', 'Каждая буква встретила одно и то же слово, а каждое слово — одну и ту же букву: возвращаем true');
  return f;
}

const X0 = 96;
const LW = 56;
const GAP = 8;

const walkthrough: Walkthrough<View> = {
  slug: 'word-pattern',
  pattern: 'hash-map',
  titleRu: 'Шаблон слов',
  hook: T('Two maps, letter to word and word to letter; any clash in either one means false: O(n).', 'Два словаря, буква → слово и слово → буква; любое расхождение в одном из них — false, O(n).'),
  label: T('Two maps', 'Два словаря'),
  retold: T(
    `You get a pattern of letters and a string of words split by spaces. Find out whether the string follows the pattern: each letter always stands for the same word, and two different letters never stand for the same word. Our example: the pattern "${PATTERN}" and "${S}" — yes, a is tick and b is tock.`,
    `Даны шаблон из букв и строка из слов через пробел. Нужно понять, подходит ли строка под шаблон: каждая буква всегда обозначает одно и то же слово, а две разные буквы не обозначают одно слово. Наш пример: шаблон «${PATTERN}» и «${S}» — да, a — это tick, b — tock.`,
  ),
  example: T(
    `the pattern "${PATTERN}", the string "${S}". Under them are both maps: letter → word and word → letter.`,
    `шаблон «${PATTERN}», строка «${S}». Под ними оба словаря: буква → слово и слово → буква.`,
  ),
  why: {
    en: [
      'It is the check from Isomorphic Strings, only a letter stands for a whole word: toWord keeps letter → word, toLetter keeps word → letter.',
      'A different number of letters and words can never match, so that is checked first, before any map.',
      'One clash in either map means false. With no clash to the end, every letter always meets the same word and back: true.',
    ],
    ru: [
      'Это проверка из Isomorphic Strings, только буква обозначает целое слово: toWord хранит «буква → слово», toLetter — «слово → буква».',
      'Если букв и слов разное количество, совпасть они не могут, поэтому это проверяем первым, до словарей.',
      'Один конфликт в любом словаре — ответ false. Без конфликтов до конца каждая буква всегда встречает одно слово и наоборот: true.',
    ],
  },
  complexity: T(
    'Time O(n), n is the length of the string: splitting it and one pass over the words. Memory O(n): the words and the two maps.',
    'Время O(n), n — длина строки: разбить её на слова и пройти по ним один раз. Память O(n): слова и два словаря.',
  ),
  code: [
    'function wordPattern(pattern, s):',
    '    words = split s at spaces',
    '    if len(words) != len(pattern):',
    '        return false',
    '    toWord = empty map',
    '    toLetter = empty map',
    '    for i from 0 to len(pattern) - 1:',
    '        p = pattern[i]; w = words[i]',
    '        if p in toWord and toWord[p] != w:',
    '            return false',
    '        if w in toLetter and toLetter[w] != p:',
    '            return false',
    '        toWord[p] = w; toLetter[w] = p',
    '    return true',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current pair', 'текущая пара')],
    ['fr', T('checked', 'проверено')],
    ['alt', T('the clash', 'конфликт')],
    ['done', T('fits the pattern', 'подходит под шаблон')],
  ],
  frames,
  render(view) {
    const top = array({ values: [...PATTERN], states: view.letters, y: 22, w: LW, gap: GAP, x0: X0 });
    let s = text(8, 42, 'pattern', 'th', 'start') + top.svg + text(8, 86, 'words', 'th', 'start');
    if (view.words) s += array({ values: WORDS, states: view.words, y: 66, w: LW, gap: GAP, x0: X0, index: false, ptrs: [[view.i, 'i']] }).svg;
    else s += text(X0, 86, '—', 'ts', 'start');
    s += row('toWord', view.toWord, 152, { w: 72, sub: 'p → w' });
    s += row('toLetter', view.toLetter, 192, { w: 72, sub: 'w → p' });
    return svg(232, s, `${PATTERN}, ${S}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 13 ? true : [3, 9, 11].includes(last.line) ? false : null;
    // Brute force: two places hold the same letter exactly when they hold the same word.
    let want = WORDS.length === PATTERN.length;
    for (let x = 0; x < PATTERN.length; x++) for (let y = 0; y < PATTERN.length; y++) if ((PATTERN[x] === PATTERN[y]) !== (WORDS[x] === WORDS[y])) want = false;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
