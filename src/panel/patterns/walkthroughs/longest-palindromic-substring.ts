// 5. Longest Palindromic Substring, on our own example: from every centre, a letter or the gap between two letters,
// two pointers walk outwards while the letters match. The longest piece found so far is kept as start..end.
import { T, array, pointer, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const S = 'xabbay';
const CHARS = [...S];
const N = CHARS.length;
const CENTERS = 2 * N - 1;

const en = (c: string): string => `"${c}"`;
const ru = (c: string): string => `«${c}»`;
const piece = (from: number, to: number): string => CHARS.slice(from, to + 1).join('');
const lettersEn = (n: number): string => `${n} ${n === 1 ? 'letter' : 'letters'}`;
// Russian plurals: 1 буква, 2–4 буквы, 0 and 5+ букв; enough for a string this short.
const lettersRu = (n: number): string => `${n} ${n === 1 ? 'буква' : n >= 2 && n <= 4 ? 'буквы' : 'букв'}`;

type View = {
  // The centre being grown, as in the pseudocode: even is a letter (center / 2), odd is the gap after letter floor(center / 2).
  center: number | null;
  // The pointers drawn for this centre. The variables keep the last centre's values until they are set again,
  // so the drawing hides them from the step a new centre is picked.
  left: number | null;
  right: number | null;
  start: number;
  end: number;
  // The run has returned s[start .. end].
  done: boolean;
};

// Where a centre sits, in words: on a letter or between two letters.
const where = (c: number): [string, string] => {
  const i = Math.floor(c / 2);
  return c % 2 === 0
    ? [`on the letter s[${i}] = ${en(CHARS[i] ?? '')}`, `на букве s[${i}] = ${ru(CHARS[i] ?? '')}`]
    : [`between s[${i}] and s[${i + 1}]`, `между s[${i}] и s[${i + 1}]`];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let center: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  let start = 0;
  let end = 0;
  let done = false;
  // Pointers on the drawing, see View.
  let drawLeft: number | null = null;
  let drawRight: number | null = null;
  const show = (v: number | null): string => (v === null ? '–' : String(v));
  const vars = (): [string, string][] => [
    ['center', show(center)],
    ['left', show(left)],
    ['right', show(right)],
    ['start', String(start)],
    ['end', String(end)],
  ];
  const push = (line: number, capEn: string, capRu: string) =>
    f.push({ line, vars: vars(), cap: T(capEn, capRu), view: { center, left: drawLeft, right: drawRight, start, end, done } });

  push(1, `Any single letter is a palindrome: the best so far is s[0 .. 0] = ${en(piece(0, 0))}`, `Любая одна буква — палиндром: пока лучший кусок s[0 .. 0] = ${ru(piece(0, 0))}`);
  for (let c = 0; c < CENTERS; c++) {
    center = c;
    drawLeft = null;
    drawRight = null;
    const [wEn, wRu] = where(c);
    if (c === 0)
      push(
        2,
        `${N} letters and ${N - 1} gaps between them: ${CENTERS} centres. Centre 0 is ${wEn}`,
        `${N} букв и ${N - 1} промежутков между ними: ${CENTERS} центров. Центр 0 — ${wRu}`,
      );
    else push(2, `Next centre, ${c}: ${wEn}`, `Следующий центр, ${c}: ${wRu}`);
    let l = Math.floor(c / 2);
    left = l;
    drawLeft = l;
    push(3, `left = ${c} / 2, rounded down: ${l}`, `left = ${c} / 2 с округлением вниз: ${l}`);
    let r = l + (c % 2);
    right = r;
    drawRight = r;
    if (c % 2 === 0)
      push(4, `${c} is even: right = left = ${r}, both pointers on one letter`, `${c} — чётное: right = left = ${r}, оба указателя на одной букве`);
    else push(4, `${c} is odd: right = left + 1 = ${r}, the centre is the gap between them`, `${c} — нечётное: right = left + 1 = ${r}, центр — промежуток между ними`);
    for (;;) {
      if (l < 0) {
        push(5, `left = ${l} is past the start of the string: stop`, `left = ${l} — за началом строки: стоп`);
        break;
      }
      if (r >= N) {
        push(5, `right = ${r} is past the end of the string: stop`, `right = ${r} — за концом строки: стоп`);
        break;
      }
      push(5, `left = ${l} and right = ${r} are both inside the string`, `left = ${l} и right = ${r} — оба внутри строки`);
      const a = CHARS[l] ?? '';
      const b = CHARS[r] ?? '';
      if (a !== b) {
        push(6, `s[${l}] = ${en(a)} and s[${r}] = ${en(b)} differ: break`, `s[${l}] = ${ru(a)} и s[${r}] = ${ru(b)} разные: break`);
        break;
      }
      if (l === r) push(6, `One letter, ${en(a)}, matches itself`, `Одна буква, ${ru(a)}, совпадает сама с собой`);
      else
        push(
          6,
          `s[${l}] = s[${r}] = ${en(a)}: ${en(piece(l, r))} is a palindrome`,
          `s[${l}] = s[${r}] = ${ru(a)}: ${ru(piece(l, r))} — палиндром`,
        );
      l--;
      r++;
      left = l;
      right = r;
      drawLeft = l;
      drawRight = r;
      push(7, `Both step outwards: left = ${l}, right = ${r}`, `Оба шагают наружу: left = ${l}, right = ${r}`);
    }
    const len = r - l - 1;
    const best = end - start + 1;
    const found = len === 0 ? ['no palindrome here', 'палиндрома нет'] : [en(piece(l + 1, r - 1)), ru(piece(l + 1, r - 1))];
    if (len > best) {
      push(8, `${found[0]}: ${lettersEn(len)}, longer than the best, ${best}`, `${found[1]}: ${lettersRu(len)}, длиннее лучшего, ${best}`);
      start = l + 1;
      end = r - 1;
      push(9, `New best: s[${start} .. ${end}] = ${en(piece(start, end))}`, `Новый лучший: s[${start} .. ${end}] = ${ru(piece(start, end))}`);
    } else
      push(
        8,
        `${found[0]}: ${lettersEn(len)}, not longer than the best, ${best}`,
        `${found[1]}: ${lettersRu(len)}, не длиннее лучшего, ${best}`,
      );
  }
  drawLeft = null;
  drawRight = null;
  done = true;
  push(10, `Every centre is tried: return s[${start} .. ${end}] = ${en(piece(start, end))}`, `Все центры проверены: возвращаем s[${start} .. ${end}] = ${ru(piece(start, end))}`);
  return f;
}

// Rows of the drawing, top to bottom: the centre mark, the letters, the pointers under them, the best piece.
const CELLS_Y = 48;
const CELL_H = 40;
const BEST_Y = 132;

const walkthrough: Walkthrough<View> = {
  slug: 'longest-palindromic-substring',
  pattern: 'two-pointers',
  titleRu: 'Самая длинная подстрока-палиндром',
  hook: T('Expand two pointers outwards from each of the 2n - 1 centres while the letters match: O(n²).', 'Из каждого из 2n - 1 центров раздвигаем два указателя, пока буквы совпадают, — O(n²).'),
  label: T('From the centre outwards', 'Из центра наружу'),
  retold: T(
    `You get a string. Find its longest piece of consecutive characters that reads the same left to right and right to left. Our example: "${S}" — the answer is "abba".`,
    `Дана строка. Нужно найти в ней самый длинный кусок из идущих подряд символов, который читается одинаково слева направо и справа налево. Наш пример: «${S}» — ответ «abba».`,
  ),
  example: T(
    `"${S}". From each of the ${CENTERS} centres — ${N} letters and ${N - 1} gaps between them — the pointers walk outwards while the letters match.`,
    `«${S}». Из каждого из ${CENTERS} центров — ${N} букв и ${N - 1} промежутков между ними — указатели расходятся наружу, пока буквы совпадают.`,
  ),
  why: {
    en: [
      'A palindrome is mirrored around its middle. So start from the middle and step outwards while the two letters at the ends match.',
      `The middle is a letter when the length is odd ("aba") and the gap between two letters when it is even ("abba"). A string of n letters has n letters and n − 1 gaps: 2n − 1 centres. Trying every one of them misses no palindrome.`,
      'Growing stops at the first pair that differs: any longer piece around this centre holds that pair too, so it is not a palindrome either.',
    ],
    ru: [
      'Палиндром зеркален относительно своей середины. Значит, начинаем с середины и шагаем наружу, пока две буквы по краям совпадают.',
      'Середина — это буква, когда длина нечётная («aba»), и промежуток между двумя буквами, когда чётная («abba»). В строке из n букв n букв и n − 1 промежутков: 2n − 1 центров. Перебрав их все, не пропустим ни одного палиндрома.',
      'Рост останавливается на первой несовпавшей паре: любой кусок длиннее вокруг этого центра тоже содержит эту пару, значит, и он не палиндром.',
    ],
  },
  complexity: T(
    'Time O(n²): 2n − 1 centres, and from each the pointers take at most n / 2 steps. Memory O(1) besides the answer itself: only start and end are kept, and the piece is cut out once at the end. Manacher’s algorithm finds it in O(n), but interviews rarely expect it.',
    'Время O(n²): 2n − 1 центров, и из каждого указатели делают не больше n / 2 шагов. Память O(1), не считая самого ответа: храним только start и end, а кусок вырезаем один раз в конце. Алгоритм Манакера находит ответ за O(n), но на собеседовании его ждут редко.',
  ),
  code: [
    'function longestPalindrome(s):',
    '    start = 0; end = 0  // best: s[start .. end]',
    '    for center from 0 to 2 * len(s) - 2:',
    '        left = floor(center / 2)',
    '        right = left + center mod 2  // odd: a gap',
    '        while left >= 0 and right < len(s):',
    '            if s[left] != s[right]: break',
    '            left = left - 1; right = right + 1',
    '        if right - left - 1 > end - start + 1:',
    '            start = left + 1; end = right - 1',
    '    return s[start .. end]',
  ],
  legend: [
    ['cur', T('under a pointer', 'под указателем')],
    ['fr', T('palindrome around the centre', 'палиндром вокруг центра')],
    ['done', T('longest so far', 'самый длинный пока')],
  ],
  frames,
  render(view, lang) {
    const { center, left, right, start, end, done } = view;
    const states: CellState[] = CHARS.map((_, k) => {
      if (done) return k >= start && k <= end ? 'done' : 'new';
      if (k === left || k === right) return 'cur';
      if (left !== null && right !== null && k > left && k < right) return 'fr';
      return 'new';
    });
    const inside = (i: number | null): boolean => i !== null && i >= 0 && i < N;
    const a = array({
      values: CHARS,
      states,
      y: CELLS_Y,
      h: CELL_H,
      ptrs: [
        [inside(left) ? left : null, 'left'],
        [inside(right) ? right : null, 'right'],
      ],
    });
    let s = '';
    // The centre: a mark above its letter, or above the gap with a line down between the two letters.
    if (center !== null && !done) {
      const i = Math.floor(center / 2);
      const between = center % 2 === 1;
      const x = between ? a.X(i) + a.w + (a.X(i + 1) - a.X(i) - a.w) / 2 : a.X(i) + a.w / 2;
      s += text(x, 8, 'center', 'th sm');
      s += `<path class="mk-cur" d="M${x} 27 l-6 -9 h12z"/>`;
      if (between) s += `<line class="ed-cur" x1="${x}" y1="27" x2="${x}" y2="${CELLS_Y + CELL_H + 4}"/>`;
    }
    s += a.svg;
    // A pointer that stepped off the string stays in sight just past its end, with its index.
    for (const [i, name] of [
      [left, 'left'],
      [right, 'right'],
    ] as const) {
      if (i === null || inside(i)) continue;
      const x = a.X(i) + a.w / 2;
      s += text(x, CELLS_Y - 12, i, 'ts') + pointer(x, CELLS_Y + CELL_H + 6, name);
    }
    s += row(
      lang === 'ru' ? 'лучший' : 'best',
      CHARS.slice(start, end + 1).map((c): [string, CellState] => [c, 'done']),
      BEST_Y,
      { sub: `s[${start} .. ${end}]` },
    );
    return svg(BEST_Y + 38, s, S);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last || last.line !== 10) return { ok: false, msg: 'the run does not end on its return' };
    const got = piece(last.view.start, last.view.end);
    let want = '';
    for (let i = 0; i < N; i++)
      for (let j = i; j < N; j++) {
        const sub = piece(i, j);
        if (sub.length > want.length && sub === [...sub].reverse().join('')) want = sub;
      }
    return got === want ? { ok: true } : { ok: false, msg: `returned "${got}", brute force "${want}"` };
  },
};

export default walkthrough;
