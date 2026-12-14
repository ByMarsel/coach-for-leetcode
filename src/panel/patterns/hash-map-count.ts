import { T, svg, text, cell } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const LETTERS = 'lemonade';
const WORD = 'needle';
const CW = 28;
const GAP = 4;
const X0 = 92;
const X = (k: number): number => X0 + k * (CW + GAP);
const LETTERS_Y = 8;
const WORD_Y = 52;
const COUNT_Y = 112;
const showCount = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');
const ruTimes = (n: number): string => {
  const d = n % 10;
  const h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? 'раза' : 'раз';
};

// result is what the last line returns, null before it runs.
type View = { letters: CellState[]; word: CellState[]; count: [string, number, CellState][]; result: boolean | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let count: Map<string, number> | null = null;
  let c: string | null = null;
  // How far each pass has gone; the cell at the index is the current one.
  let li = -1;
  let wi = -1;
  let changed: string | null = null;
  let final = false;
  const wordStates: CellState[] = [...WORD].map(() => 'new');
  const vars = (): [string, string][] => [['count', showCount(count)], ['c', c ?? '–']];
  const view = (): View => ({
    letters: [...LETTERS].map((_, k): CellState => (k < li || (wi >= 0 && k <= li) ? 'fr' : k === li ? 'cur' : 'new')),
    word: wordStates.map((st, k): CellState => (k === wi && !final ? 'cur' : st)),
    count: [...(count ?? [])].map(([key, v]): [string, number, CellState] => [
      key,
      v,
      v < 0 ? 'alt' : key === changed ? 'cur' : v === 0 ? 'out' : 'fr',
    ]),
    result: final ? [...(count ?? [])].every(([, v]) => v >= 0) : null,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  count = new Map();
  push(1, 'Start with an empty map: every letter counts 0', 'Начинаем с пустого словаря: у каждой буквы счётчик 0');
  for (li = 0; li < LETTERS.length; li++) {
    c = LETTERS[li] ?? '';
    changed = null;
    push(2, `Next letter we have: ${c}`, `Следующая буква, которая у нас есть: ${c}`);
    count.set(c, (count.get(c) ?? 0) + 1);
    changed = c;
    const n = count.get(c) ?? 0;
    push(
      3,
      n === 1 ? `First ${c}: count[${c}] = 1` : `One more ${c}: count[${c}] = ${n}`,
      n === 1 ? `Первая ${c}: count[${c}] = 1` : `Ещё одна ${c}: count[${c}] = ${n}`,
    );
  }
  li = LETTERS.length;
  for (wi = 0; wi < WORD.length; wi++) {
    c = WORD[wi] ?? '';
    changed = null;
    push(4, `The word needs ${c}`, `Слову нужна ${c}`);
    const n = (count.get(c) ?? 0) - 1;
    count.set(c, n);
    changed = c;
    wordStates[wi] = n < 0 ? 'alt' : 'done';
    push(
      5,
      n > 0
        ? `Use one ${c}: count[${c}] = ${n}, still ${n} left`
        : n === 0
          ? `Use one ${c}: count[${c}] = 0, that was the last one`
          : `count[${c}] = ${n}: the word wants one ${c} more than we have`,
      n > 0
        ? `Тратим одну ${c}: count[${c}] = ${n}, осталось ещё ${n}`
        : n === 0
          ? `Тратим одну ${c}: count[${c}] = 0, это была последняя`
          : `count[${c}] = ${n}: слову нужна ещё одна ${c}, а её нет`,
    );
  }
  changed = null;
  final = true;
  const short = [...count].filter(([, v]) => v < 0);
  const fits = short.length === 0;
  const need = WORD.split('').filter((x) => x === short[0]?.[0]).length;
  const have = LETTERS.split('').filter((x) => x === short[0]?.[0]).length;
  push(
    6,
    fits
      ? 'No count is below 0: return true'
      : `count[${short[0]?.[0]}] is below 0: ${WORD} needs ${need} of them, ${LETTERS} has ${have}. Return false`,
    fits
      ? 'Ни один счётчик не ниже 0: возвращаем true'
      : `count[${short[0]?.[0]}] ниже 0: в ${WORD} их ${need}, а в ${LETTERS} только ${have}. Возвращаем false`,
  );
  return f;
}

const variant: Variant<View> = {
  id: 'count',
  label: T('Counting', 'Подсчёт'),
  example: T(
    `can the word "${WORD}" be made from the letters of "${LETTERS}", using each letter at most once? Answer: no. It needs three e's, and "${LETTERS}" has only two.`,
    `можно ли составить слово «${WORD}» из букв слова «${LETTERS}», если каждую букву можно взять только один раз? Ответ: нет — нужны три «e», а в «${LETTERS}» их две.`,
  ),
  idea: T(
    'The same, but store how many times an item appeared, not where. Use it when it matters how many of each there are, not where they stand, as with anagrams.',
    'То же, но храним не где был элемент, а сколько раз он встретился. Подходит, когда важно, сколько каких элементов, а не где они стоят, например в анаграммах.',
  ),
  how: {
    en: [
      'Count what you have: a map from each item to how many times it appears. For lowercase letters an array of 26 works too.',
      'Walk what you need and take one away each time. A count below 0 means something is missing, and you may stop right there.',
      'Two words are anagrams when they have the same length and every count ends at 0. To group anagrams, give each word a key all its anagrams share, such as its sorted letters, and collect the words in a map under that key.',
      'The majority element is the same idea: count every value and return the one whose count goes over n / 2.',
    ],
    ru: [
      'Посчитай, что есть: словарь от элемента к числу его повторов. Для строчных латинских букв хватит и массива из 26 ячеек.',
      'Иди по тому, что нужно, и каждый раз снимай единицу. Счётчик ниже 0 — чего-то не хватает, и можно сразу остановиться.',
      'Два слова — анаграммы, если длины равны и все счётчики в конце равны 0. Чтобы сгруппировать анаграммы, дай каждому слову ключ, общий для всех его анаграмм, например отсортированные буквы, и собирай слова в словаре по этому ключу.',
      'Элемент большинства — та же идея: посчитай все значения и верни то, чей счётчик больше n / 2.',
    ],
  },
  code: [
    'function canBuild(word, letters):',
    '    count = empty map  // missing keys: 0',
    '    for each c in letters:',
    '        count[c] = count[c] + 1',
    '    for each c in word:',
    '        count[c] = count[c] - 1',
    '    return no value in count is below 0',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current letter', 'текущая буква')],
    ['fr', T('counted, still left', 'посчитано, ещё есть')],
    ['done', T('letter found', 'буква нашлась')],
    ['out', T('used up', 'кончилась')],
    ['alt', T('not enough', 'не хватает')],
  ],
  frames,
  render(view) {
    let s = text(8, LETTERS_Y + 16, 'letters', 'th', 'start') + text(8, WORD_Y + 16, 'word', 'th', 'start');
    view.letters.forEach((st, k) => (s += cell(X(k), LETTERS_Y, CW, 32, st, LETTERS[k])));
    view.word.forEach((st, k) => (s += cell(X(k), WORD_Y, CW, 32, st, WORD[k])));
    s += text(8, COUNT_Y + 16, 'count', 'th', 'start');
    if (!view.count.length) s += text(X0, COUNT_Y + 16, '—', 'ts', 'start');
    view.count.forEach(([key, v, st], k) => (s += text(X(k) + CW / 2, COUNT_Y - 10, key, 'ts') + cell(X(k), COUNT_Y, CW, 32, st, v)));
    return svg(152, s);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.view.result;
    const left = [...LETTERS];
    let brute = true;
    for (const ch of WORD) {
      const k = left.indexOf(ch);
      if (k < 0) brute = false;
      else left.splice(k, 1);
    }
    return last.line === 6 && got === brute ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${brute}` };
  },
};

export default variant;
