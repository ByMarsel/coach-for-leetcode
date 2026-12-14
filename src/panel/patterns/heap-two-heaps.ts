import { T, W, svg, text, cell, array, row, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

// low and high are kept sorted here; a real heap only promises its top, which is all the run reads.
type View = { stream: CellState[]; at: number | null; low: number[]; high: number[]; moved: number | null; medians: number[] };

const STREAM = [6, 2, 9, 4, 7, 1];
const CW = 34;
const GAP = 6;
const MID = W / 2;
const HEAP_Y = 116;
const MED_Y = 168;
const fmt = (x: number): string => String(Math.round(x * 10) / 10);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let low: number[] | null = null; // ascending, so its max is last
  let high: number[] | null = null; // ascending, so its min is first
  let medians: number[] | null = null;
  let x: number | null = null;
  let at: number | null = null;
  let moved: number | null = null;
  // Shown with the top first, as a heap hands them out.
  const vars = (): [string, string][] => [
    ['x', show(x)],
    ['low', show(low && [...low].reverse())],
    ['high', show(high)],
    ['medians', show(medians)],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        stream: STREAM.map((_, i): CellState => (at === null || i > at ? 'new' : i === at ? 'cur' : 'out')),
        at,
        low: [...(low ?? [])],
        high: [...(high ?? [])],
        moved,
        medians: [...(medians ?? [])],
      },
    });
  };
  const insert = (h: number[], v: number): void => {
    const i = h.findIndex((y) => y > v);
    h.splice(i < 0 ? h.length : i, 0, v);
  };

  low = [];
  push(1, 'low will hold the smaller half; its top is the largest of them', 'В low будет меньшая половина; наверху — наибольшее из них');
  high = [];
  push(2, 'high will hold the larger half; its top is the smallest of them', 'В high будет большая половина; наверху — наименьшее из них');
  medians = [];
  push(3, 'No medians yet', 'Медиан пока нет');
  for (const [i, v] of STREAM.entries()) {
    at = i;
    x = v;
    moved = null;
    push(4, `Next number from the stream: ${v}`, `Следующее число из потока: ${v}`);
    insert(low, v);
    moved = v;
    push(5, `Push ${v} into low`, `Кладём ${v} в low`);
    const top = low.pop() ?? NaN;
    insert(high, top);
    moved = top;
    push(
      6,
      top === v
        ? `Move the top of low, ${top}, to high: now everything in low is below everything in high`
        : `Move the top of low, ${top}, to high: ${v} stays in low, since ${top} is bigger`,
      top === v
        ? `Переносим верх low, ${top}, в high: теперь всё в low не больше всего в high`
        : `Переносим верх low, ${top}, в high: ${v} остаётся в low, ведь ${top} больше`,
    );
    if (high.length > low.length) {
      push(
        7,
        `high has ${high.length}, low has ${low.length}: high is bigger`,
        `В high ${high.length}, в low ${low.length}: high больше`,
      );
      const back = high.shift() ?? NaN;
      insert(low, back);
      moved = back;
      push(8, `Move the top of high, ${back}, back to low: the sizes differ by at most one`, `Возвращаем верх high, ${back}, в low: размеры различаются не больше чем на один`);
    } else
      push(
        7,
        `high has ${high.length}, low has ${low.length}: high is not bigger, no move`,
        `В high ${high.length}, в low ${low.length}: high не больше, ничего не переносим`,
      );
    moved = null;
    const lowTop = low.at(-1) ?? NaN;
    if (low.length > high.length) {
      push(
        9,
        `low has one more number: the middle one is its top`,
        `В low на одно число больше: среднее — его верх`,
      );
      medians.push(lowTop);
      push(10, `The median is ${lowTop}`, `Медиана — ${lowTop}`);
    } else {
      push(9, `The halves are equal: the middle is between the two tops`, `Половины равны: середина — между двумя верхами`);
      const highTop = high[0] ?? NaN;
      const m = (lowTop + highTop) / 2;
      push(11, `Even count: the median is the average of the two tops`, `Чётное количество: медиана — среднее двух верхов`);
      medians.push(m);
      push(12, `(${lowTop} + ${highTop}) / 2 = ${fmt(m)}`, `(${lowTop} + ${highTop}) / 2 = ${fmt(m)}`);
    }
  }
  at = STREAM.length;
  x = null;
  push(13, `The stream is over: return the medians ${show(medians.map(fmt))}`, `Поток закончился: возвращаем медианы ${show(medians.map(fmt))}`);
  return f;
}

const variant: Variant<View> = {
  id: 'two-heaps',
  label: T('Two heaps', 'Две кучи'),
  example: T(
    `numbers arrive one by one: ${STREAM.join(', ')}. After each one, report the median of all the numbers so far: the middle one in sorted order, or the average of the two middle ones. Answer: 6, 4, 6, 5, 6, 5.`,
    `числа приходят по одному: ${STREAM.join(', ')}. После каждого нужно сразу назвать медиану всех пришедших: число посередине, если их упорядочить, или среднее двух средних. Ответ: 6, 4, 6, 5, 6, 5.`,
  ),
  idea: T(
    'The same, but with two heaps: one holds the smaller half of the numbers, the other the bigger half. The median is always on top of one of them, so nothing is re-sorted after each new number.',
    'То же, но куч две: одна держит меньшую половину чисел, другая — большую. Медиана всегда лежит наверху одной из них, и после каждого нового числа не нужно сортировать всё заново.',
  ),
  how: {
    en: [
      'Spot it: numbers arrive over time and you keep needing the middle, or any split into a lower and an upper part.',
      'Keep two heaps: a max-heap low for the smaller half and a min-heap high for the larger half.',
      'Add each number to low, then move the top of low to high. This keeps every value in low below every value in high.',
      'If high grew bigger than low, move its top back. Now low has the same size or one more.',
      'Read the answer from the tops: the top of low for an odd count, the average of both tops for an even one.',
    ],
    ru: [
      'Как узнать: числа приходят постепенно, а середина нужна снова и снова, или вообще нужно делить числа на нижнюю и верхнюю части.',
      'Держи две кучи: макс-кучу low для меньшей половины и мин-кучу high для большей.',
      'Каждое число клади в low, потом переноси верх low в high. Так всё в low остаётся не больше всего в high.',
      'Если high стала больше low, верни её верх обратно. Теперь в low столько же чисел или на одно больше.',
      'Ответ бери с верхов: при нечётном количестве — верх low, при чётном — среднее двух верхов.',
    ],
  },
  code: [
    'function runningMedian(stream):',
    '    low = empty max-heap   // smaller half',
    '    high = empty min-heap  // larger half',
    '    medians = []',
    '    for each x in stream:',
    '        push x into low',
    '        push (pop max from low) into high',
    '        if size of high > size of low:',
    '            push (pop min from high) into low',
    '        if size of low > size of high:',
    '            add max of low to medians',
    '        else:',
    '            add mean of the two tops to medians',
    '    return medians',
  ],
  legend: [
    ['new', T('not arrived yet', 'ещё не пришло')],
    ['cur', T('x, or the number being moved', 'x или переносимое число')],
    ['fr', T('in a heap', 'в куче')],
    ['alt', T('top of a heap', 'верх кучи')],
    ['done', T('median', 'медиана')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = text(8, 12, ru ? 'поток' : 'stream', 'th', 'start');
    s += array({
      values: STREAM,
      states: view.stream,
      y: 26,
      h: 34,
      index: false,
      ptrs: view.at !== null && view.at < STREAM.length ? [[view.at, 'x']] : [],
    }).svg;
    // low grows to the left of the middle line, high to the right; their tops face each other.
    s += text(MID - 8, HEAP_Y - 12, ru ? 'low, макс-куча' : 'low, max-heap', 'ts', 'end');
    s += text(MID + 8, HEAP_Y - 12, ru ? 'high, мин-куча' : 'high, min-heap', 'ts', 'start');
    s += `<line class="ed-new" x1="${MID}" y1="${HEAP_Y - 20}" x2="${MID}" y2="${HEAP_Y + CW + 6}"/>`;
    const state = (v: number, top: boolean): CellState => (v === view.moved ? 'cur' : top ? 'alt' : 'fr');
    const n = view.low.length;
    view.low.forEach((v, i) => (s += cell(MID - 8 - (n - i) * (CW + GAP) + GAP, HEAP_Y, CW, CW, state(v, i === n - 1), v)));
    view.high.forEach((v, i) => (s += cell(MID + 8 + i * (CW + GAP), HEAP_Y, CW, CW, state(v, i === 0), v)));
    if (!n) s += text(MID - 8, HEAP_Y + CW / 2, '—', 'ts', 'end');
    if (!view.high.length) s += text(MID + 8, HEAP_Y + CW / 2, '—', 'ts', 'start');
    s += row(
      ru ? 'медианы' : 'medians',
      view.medians.map((m): [string, CellState] => [fmt(m), 'done']),
      MED_Y,
      { x0: 104, w: 34 },
    );
    return svg(MED_Y + 34, s);
  },
  check(fs) {
    const want = STREAM.map((_, i) => {
      const seen = STREAM.slice(0, i + 1).sort((a, b) => a - b);
      const k = seen.length;
      return k % 2 ? (seen[(k - 1) / 2] ?? NaN) : ((seen[k / 2 - 1] ?? NaN) + (seen[k / 2] ?? NaN)) / 2;
    });
    const got = fs.at(-1)?.vars.find(([k]) => k === 'medians')?.[1];
    return got === show(want) ? { ok: true } : { ok: false, msg: `medians ${got}, brute force ${show(want)}` };
  },
};

export default variant;
