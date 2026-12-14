// 17. Letter Combinations of a Phone Number, on our own "38": 3 has d, e, f and 8 has t, u, v. Each level of the tree
// is one digit and branches into that digit's letters; a word is saved once it has a letter for every digit.
import { T, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { drawTree, layoutTree } from './choice-tree.ts';
import type { TreeNode } from './choice-tree.ts';

export const DIGITS = '38';
// The phone keypad, the same table as LETTERS in the pseudocode.
const LETTERS: Record<string, string> = { '2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz' };
const N = DIGITS.length;
export const letters = (k: number): string[] => [...(LETTERS[DIGITS[k] ?? ''] ?? '')];
type Item = [string, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  // Per digit: is it the digit of this step's call, and the state of each of its letters.
  keys: { on: boolean; letters: CellState[] }[];
  path: Item[];
  results: Item[];
};

// A node id is the word spelled on the way to it: '' is the root, 'dt' a leaf.
const NODES: TreeNode[] = [];
const grow = (id: string, parent: string | null): void => {
  NODES.push({ id, parent, label: id || '[ ]' });
  if (id.length < N) for (const ch of letters(id.length)) grow(id + ch, id);
};
grow('', null);
// The solution without recursion (MAR-289) draws the same tree, filled in one layer at a time.
export const TREE = layoutTree(NODES, { levelH: 44, minW: 30 });

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls: { id: string; i: number; letter: string | null }[] = [];
  const finished = new Set<string>();
  const chosen: string[] = [];
  const saved: string[] = [];
  let path: string[] | null = null;
  let results: string[] | null = null;
  let going: string | null = null;
  let dropped: string | null = null;
  let grew: 'path' | 'results' | null = null;
  const top = (): (typeof calls)[number] | undefined => calls.at(-1);
  const vars = (): [string, string][] => [
    ['digits', `"${DIGITS}"`],
    ['i', show(top()?.i)],
    ['letter', show(top()?.letter)],
    ['path', show(path)],
    ['results', show(results)],
  ];
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of finished) {
      st[id] = id.length === N ? 'done' : 'out';
      ed[id] = 'out';
    }
    calls.forEach(({ id }, k) => {
      st[id] = k === calls.length - 1 ? 'cur' : 'fr';
      ed[id] = 'cur';
    });
    if (going) ed[going] = 'cur';
    const t = top();
    return {
      st,
      ed,
      keys: [...DIGITS].map((_, k) => ({
        on: t?.i === k,
        letters: letters(k).map((ch): CellState => {
          if (chosen[k] !== ch) return 'new';
          return grew === 'path' && k === chosen.length - 1 ? 'cur' : 'fr';
        }),
      })),
      path: [...chosen.map((ch, k): Item => [ch, grew === 'path' && k === chosen.length - 1 ? 'cur' : 'fr']), ...(dropped === null ? [] : [[dropped, 'out'] as Item])],
      results: (results ?? []).map((w, k, all): Item => [w, grew === 'results' && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
    grew = null;
  };

  const pickLetter = (id: string, i: number): void => {
    const me = { id, i, letter: null as string | null };
    calls.push(me);
    const record = stack.enter('pickLetter', `"${DIGITS}", ${i}, path, results`, ['path', show(chosen)]);
    // Every call starts on its check (MAR-267), so going down into a call is a step of its own.
    if (i === N) {
      push(12, `In pickLetter with i = ${i} = len(digits): every digit has its letter`, `В pickLetter с i = ${i} = len(digits): у каждой цифры есть буква`);
      saved.push(chosen.join(''));
      record.saved = true;
      grew = 'results';
      push(13, `Save the word ${chosen.join('')}, word ${saved.length}`, `Сохраняем слово ${chosen.join('')}, слово № ${saved.length}`);
      push(14, `Go back up from ${chosen.join('')}`, `Поднимаемся из ${chosen.join('')}`);
      calls.pop();
      stack.leave();
      finished.add(id);
      return;
    }
    const d = DIGITS[i] ?? '';
    const ls = letters(i);
    push(
      12,
      `In pickLetter with i = ${i}: ${i} < ${N} = len(digits), digit ${d} still needs a letter`,
      `В pickLetter с i = ${i}: ${i} < ${N} = len(digits), цифре ${d} ещё нужна буква`,
    );
    ls.forEach((ch, k) => {
      me.letter = ch;
      if (k === 0)
        push(
          15,
          `digits[${i}] = ${d}: LETTERS["${d}"] = "${ls.join('')}". Try ${ch} first`,
          `digits[${i}] = ${d}: LETTERS["${d}"] = "${ls.join('')}". Сначала пробуем ${ch}`,
        );
      chosen.push(ch);
      grew = 'path';
      // Right after the last word that starts with d, a new letter takes the first place.
      const next = i === 0 && k > 0;
      push(
        16,
        next ? `Add ${ch}: it takes the first place, where ${ls[k - 1]} stood. path = ${show(chosen)}` : `Add ${ch}: path = ${show(chosen)}`,
        next ? `Добавляем ${ch}: она встаёт на первое место, где стояла ${ls[k - 1]}. path = ${show(chosen)}` : `Добавляем ${ch}: path = ${show(chosen)}`,
      );
      going = id + ch;
      push(
        17,
        i + 1 < N ? `Go down: pickLetter with i = ${i + 1} picks a letter for ${DIGITS[i + 1]}` : `Go down: pickLetter with i = ${i + 1}, no digit is left`,
        i + 1 < N ? `Спускаемся: pickLetter с i = ${i + 1} подберёт букву для ${DIGITS[i + 1]}` : `Спускаемся: pickLetter с i = ${i + 1}, цифр больше нет`,
      );
      going = null;
      pickLetter(id + ch, i + 1);
      me.letter = ch;
      const all = i === 0;
      // The step back on the call line, which the site draws in blue, then the line after it.
      push(
        17,
        all ? `pickLetter with i = ${i + 1} is done: every word starting with ${ch} is saved. Back on the call line` : `pickLetter with i = ${i + 1} is done: back on the call line with i = ${i}`,
        all ? `pickLetter с i = ${i + 1} закончил: все слова на ${ch} сохранены. Вернулись на строку вызова` : `pickLetter с i = ${i + 1} закончил: вернулись на строку вызова с i = ${i}`,
      );
      dropped = chosen.pop() ?? null;
      push(18, `Remove ${ch}: path = ${show(chosen)}`, `Убираем ${ch}: path = ${show(chosen)}`);
      dropped = null;
    });
    calls.pop();
    stack.leave();
    finished.add(id);
  };

  const root = stack.enter('letterCombinations', `"${DIGITS}"`);
  push(4, `Spell every word the keys ${DIGITS} can type; LETTERS gives each digit its letters`, `Составляем все слова, которые набирают клавиши ${DIGITS}; LETTERS даёт буквы каждой цифры`);
  push(5, `"${DIGITS}" is not empty: go on`, `"${DIGITS}" не пустая: идём дальше`);
  path = chosen;
  push(6, 'The path starts empty', 'Путь пока пуст');
  results = saved;
  push(7, 'No words saved yet', 'Сохранённых слов пока нет');
  push(8, `Start at the root: pickLetter with i = 0, a letter for ${DIGITS[0]}`, `Начинаем с корня: pickLetter с i = 0, буква для ${DIGITS[0]}`);
  pickLetter('', 0);
  push(8, 'pickLetter with i = 0 is done: every word is saved', 'pickLetter с i = 0 закончил: все слова сохранены');
  root.ret = show(results);
  push(9, `Return all ${saved.length} words: 3 letters × 3 letters`, `Возвращаем все ${saved.length} слов: 3 буквы × 3 буквы`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 16;
  // The two keys side by side: the digit, then its letters.
  view.keys.forEach((key, k) => {
    const x = 8 + k * 180;
    s += cell(x, y0, 30, 26, key.on ? 'cur' : 'new', DIGITS[k]);
    s += text(x + 40, y0 + 13, '→', 'ts');
    key.letters.forEach((st, j) => (s += cell(x + 52 + j * 32, y0, 28, 26, st, letters(k)[j])));
  });
  const y1 = y0 + 38;
  s += text(8, y1 + 13, lang === 'ru' ? 'путь' : 'path', 'th', 'start');
  if (!view.path.length) s += text(84, y1 + 13, '—', 'ts', 'start');
  view.path.forEach(([v, st], k) => (s += cell(84 + k * 34, y1, 28, 26, st, v)));
  const y2 = y1 + 40;
  s += text(8, y2, lang === 'ru' ? 'результаты' : 'results', 'th', 'start');
  if (!view.results.length) s += text(8, y2 + 27, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(8 + k * 38, y2 + 14, 34, 26, st, v)));
  return svg(y2 + 50, s, `words typed by ${DIGITS}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'letter-combinations-of-a-phone-number',
  pattern: 'backtracking',
  titleRu: 'Буквенные комбинации номера телефона',
  hook: T('Backtrack one digit per level, try each of its letters, save the word at the end: O(n × 4ⁿ).', 'Перебор с возвратом: уровень на цифру, ветка на каждую её букву, слово сохраняем в конце — O(n × 4ⁿ).'),
  label: T('Letter by letter', 'Буква за буквой'),
  retold: T(
    `On an old phone keypad each digit from 2 to 9 stands for three or four letters. You get a string of such digits; return every word you can type with it, one letter per digit, in any order, and nothing for an empty string. Our example: "${DIGITS}", where 3 is d, e, f and 8 is t, u, v, gives 9 words: dt, du, dv, et, eu, ev, ft, fu, fv.`,
    `На старой кнопочной клавиатуре каждая цифра от 2 до 9 обозначает три или четыре буквы. Дана строка таких цифр; нужно вернуть все слова, которые ей можно набрать, по одной букве на цифру, в любом порядке, а для пустой строки — ничего. Наш пример: "${DIGITS}", где 3 — это d, e, f, а 8 — t, u, v, даёт 9 слов: dt, du, dv, et, eu, ev, ft, fu, fv.`,
  ),
  example: T(
    `every word typed by "${DIGITS}". Watch the step after dv is saved: d is removed, and e takes its first place for the next three words.`,
    `все слова, набранные "${DIGITS}". Смотрите на шаг после того, как сохранено dv: d убирается, и на первое место встаёт e — для следующих трёх слов.`,
  ),
  why: {
    en: [
      'pickLetter with i chooses the letter for digits[i] and hands the rest to the call with i + 1, so the tree has one level per digit and one branch per letter: every word is one path from the root to a leaf.',
      'Removing the letter after the call comes back frees its place, so the next letter of the same digit is tried with the same letters before it.',
      'A word is saved only when i reaches the end, so it always has exactly one letter per digit.',
    ],
    ru: [
      'pickLetter с i выбирает букву для digits[i] и передаёт остальное вызову с i + 1, поэтому в дереве по уровню на цифру и по ветке на букву: каждое слово — один путь от корня до листа.',
      'Буква убирается, когда вызов вернулся, и освобождает место, поэтому следующая буква той же цифры пробуется с теми же буквами перед ней.',
      'Слово сохраняется, только когда i дошёл до конца, поэтому в нём всегда ровно по одной букве на цифру.',
    ],
  },
  complexity: T(
    'Time O(n × 4ⁿ) for n digits: up to 4ⁿ words, each joined in n steps. Memory O(n) besides the answer: the path and the call stack are n deep.',
    'Время O(n × 4ⁿ) для n цифр: до 4ⁿ слов, каждое склеивается за n шагов. Память O(n) помимо ответа: путь и стек вызовов глубиной n.',
  ),
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/letter-combinations-of-a-phone-number.ts') },
  code: [
    'LETTERS = {"2": "abc", "3": "def", "4": "ghi",',
    '           "5": "jkl", "6": "mno", "7": "pqrs",',
    '           "8": "tuv", "9": "wxyz"}',
    '',
    'function letterCombinations(digits):',
    '    if digits is empty: return []',
    '    path = []',
    '    results = []',
    '    pickLetter(digits, 0, path, results)',
    '    return results',
    '',
    'function pickLetter(digits, i, path, results):',
    '    if i == len(digits):',
    '        results.add(join(path))',
    '        return',
    '    for letter in LETTERS[digits[i]]:',
    '        path.add(letter)',
    '        pickLetter(digits, i + 1, path, results)',
    '        path.removeLast()',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('on the way here; letter in the path', 'по пути сюда; буква в пути')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('saved word', 'сохранённое слово')],
    ['out', T('finished or just removed', 'завершено или только что убрано')],
  ],
  frames,
  render,
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got = shown.slice(1, -1).split(', ').filter(Boolean);
    // Brute force: every word, digit by digit, as a product of the letter lists.
    const want = [...DIGITS].reduce<string[]>((words, _, k) => words.flatMap((w) => letters(k).map((ch) => w + ch)), ['']);
    return got.length === want.length && [...got].sort().join() === [...want].sort().join() ? { ok: true } : { ok: false, msg: `results ${shown}` };
  },
};

export default walkthrough;
