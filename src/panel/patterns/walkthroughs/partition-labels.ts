// 763. Partition Labels, on our own example: the card's running reach over letters. end is the farthest last
// occurrence of any letter in the current part; the arc goes from i to the last time its letter appears. At i = 2 the
// "b" pushes end from 3 to 5, and the part is cut only where i catches up with end.
import { T, W, array, edge, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const S = 'cabcdbefegfh';
const N = S.length;
const LETTERS = [...S];
const lastOf = (ch: string): number => S.lastIndexOf(ch);
const CW = 24;
const GAP = 4;
const Y = 56;
const X0 = (W - (N * CW + (N - 1) * GAP)) / 2;

type View = {
  states: CellState[];
  ptrs: [number | null, string][];
  arc: [number, number] | null;
  // The index after which each cut so far is made.
  cuts: number[];
  sizes: [number, CellState][];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let sizes: number[] | null = null;
  let start: number | null = null;
  let end: number | null = null;
  let i: number | null = null;
  const cuts: number[] = [];
  let fresh = false;
  let over = false;
  const vars = (): [string, string][] => [
    ['sizes', show(sizes)],
    ['start', show(start)],
    ['end', show(end)],
    ['i', show(i)],
  ];
  const push = (line: number, en: string, ru: string, arc: [number, number] | null = null): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states: LETTERS.map((_, k): CellState => {
          if (over || (start !== null && k < start)) return 'done';
          if (k === i) return 'cur';
          if (start !== null && end !== null && i !== null && k >= start && k <= end) return 'fr';
          return 'new';
        }),
        ptrs: over || i === null ? [] : [[i, 'i'], [end, 'end']],
        arc,
        cuts: [...cuts],
        sizes: (sizes ?? []).map((z, k, all): [number, CellState] => [z, fresh && k === all.length - 1 ? 'cur' : 'done']),
      },
    });
  };

  push(
    1,
    `The last index of each letter: ${[...new Set(LETTERS)].map((ch) => `${ch} ${lastOf(ch)}`).join(', ')}`,
    `Последний индекс каждой буквы: ${[...new Set(LETTERS)].map((ch) => `${ch} ${lastOf(ch)}`).join(', ')}`,
  );
  sizes = [];
  push(2, 'No parts yet', 'Частей пока нет');
  start = 0;
  push(3, 'The first part starts at 0', 'Первая часть начинается с 0');
  end = 0;
  push(4, 'end = 0: so far the part may end right away', 'end = 0: пока часть может кончиться сразу');
  for (let k = 0; k < N; k++) {
    i = k;
    fresh = false;
    const ch = S[k] ?? '';
    push(5, `i = ${k}, letter "${ch}"`, `i = ${k}, буква «${ch}»`);
    const to = lastOf(ch);
    const old = end;
    end = Math.max(end, to);
    const arc: [number, number] | null = to > k ? [k, to] : null;
    if (to === k && to > old)
      push(6, `"${ch}" never appears again: end = ${end}`, `«${ch}» больше не встречается: end = ${end}`);
    else if (to > old)
      push(
        6,
        k === start
          ? `"${ch}" appears again at ${to}, so this part reaches at least ${to}: end = ${end}`
          : `"${ch}" appears again at ${to}, past ${old}: the part cannot end at ${old} any more, end = ${end}`,
        k === start
          ? `«${ch}» встречается ещё на ${to}, значит, часть дойдёт хотя бы до ${to}: end = ${end}`
          : `«${ch}» встречается ещё на ${to}, дальше ${old}: на ${old} часть уже не кончится, end = ${end}`,
        arc,
      );
    else
      push(
        6,
        to === k ? `This is the last "${ch}": end stays ${end}` : `The last "${ch}" is at ${to}, not past ${end}: end stays ${end}`,
        to === k ? `Это последняя «${ch}»: end остаётся ${end}` : `Последняя «${ch}» на ${to}, не дальше ${end}: end остаётся ${end}`,
        arc,
      );
    if (k !== end) {
      push(7, `${k} < end = ${end}: the part goes on`, `${k} < end = ${end}: часть продолжается`);
      continue;
    }
    push(
      7,
      `i = end = ${k}: no letter of ${start}..${k} appears after ${k}, cut here`,
      `i = end = ${k}: ни одна буква из ${start}..${k} не встречается после ${k}, режем здесь`,
    );
    const size = end - start + 1;
    sizes.push(size);
    cuts.push(k);
    fresh = true;
    push(8, `The part ${start}..${end} has ${size} ${size === 1 ? 'letter' : 'letters'}: sizes = ${show(sizes)}`, `В части ${start}..${end} букв: ${size}, sizes = ${show(sizes)}`);
    start = k + 1;
    push(9, k + 1 < N ? `The next part starts at ${start}` : 'Nothing is left after the cut', k + 1 < N ? `Следующая часть начинается с ${start}` : 'После разреза ничего не осталось');
  }
  i = null;
  fresh = false;
  over = true;
  push(10, `Return ${show(sizes)}`, `Возвращаем ${show(sizes)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'partition-labels',
  pattern: 'greedy',
  titleRu: 'Разбиение строки на части',
  hook: T('Stretch the part to the last occurrence of each of its letters and cut when i reaches it: O(n).', 'Растягиваем часть до последнего вхождения каждой её буквы и режем, когда i дошёл до end, — O(n).'),
  retold: T(
    `You get a string of lowercase letters. Cut it into as many parts as you can so that each letter appears in only one part, and return the lengths of the parts in order. Our example: "${S}" — the answer is [6, 5, 1]: "cabcdb", "efegf" and "h".`,
    `Дана строка из строчных букв. Разрежьте её на как можно больше частей так, чтобы каждая буква была только в одной части, и верните длины частей по порядку. Наш пример: «${S}» — ответ [6, 5, 1]: «cabcdb», «efegf» и «h».`,
  ),
  example: T(
    `"${S}". end is the farthest place the current part must reach; the arc goes from i to the last time its letter appears.`,
    `«${S}». end — докуда текущая часть обязана дотянуться; дуга идёт от i до последнего появления его буквы.`,
  ),
  why: {
    en: [
      'A part that holds a letter has to reach that letter\'s last occurrence. So end, the farthest last occurrence of the letters seen in the part, is the shortest the part can be.',
      'When i reaches end, no letter of the part appears later, so cutting there is allowed. Cutting at the first such place leaves the most room for the parts after it, which gives the most parts.',
      'Like the reach on the card, end only grows inside a part, so one pass with one number is enough.',
    ],
    ru: [
      'Часть, в которой есть буква, должна дотянуться до её последнего появления. Поэтому end — самое дальнее последнее появление букв этой части — и есть самая короткая её длина.',
      'Когда i дошёл до end, ни одна буква части дальше не встречается, и резать здесь можно. Разрез в первом же таком месте оставляет больше всего места следующим частям, и частей выходит больше всего.',
      'Как reach на карточке, end внутри части только растёт, поэтому хватает одного прохода и одного числа.',
    ],
  },
  complexity: T(
    'Time O(n): one pass to find the last indices and one to cut. Memory O(1): the last index of at most 26 letters.',
    'Время O(n): один проход ради последних индексов и один, чтобы резать. Память O(1): последний индекс не больше чем у 26 букв.',
  ),
  code: [
    'function partitionLabels(s):',
    '    last = the last index of each letter in s',
    '    sizes = []',
    '    start = 0',
    '    end = 0',
    '    for i from 0 to len(s) - 1:',
    '        end = max(end, last[s[i]])',
    '        if i == end:',
    '            add end - start + 1 to sizes',
    '            start = i + 1',
    '    return sizes',
  ],
  legend: [
    ['new', T('not reached', 'ещё не дошли')],
    ['fr', T('must be in the current part', 'обязано войти в текущую часть')],
    ['cur', T('current index i', 'текущий индекс i')],
    ['done', T('in a finished part', 'в готовой части')],
  ],
  frames,
  render(view) {
    const a = array({ values: LETTERS, states: view.states, y: Y, w: CW, gap: GAP, h: 34, x0: X0, ptrs: view.ptrs });
    let s = a.svg;
    for (const k of view.cuts) {
      const x = a.X(k) + CW + GAP / 2;
      s += edge(x, Y - 6, x, Y + 40, 'cur');
    }
    if (view.arc) {
      const [from, to] = view.arc;
      s += edge(a.X(from) + CW / 2, Y - 22, a.X(to) + CW / 2, Y - 22, 'cur', { arrow: true, curve: -Math.min(36, 8 + 5 * (to - from)) });
    }
    s += row('sizes', view.sizes, 132, { x0: 70 });
    return svg(172, s, `"${S}"`);
  },
  check(fs) {
    // Every way to cut: the valid cuttings with the most parts.
    let best: number[] = [];
    for (let mask = 0; mask < 1 << (N - 1); mask++) {
      const parts: string[] = [];
      let cur = S[0] ?? '';
      for (let k = 1; k < N; k++) {
        if (mask & (1 << (k - 1))) {
          parts.push(cur);
          cur = '';
        }
        cur += S[k];
      }
      parts.push(cur);
      const ok = parts.every((p, a) => parts.every((q, b) => a === b || ![...p].some((ch) => q.includes(ch))));
      if (ok && parts.length > best.length) best = parts.map((p) => p.length);
    }
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'sizes')?.[1];
    return last?.line === 10 && got === show(best) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${show(best)}` };
  },
};

export default walkthrough;
