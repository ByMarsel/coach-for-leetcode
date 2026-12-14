// 17. Letter Combinations of a Phone Number without recursion (MAR-289), on the same "38" as the recursive walkthrough.
// The words are built in layers: words starts as one empty word, and each digit replaces it with every word one letter
// longer. The layers are the levels of the recursion's tree, so the tree fills in one level at a time, and the words come
// out in the same order as the recursion saves them.
import { T, cell, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { drawTree } from '../choice-tree.ts';
import { DIGITS, TREE, letters } from '../letter-combinations-of-a-phone-number.ts';

const N = DIGITS.length;
type Item = [string, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  // Per digit: is it the digit of this layer, and the state of each of its letters.
  keys: { on: boolean; letters: CellState[] }[];
  words: Item[];
  next: Item[] | null;
};

// The empty word is written "" so that [""] does not read as an empty list.
const word = (w: string): string => (w === '' ? '""' : w);
const list = (ws: readonly string[] | null): string => (ws ? `[${ws.map(word).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let words: string[] | null = null;
  let next: string[] | null = null;
  let k: number | null = null;
  let w: string | null = null;
  let letter: string | null = null;
  let added: string | null = null;
  let final = false;
  // The words of earlier layers: grown by a letter and no longer in any list.
  const grown = new Set<string>();
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    const reach = (id: string, s: CellState): void => {
      st[id] = s;
      if (id) ed[id] = 'tree';
    };
    for (const id of grown) reach(id, 'out');
    for (const id of words ?? []) reach(id, final ? 'done' : id === w ? 'cur' : 'fr');
    for (const id of next ?? []) reach(id, id === added ? 'cur' : 'done');
    if (added !== null) ed[added] = 'cur';
    return {
      st,
      ed,
      keys: [...DIGITS].map((_, j) => ({
        on: j === k,
        letters: letters(j).map((ch): CellState => (j === k && ch === letter ? 'cur' : 'new')),
      })),
      words: (words ?? []).map((x): Item => [word(x), final ? 'done' : x === w ? 'cur' : 'fr']),
      next: next && next.map((x): Item => [word(x), x === added ? 'cur' : 'done']),
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['digits', `"${DIGITS}"`],
        ['digit', k === null ? show(null) : `"${DIGITS[k]}"`],
        ['word', w === null ? show(null) : `"${w}"`],
        ['letter', show(letter)],
        ['words', list(words)],
        ['next', list(next)],
      ],
      cap: T(en, ru),
      view: view(),
    });
    added = null;
  };

  push(
    5,
    `Spell every word the keys ${DIGITS} can type, one layer at a time. "${DIGITS}" is not empty: go on`,
    `Составляем все слова, которые набирают клавиши ${DIGITS}, слой за слоем. "${DIGITS}" не пустая: идём дальше`,
  );
  words = [''];
  push(6, 'words = [""]: one word with no letters yet, the root of the tree', 'words = [""]: одно слово без букв — корень дерева');
  for (let j = 0; j < N; j++) {
    k = j;
    const d = DIGITS[j] ?? '';
    const ls = letters(j);
    push(
      7,
      `digit = ${d}: every word in words gets one of its letters, ${ls.join(', ')}`,
      `digit = ${d}: каждое слово из words получит одну из её букв — ${ls.join(', ')}`,
    );
    next = [];
    push(8, `next = []: the words one letter longer go here`, `next = []: сюда пойдут слова на букву длиннее`);
    for (const x of words) {
      w = x;
      push(
        9,
        x ? `word = "${x}": grow it by each letter of ${d}` : `word = "": the empty word, grow it by each letter of ${d}`,
        x ? `word = "${x}": наращиваем его каждой буквой ${d}` : `word = "": пустое слово, наращиваем его каждой буквой ${d}`,
      );
      for (const ch of ls) {
        letter = ch;
        push(10, `letter = ${ch}`, `letter = ${ch}`);
        next.push(x + ch);
        added = x + ch;
        push(
          11,
          `Add "${x}" + ${ch} = "${x + ch}" to next: it has ${next.length} word${next.length > 1 ? 's' : ''}`,
          `Добавляем "${x}" + ${ch} = "${x + ch}" в next: в нём ${next.length} ${next.length === 1 ? 'слово' : next.length < 5 ? 'слова' : 'слов'}`,
        );
      }
      letter = null;
    }
    w = null;
    for (const x of words) grown.add(x);
    words = next;
    next = null;
    push(
      12,
      j < N - 1
        ? `words = next: ${words.length} words of ${j + 1} letter${j ? 's' : ''}, the next layer of the tree`
        : `words = next: ${words.length} words of ${j + 1} letters, one letter for every digit`,
      j < N - 1
        ? `words = next: ${words.length} слова по ${j + 1} букве — следующий слой дерева`
        : `words = next: ${words.length} слов по ${j + 1} буквы — по букве на каждую цифру`,
    );
  }
  k = null;
  final = true;
  const n = words.length;
  push(13, `Return all ${n} words: 3 letters × 3 letters`, `Возвращаем все ${n} слов: 3 буквы × 3 буквы`);
  return f;
}

function render(view: View, lang: ContentLang): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 16;
  // The two keys side by side: the digit, then its letters.
  view.keys.forEach((key, j) => {
    const x = 8 + j * 180;
    s += cell(x, y0, 30, 26, key.on ? 'cur' : 'new', DIGITS[j]);
    s += text(x + 40, y0 + 13, '→', 'ts');
    key.letters.forEach((st, i) => (s += cell(x + 52 + i * 32, y0, 28, 26, st, letters(j)[i])));
  });
  const row = (label: string, items: Item[] | null, y: number): string => {
    let r = text(8, y, label, 'th', 'start');
    if (!items?.length) return r + text(8, y + 27, items ? '[ ]' : '—', 'ts', 'start');
    items.forEach(([v, st], i) => (r += cell(8 + i * 38, y + 14, 34, 26, st, v)));
    return r;
  };
  const y1 = y0 + 44;
  s += row('words', view.words, y1);
  const y2 = y1 + 52;
  s += row('next', view.next, y2);
  return svg(y2 + 50, s, lang === 'ru' ? `слова, набранные ${DIGITS}, слой за слоем` : `words typed by ${DIGITS}, layer by layer`);
}

const finalWords = (fs: Frame<View>[]): string[] => (fs.at(-1)?.view.words ?? []).map(([v]: Item) => v);

const alt: AltRun<View> = {
  example: T(
    `every word typed by "${DIGITS}" without recursion: [""] becomes the 3 words of one letter, then the 9 words of two.`,
    `все слова, набранные "${DIGITS}", без рекурсии: [""] превращается в 3 слова из одной буквы, потом в 9 слов из двух.`,
  ),
  why: {
    en: [
      'Before digit number i is handled, words holds every word of i letters, one letter per earlier digit; adding each letter of the digit to each of them gives every word of i + 1 letters, and each once.',
      'A layer is one level of the recursion\'s tree: the recursion walks it down branch by branch, the loop fills it in level by level.',
      'Words are taken in order and letters in order, so the last layer comes out in the same order as the recursion saves it.',
    ],
    ru: [
      'Перед цифрой номер i в words лежат все слова из i букв, по букве на каждую цифру до неё; если дописать к каждому каждую букву этой цифры, получатся все слова из i + 1 буквы, и каждое по одному разу.',
      'Слой — это один уровень дерева рекурсии: рекурсия проходит его вглубь, ветку за веткой, а цикл заполняет уровень за уровнем.',
      'Слова берутся по порядку и буквы тоже, поэтому последний слой выходит в том же порядке, в каком рекурсия сохраняет слова.',
    ],
  },
  complexity: T(
    'Time O(n × 4ⁿ) for n digits: the last layer has up to 4ⁿ words, each of n letters, and the layers before it are smaller. Memory O(n × 4ⁿ) besides the answer: next holds a whole layer at once, where the recursion keeps one path of n letters.',
    'Время O(n × 4ⁿ) для n цифр: в последнем слое до 4ⁿ слов по n букв, а слои до него меньше. Память O(n × 4ⁿ) помимо ответа: next держит целый слой сразу, а рекурсия — один путь из n букв.',
  ),
  code: [
    'LETTERS = {"2": "abc", "3": "def", "4": "ghi",',
    '           "5": "jkl", "6": "mno", "7": "pqrs",',
    '           "8": "tuv", "9": "wxyz"}',
    '',
    'function letterCombinations(digits):',
    '    if digits is empty: return []',
    '    words = [""]  // one empty word',
    '    for digit in digits:',
    '        next = []',
    '        for word in words:',
    '            for letter in LETTERS[digit]:',
    '                next.add(word + letter)',
    '        words = next  // one letter longer',
    '    return words',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('in words: waits for its letter', 'в words: ждёт свою букву')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('in next, or a finished word', 'в next или готовое слово')],
    ['out', T('a shorter word, already grown', 'короткое слово, уже наращено')],
  ],
  frames,
  render,
  answer: (fs) => show(finalWords(fs)),
  check(fs) {
    const got = finalWords(fs);
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'words')?.[1];
    // Brute force: every word, digit by digit, as a product of the letter lists.
    const want = [...DIGITS].reduce<string[]>((ws, _, j) => ws.flatMap((x) => letters(j).map((ch) => x + ch)), ['']);
    if (shown !== show(got)) return { ok: false, msg: `words ${shown}, drawn ${show(got)}` };
    return [...got].sort().join() === [...want].sort().join() && got.length === want.length ? { ok: true } : { ok: false, msg: `words ${shown}` };
  },
};

export default alt;
