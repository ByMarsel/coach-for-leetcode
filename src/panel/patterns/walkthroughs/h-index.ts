// 274. H-Index, on our own example: search the answer h from 0 to the number of papers, the citations left unsorted.
// h = 4 fails because only three papers have at least 4 citations, so the last h that works is 3.
import { T, W, array, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const CITES = [6, 0, 3, 11, 1, 5];
const N = CITES.length;
const HS = Array.from({ length: N + 1 }, (_, k) => k);

type Ptr = [number | null, string];
// counted: the h whose papers are marked in the citations row, or none.
type View = { states: CellState[]; ptrs: Ptr[]; counted: number | null; count: number | null };

const papersEn = (n: number): string => `${n} ${n === 1 ? 'paper' : 'papers'}`;
const papersRu = (n: number): string => `${n} ${n === 1 ? 'статья' : n >= 2 && n <= 4 ? 'статьи' : 'статей'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let count: number | null = null;
  let done = false;
  // The papers are marked from the step that counts them until the next mid is picked.
  let marked = false;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
    ['count', show(count)],
  ];
  const inRange = (h: number): boolean => lo !== null && hi !== null && h >= lo && h <= hi;
  const view = (): View => ({
    states: HS.map((h): CellState => {
      if (done) return h === lo ? 'done' : 'out';
      if (lo !== null && hi !== null && !inRange(h)) return 'out';
      return h === mid ? 'cur' : 'fr';
    }),
    ptrs: done ? [[lo, 'lo, hi']] : [[lo, 'lo'], ...(mid !== null && inRange(mid) ? [[mid, 'mid'] as Ptr] : []), [hi, 'hi']],
    counted: marked ? mid : null,
    count: marked ? count : null,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = 0;
  push(1, 'h = 0 always works: lo = 0', 'h = 0 подходит всегда: lo = 0');
  hi = N;
  push(2, `There are ${N} papers, so h is at most ${N}: hi = ${hi}`, `Статей ${N}, значит, h не больше ${N}: hi = ${hi}`);
  while (lo < hi) {
    marked = false;
    push(3, `${lo} < ${hi}: h is one of ${lo}..${hi}`, `${lo} < ${hi}: h — одно из ${lo}..${hi}`);
    mid = Math.ceil((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}, rounded up: mid = ${mid}`, `Середина ${lo}..${hi} с округлением вверх: mid = ${mid}`);
    const m = mid;
    count = CITES.filter((c) => c >= m).length;
    marked = true;
    push(
      5,
      `Papers with at least ${mid} citations: count = ${count}`,
      `Статей, у которых цитирований не меньше ${mid}: count = ${count}`,
    );
    if (count >= mid) {
      push(6, `${count} >= ${mid}: h = ${mid} works`, `${count} >= ${mid}: h = ${mid} подходит`);
      lo = mid;
      push(7, `So does every smaller h: keep ${mid}, lo = ${lo}`, `Как и любое меньшее h: ${mid} оставляем, lo = ${lo}`);
    } else {
      push(
        6,
        `${count} < ${mid}: h = ${mid} needs ${papersEn(mid)} with at least ${mid} citations, there are only ${count}`,
        `${count} < ${mid}: для h = ${mid} нужно ${papersRu(mid)}, у которых цитирований не меньше ${mid}, а их только ${count}`,
      );
      hi = mid - 1;
      push(9, `Every bigger h fails too: hi = ${hi}`, `Любое большее h тоже не подходит: hi = ${hi}`);
    }
  }
  marked = false;
  push(3, `lo = hi = ${lo}: one value left`, `lo = hi = ${lo}: осталось одно значение`);
  done = true;
  push(10, `The largest h that works is ${lo}: return ${lo}`, `Наибольшее подходящее h — ${lo}: возвращаем ${lo}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'h-index',
  pattern: 'binary-search',
  titleRu: 'Индекс Хирша',
  hook: T('Binary search over the answer h, counting papers with at least mid citations: O(n log n).', 'Бинарный поиск по ответу h: считаем статьи, у которых не меньше mid цитирований, O(n log n).'),
  retold: T(
    `You get the citation counts of a researcher's papers. Their h-index is the largest h such that h of the papers have at least h citations each. Find it. Our example: [${CITES.join(', ')}] — the answer is 3: four papers have at least 3 citations, but only three have at least 4.`,
    `Даны числа цитирований статей одного учёного. Его индекс Хирша — наибольшее h, при котором у h статей не меньше h цитирований у каждой. Нужно его найти. Наш пример: [${CITES.join(', ')}] — ответ 3: у четырёх статей не меньше 3 цитирований, а не меньше 4 — только у трёх.`,
  ),
  example: T(
    `Citations [${CITES.join(', ')}], not sorted. The top row is the possible h, 0..${N}; below, the papers counted for h = mid.`,
    `Цитирования [${CITES.join(', ')}], не отсортированы. Верхний ряд — возможные h, 0..${N}; ниже — статьи, которые считаем для h = mid.`,
  ),
  why: {
    en: [
      'If h papers have at least h citations each, every smaller h works too. So over h = 0, 1, 2, … the checks go yes, …, yes, no, …, no, and the answer is the last yes.',
      'The search runs over the answer h, not over the array, so the citations need no sorting: each check just counts the papers with at least mid citations.',
      'lo = mid keeps an h that works, so mid is rounded up. Rounded down, with lo = 3 and hi = 4 it would be 3 again, and the range would never shrink.',
    ],
    ru: [
      'Если у h статей не меньше h цитирований у каждой, то подходит и любое меньшее h. Поэтому по h = 0, 1, 2, … проверки идут «да, …, да, нет, …, нет», а ответ — последнее «да».',
      'Поиск идёт по ответу h, а не по массиву, поэтому цитирования сортировать не нужно: каждая проверка просто считает статьи, у которых не меньше mid цитирований.',
      'lo = mid оставляет подходящее h, поэтому mid округляем вверх. С округлением вниз при lo = 3 и hi = 4 снова вышло бы 3, и диапазон перестал бы сужаться.',
    ],
  },
  complexity: T(
    'Time O(n log n): about log n values of h are tried, and each count walks over all n papers. Memory O(1). Counting the papers per citation number gives O(n), but this run shows the pattern.',
    'Время O(n log n): пробуем около log n значений h, и каждый подсчёт проходит по всем n статьям. Память O(1). Подсчёт статей по числу цитирований даёт O(n), но здесь показан паттерн.',
  ),
  code: [
    'function hIndex(citations):',
    '    lo = 0',
    '    hi = len(citations)  // h <= the number of papers',
    '    while lo < hi:',
    '        mid = ceil((lo + hi) / 2)  // round up',
    '        count = papers with at least mid citations',
    '        if count >= mid:',
    '            lo = mid  // h = mid works: keep it',
    '        else:',
    '            hi = mid - 1',
    '    return lo',
  ],
  legend: [
    ['fr', T('h still possible', 'h ещё возможно')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['alt', T(`a paper with at least mid citations`, 'статья, у которой не меньше mid цитирований')],
    ['out', T('ruled out', 'отброшено')],
    ['done', T('the h-index', 'индекс Хирша')],
  ],
  frames,
  render(view, lang) {
    let s = text(W / 2, 12, lang === 'ru' ? 'возможные h' : 'possible h', 'ts');
    s += array({ values: HS, states: view.states, ptrs: view.ptrs, y: 26, h: 34, index: false }).svg;
    s += row(
      lang === 'ru' ? 'цитирования' : 'citations',
      CITES.map((c): [number, CellState] => [c, view.counted !== null && c >= view.counted ? 'alt' : 'new']),
      104,
      { w: 34 },
    );
    s += text(8, 160, 'count', 'th', 'start');
    s +=
      view.count === null || view.counted === null
        ? text(104, 160, '—', 'ts', 'start')
        : text(104, 160, `${view.count} ${view.count >= view.counted ? '≥' : '<'} mid = ${view.counted}`, 'th', 'start');
    return svg(178, s, `[${CITES.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'lo')?.[1]);
    let want = 0;
    for (let h = 0; h <= N; h++) if (CITES.filter((c) => c >= h).length >= h) want = h;
    return last?.line === 10 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, trying every h finds ${want}` };
  },
};

export default walkthrough;
