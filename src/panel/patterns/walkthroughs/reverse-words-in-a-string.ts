// 151. Reverse Words in a String, on our own example: two pointers walk from the right end, end finds where a word
// ends (stepping over spaces) and start finds where it begins; each word goes into the answer as soon as it is found.
import { T, array, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

// A space at the start, two between the words and one at the end: every kind of extra space the problem allows.
const S = ' red  fox ';
const CHARS = [...S];

// A space would be an empty cell; the open box keeps it visible.
const shown = (c: string): string => (c === ' ' ? '␣' : c);
const en = (c: string): string => `"${shown(c)}"`;
const ru = (c: string): string => `«${shown(c)}»`;
const quoted = (words: readonly string[]): string => `[${words.map((w) => `"${w}"`).join(', ')}]`;
// The answer the problem asks for, worked out without pointers: the brute force the run is checked against.
export const reverseWords = (s: string): string => s.trim().split(/ +/).reverse().join(' ');

type View = { states: CellState[]; ptrs: [number | null, string][]; answer: string | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const words: string[] = [];
  let end: number | null = null;
  let start: number | null = null;
  // What became of each character: a skipped space or a letter of a word already taken. Unmarked ones are not read yet.
  const marks: (CellState | undefined)[] = CHARS.map(() => undefined);
  let answer: string | null = null;
  const at = (i: number | null): string => (i === null || i < 0 ? '–' : shown(CHARS[i] ?? ''));
  const vars = (): [string, string][] => [
    ['end', end === null ? '–' : String(end)],
    ['start', start === null ? '–' : String(start)],
    ['s[end]', at(end)],
    ['words', quoted(words)],
  ];
  const view = (): View => ({
    // A word just taken turns green at once, even with end still on its last letter.
    states: CHARS.map((_, k) => {
      const mark = marks[k];
      if (mark) return mark;
      // The word being read runs from start to end; once end jumps left of start the range is empty.
      if (start !== null && end !== null && k >= start && k <= end) return 'cur';
      return k === end ? 'cur' : 'fr';
    }),
    ptrs: [
      [start, 'start'],
      [end, 'end'],
    ],
    answer,
  });
  const push = (line: number, capEn: string, capRu: string) => f.push({ line, vars: vars(), cap: T(capEn, capRu), view: view() });

  push(1, 'words starts empty: the words go here in the order the answer needs', 'words — пустой список: сюда слова попадут сразу в нужном порядке');
  end = CHARS.length - 1;
  push(2, `end starts at the last character, ${en(CHARS[end] ?? '')}`, `end — на последнем символе, ${ru(CHARS[end] ?? '')}`);
  while (end >= 0) {
    push(3, `${end} >= 0: there is still something to read`, `${end} >= 0: строка ещё не кончилась`);
    const c = CHARS[end] ?? '';
    if (c === ' ') {
      push(4, `s[${end}] is a space: no word ends here`, `s[${end}] — пробел: здесь слово не кончается`);
      marks[end] = 'out';
      end--;
      push(5, end >= 0 ? `end steps over it to ${end}` : `end steps over it to ${end}, off the left edge`, end >= 0 ? `end перешагивает его, теперь ${end}` : `end перешагивает его, теперь ${end}: левее строки`);
      continue;
    }
    push(4, `s[${end}] = ${en(c)} is a letter: a word ends here`, `s[${end}] = ${ru(c)} — буква: здесь кончается слово`);
    start = end;
    push(7, `start begins at the same place, ${end}`, `start начинает там же, на ${end}`);
    while (start > 0 && CHARS[start - 1] !== ' ') {
      const prev = CHARS[start - 1] ?? '';
      push(8, `s[${start - 1}] = ${en(prev)} is a letter of the same word`, `s[${start - 1}] = ${ru(prev)} — буква того же слова`);
      start--;
      push(9, `start moves left to ${start}`, `start сдвигается влево, теперь ${start}`);
    }
    if (start === 0) push(8, 'start = 0: nothing to the left, the word begins here', 'start = 0: левее ничего нет, слово начинается здесь');
    else push(8, `s[${start - 1}] is a space: the word begins at ${start}`, `s[${start - 1}] — пробел: слово начинается с ${start}`);
    const word = CHARS.slice(start, end + 1).join('');
    words.push(word);
    for (let k = start; k <= end; k++) marks[k] = 'done';
    push(
      10,
      words.length === 1 ? `s[${start}..${end}] = "${word}" is the last word of the string, so it comes first` : `s[${start}..${end}] = "${word}" goes after the words already found`,
      words.length === 1 ? `s[${start}..${end}] = «${word}» — последнее слово строки, поэтому в ответе оно первое` : `s[${start}..${end}] = «${word}» встаёт после уже найденных слов`,
    );
    end = start - 1;
    push(
      11,
      end >= 0 ? `end jumps over the word to ${end}, just left of it` : `end jumps over the word to ${end}, off the left edge`,
      end >= 0 ? `end перепрыгивает слово, теперь ${end}, сразу левее него` : `end перепрыгивает слово, теперь ${end}: левее строки`,
    );
  }
  push(3, `${end} >= 0 is false: the whole string is read`, `${end} >= 0 неверно: строка прочитана целиком`);
  answer = words.join(' ');
  push(12, `One space between the words: return "${answer}"`, `Между словами по одному пробелу: возвращаем «${answer}»`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'reverse-words-in-a-string',
  pattern: 'two-pointers',
  titleRu: 'Обратный порядок слов в строке',
  hook: T('Two pointers walk from the right end, so the words come out already in reverse order: O(n).', 'Два указателя идут с правого конца, и слова сразу выходят в обратном порядке, O(n).'),
  // end and start both walk left from the right end; no run on the card goes that way.
  label: T('From the right end', 'Справа налево'),
  retold: T(
    `You get a string of words separated by spaces. Return the same words in reverse order, with exactly one space between them and none at the start or the end — even if the string has extra spaces there or between the words. Our example: "␣red␣␣fox␣", where ␣ is a space — the answer is "fox red".`,
    `Дана строка из слов, разделённых пробелами. Нужно вернуть те же слова в обратном порядке: между словами ровно один пробел, в начале и в конце — ни одного, даже если в строке там или между словами лишние пробелы. Наш пример: «␣red␣␣fox␣», где ␣ — пробел, ответ — «fox red».`,
  ),
  example: T(
    `"␣red␣␣fox␣" (␣ is a space). Both pointers walk from the right end: end steps over spaces to the end of a word, start finds where that word begins.`,
    `«␣red␣␣fox␣» (␣ — пробел). Оба указателя идут с правого конца: end перешагивает пробелы до конца слова, start находит, где это слово начинается.`,
  ),
  why: {
    en: [
      'Reading from the end, the first word found is the last word of the string. So the words come out already in the order the answer needs, and nothing has to be reversed afterwards.',
      'Spaces never go into the answer: end steps over them, and only whole words are taken. The single spaces come from joining the words, so extra spaces at the start, at the end and between the words disappear by themselves.',
      'After a word, end jumps straight to the left of it, so no character is read twice.',
    ],
    ru: [
      'Если читать с конца, первым найдётся последнее слово строки. Значит, слова сразу идут в том порядке, который нужен в ответе, и потом ничего разворачивать не нужно.',
      'Пробелы в ответ не попадают: end их перешагивает, а берём только целые слова. Одиночные пробелы появляются, когда склеиваем слова, поэтому лишние пробелы в начале, в конце и между словами пропадают сами.',
      'После слова end сразу прыгает левее него, поэтому ни один символ не читается дважды.',
    ],
  },
  complexity: T(
    'Time O(n): both pointers only move left, end passes the spaces and start the letters, so each character is passed once. Memory O(n): the list of words and the answer hold up to n characters.',
    'Время O(n): оба указателя идут только влево, end проходит пробелы, а start — буквы, поэтому каждый символ проходится один раз. Память O(n): список слов и ответ занимают до n символов.',
  ),
  code: [
    'function reverseWords(s):',
    '    words = []',
    '    end = len(s) - 1',
    '    while end >= 0:',
    '        if s[end] == " ":',
    '            end = end - 1',
    '        else:',
    '            start = end',
    '            while start > 0 and s[start - 1] != " ":',
    '                start = start - 1',
    '            words.add(s[start..end])',
    '            end = start - 1',
    '    return join(words, " ")',
  ],
  legend: [
    ['fr', T('not read yet', 'ещё не прочитаны')],
    ['cur', T('being read', 'читаем сейчас')],
    ['done', T('word taken', 'слово взято')],
    ['out', T('space skipped', 'пробел пропущен')],
  ],
  frames,
  render(view) {
    const a = array({ values: CHARS.map(shown), states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg, S.trim());
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last || last.line !== 12) return { ok: false, msg: 'the run does not end on return' };
    const want = reverseWords(S);
    const got = last.view.answer;
    return got === want ? { ok: true } : { ok: false, msg: `returned "${got}", brute force "${want}"` };
  },
};

export default walkthrough;
