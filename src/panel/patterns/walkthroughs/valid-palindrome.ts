// 125. Valid Palindrome, on our own example: two pointers walk in from both ends and step over punctuation.
import { T, array, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const S = 'Taco, cat!';
const CHARS = [...S];

const isLetterOrDigit = (c: string): boolean => /^[a-z0-9]$/i.test(c);
// A space would be an empty cell; the open box keeps it visible.
const shown = (c: string): string => (c === ' ' ? '␣' : c);
const en = (c: string): string => `"${shown(c)}"`;
const ru = (c: string): string => `«${shown(c)}»`;

type View = { states: CellState[]; ptrs: [number | null, string][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let left: number | null = null;
  let right: number | null = null;
  // What became of each character: skipped, or matched with its partner. Unmarked ones are not checked yet.
  const marks: (CellState | undefined)[] = CHARS.map(() => undefined);
  let answer: boolean | null = null;
  const at = (i: number | null): string | null => (i === null ? null : shown(CHARS[i] ?? ''));
  const vars = (): [string, string][] => [
    ['left', show(left)],
    ['right', show(right)],
    ['s[left]', show(at(left))],
    ['s[right]', show(at(right))],
  ];
  const view = (): View => ({
    states: CHARS.map((_, k) => {
      if (k === left || k === right) return answer === true ? 'done' : 'cur';
      return marks[k] ?? 'fr';
    }),
    ptrs: [
      [left, 'left'],
      [right, 'right'],
    ],
  });
  const push = (line: number, capEn: string, capRu: string) => f.push({ line, vars: vars(), cap: T(capEn, capRu), view: view() });

  left = 0;
  push(1, `left starts at the first character, ${en(CHARS[left] ?? '')}`, `left — на первом символе, ${ru(CHARS[left] ?? '')}`);
  right = CHARS.length - 1;
  push(2, `right starts at the last one, ${en(CHARS[right] ?? '')}`, `right — на последнем, ${ru(CHARS[right] ?? '')}`);
  while (left < right) {
    push(3, `${left} < ${right}: the pointers have not met`, `${left} < ${right}: указатели ещё не встретились`);
    const a = CHARS[left] ?? '';
    const b = CHARS[right] ?? '';
    if (!isLetterOrDigit(a)) {
      push(4, `s[${left}] = ${en(a)} is not a letter or a digit`, `s[${left}] = ${ru(a)} — не буква и не цифра`);
      marks[left] = 'out';
      left++;
      push(5, `left steps over it to ${left}`, `left перешагивает его, теперь ${left}`);
      continue;
    }
    push(4, `s[${left}] = ${en(a)} is a letter: left stays`, `s[${left}] = ${ru(a)} — буква: left стоит`);
    if (!isLetterOrDigit(b)) {
      push(6, `s[${right}] = ${en(b)} is not a letter or a digit`, `s[${right}] = ${ru(b)} — не буква и не цифра`);
      marks[right] = 'out';
      right--;
      push(7, `right steps over it to ${right}`, `right перешагивает его, теперь ${right}`);
      continue;
    }
    push(6, `s[${right}] = ${en(b)} is a letter too: right stays`, `s[${right}] = ${ru(b)} — тоже буква: right стоит`);
    if (a.toLowerCase() !== b.toLowerCase()) {
      push(8, `${en(a)} and ${en(b)} differ`, `${ru(a)} и ${ru(b)} разные`);
      answer = false;
      push(9, 'One pair differs: return false', 'Одна пара не совпала: возвращаем false');
      return f;
    }
    if (a === b) push(8, `${en(a)} and ${en(b)} are the same letter`, `${ru(a)} и ${ru(b)} — одна и та же буква`);
    else push(8, `${en(a)} and ${en(b)} are the same letter once case is ignored`, `${ru(a)} и ${ru(b)} — одна буква, если не смотреть на регистр`);
    push(10, 'So this pair matches', 'Значит, эта пара совпала');
    marks[left] = 'done';
    marks[right] = 'done';
    left++;
    right--;
    push(11, `Both step inwards: left = ${left}, right = ${right}`, `Оба шагают внутрь: left = ${left}, right = ${right}`);
  }
  push(
    3,
    left === right ? `${left} < ${right} is false: the pointers met in the middle` : `${left} < ${right} is false: the pointers crossed`,
    left === right ? `${left} < ${right} неверно: указатели встретились в середине` : `${left} < ${right} неверно: указатели разминулись`,
  );
  answer = true;
  push(12, 'Every pair matched: return true', 'Все пары совпали: возвращаем true');
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'valid-palindrome',
  pattern: 'two-pointers',
  titleRu: 'Проверка палиндрома',
  hook: T('Two pointers walk in from both ends, skip non-alphanumerics and compare in lower case: O(n).', 'Два указателя идут с концов, пропускают не буквы и не цифры и сравнивают без регистра — O(n).'),
  retold: T(
    `You get a string. Find out whether it reads the same left to right and right to left once you keep only the letters and digits and ignore upper and lower case. Our example: "${S}" — yes, it is a palindrome.`,
    `Дана строка. Нужно понять, читается ли она одинаково слева направо и справа налево, если оставить только буквы и цифры и не различать большие и маленькие буквы. Наш пример: «${S}» — да, это палиндром.`,
  ),
  example: T(
    `"${S}". The pointers walk in from both ends and step over anything that is not a letter or a digit.`,
    `«${S}». Указатели идут с двух концов навстречу и пропускают всё, что не буква и не цифра.`,
  ),
  why: {
    en: [
      'A palindrome means the first character equals the last, the second equals the one before last, and so on. So compare from both ends.',
      'Punctuation and spaces take no part in the comparison: a pointer simply steps over them.',
      'The first pair that differs means "no". Once the pointers meet, every pair has matched: "yes".',
    ],
    ru: [
      'Палиндром — это когда первый символ равен последнему, второй — предпоследнему и так далее. Значит, сравниваем с двух концов.',
      'Знаки и пробелы в сравнении не участвуют: указатель просто перешагивает их.',
      'Первая же несовпавшая пара — ответ «нет». Указатели встретились — ответ «да».',
    ],
  },
  complexity: T(
    'Time O(n): each pointer crosses the string at most once. Memory O(1): no cleaned-up copy of the string is made.',
    'Время O(n): каждый указатель проходит строку не больше одного раза. Память O(1): копию строки не делаем.',
  ),
  code: [
    'function isPalindrome(s):',
    '    left = 0',
    '    right = len(s) - 1',
    '    while left < right:',
    '        if not isLetterOrDigit(s[left]):',
    '            left = left + 1',
    '        else if not isLetterOrDigit(s[right]):',
    '            right = right - 1',
    '        else if lower(s[left]) != lower(s[right]):',
    '            return false',
    '        else:',
    '            left = left + 1; right = right - 1',
    '    return true',
  ],
  legend: [
    ['fr', T('not checked yet', 'ещё не проверены')],
    ['cur', T('under a pointer', 'под указателем')],
    ['done', T('matched', 'совпали')],
    ['out', T('skipped', 'пропущены')],
  ],
  frames,
  render(view) {
    const a = array({ values: CHARS.map(shown), states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg, S);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 12 ? true : last.line === 9 ? false : null;
    const kept = CHARS.filter(isLetterOrDigit).map((c) => c.toLowerCase());
    const want = kept.join('') === [...kept].reverse().join('');
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
