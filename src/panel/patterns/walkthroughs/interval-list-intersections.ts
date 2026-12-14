// 986. Interval List Intersections, on our own example: two sorted lists walked together, one interval of each at a time.
// Their common part runs from the later start to the earlier end, and the interval that ends first moves on.
// B's [8, 12] meets two intervals of A, which is why only the one that ends first may move.
import { T, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { BAR, X, axis, barRow, fmt, guide, list, listOf } from './interval-lanes.ts';
import type { Bar, Interval } from './interval-lanes.ts';

const A: Interval[] = [[1, 3], [5, 9], [11, 12]];
const B: Interval[] = [[0, 2], [4, 6], [8, 12]];
const A_Y = 16;
const B_Y = 42;
const RESULT_Y = 72;
const AXIS_Y = RESULT_Y + BAR + 12;

type View = { a: Bar[]; b: Bar[]; result: Bar[]; lo: number | null; hi: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let result: Interval[] | null = null;
  let i: number | null = null;
  let j: number | null = null;
  let lo: number | null = null;
  let hi: number | null = null;
  const vars = (): [string, string][] => [
    ['result', result ? listOf(result) : '–'],
    ['i', i === null ? '–' : String(i)],
    ['j', j === null ? '–' : String(j)],
    ['lo', lo === null ? '–' : String(lo)],
    ['hi', hi === null ? '–' : String(hi)],
  ];
  const st = (k: number, at: number | null): CellState => (at === null ? 'new' : k < at ? 'out' : k === at ? 'cur' : 'new');
  // lines: show lo and hi on the axis; added: the last piece of the result was just added.
  const push = (line: number, en: string, ru: string, { lines = false, added = false } = {}) => {
    const r = result ?? [];
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        a: A.map(([s, e], k): Bar => [s, e, st(k, i)]),
        b: B.map(([s, e], k): Bar => [s, e, st(k, j)]),
        result: r.map(([s, e], k): Bar => [s, e, added && k === r.length - 1 ? 'cur' : 'done']),
        lo: lines ? lo : null,
        hi: lines ? hi : null,
      },
    });
  };

  result = [];
  push(1, 'No common parts yet', 'Общих кусков пока нет');
  i = 0;
  j = 0;
  push(2, 'Start with the first interval of each list', 'Начинаем с первого интервала каждого списка');
  while (i < A.length && j < B.length) {
    const a = A[i] ?? [0, 0];
    const b = B[j] ?? [0, 0];
    push(3, `A[${i}] = ${fmt(a)}, B[${j}] = ${fmt(b)}`, `A[${i}] = ${fmt(a)}, B[${j}] = ${fmt(b)}`);
    lo = Math.max(a[0], b[0]);
    push(4, `The later start: lo = max(${a[0]}, ${b[0]}) = ${lo}`, `Более позднее начало: lo = max(${a[0]}, ${b[0]}) = ${lo}`, { lines: true });
    hi = Math.min(a[1], b[1]);
    push(5, `The earlier end: hi = min(${a[1]}, ${b[1]}) = ${hi}`, `Более ранний конец: hi = min(${a[1]}, ${b[1]}) = ${hi}`, { lines: true });
    if (lo <= hi) {
      push(6, `${lo} ≤ ${hi}: they share [${lo}, ${hi}]`, `${lo} ≤ ${hi}: у них общий кусок [${lo}, ${hi}]`, { lines: true });
      result.push([lo, hi]);
      push(7, `Add [${lo}, ${hi}] to the result`, `Добавляем [${lo}, ${hi}] в результат`, { added: true });
    } else {
      push(
        6,
        `${lo} > ${hi}: one ends before the other starts, so they share nothing`,
        `${lo} > ${hi}: один кончается раньше, чем начинается другой, общего куска нет`,
        { lines: true },
      );
    }
    if (a[1] < b[1]) {
      push(
        8,
        `${a[1]} < ${b[1]}: A's ${fmt(a)} ends first. It cannot meet anything further in B, while ${fmt(b)} may still meet the next interval of A`,
        `${a[1]} < ${b[1]}: ${fmt(a)} из A кончается раньше. Дальше в B ему встретить нечего, а ${fmt(b)} ещё может встретить следующий интервал A`,
      );
      i += 1;
      push(9, `Move on in A: i = ${i}`, `Идём дальше по A: i = ${i}`);
    } else {
      push(
        8,
        a[1] === b[1]
          ? `${a[1]} = ${b[1]}: both end together; move on in B`
          : `${a[1]} ≥ ${b[1]}: B's ${fmt(b)} ends first and cannot meet anything further in A`,
        a[1] === b[1]
          ? `${a[1]} = ${b[1]}: оба кончаются вместе; идём дальше по B`
          : `${a[1]} ≥ ${b[1]}: ${fmt(b)} из B кончается раньше, дальше в A ему встретить нечего`,
      );
      j += 1;
      push(11, `Move on in B: j = ${j}`, `Идём дальше по B: j = ${j}`);
    }
  }
  lo = null;
  hi = null;
  push(
    3,
    i >= A.length ? `i = ${i}: A is used up, so nothing more can overlap` : `j = ${j}: B is used up, so nothing more can overlap`,
    i >= A.length ? `i = ${i}: A кончился, пересекаться больше нечему` : `j = ${j}: B кончился, пересекаться больше нечему`,
  );
  push(12, `Return ${list(result)}`, `Возвращаем ${list(result)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'interval-list-intersections',
  pattern: 'intervals',
  titleRu: 'Пересечения списков интервалов',
  hook: T('Overlap runs from the later start to the earlier end; the one that ends first moves on: O(n + m).', 'Общая часть — от позднего начала до раннего конца; дальше идёт тот, что кончился раньше, — O(n + m).'),
  label: T('Two lists', 'Два списка'),
  retold: T(
    `You get two lists of intervals. Each is sorted, and inside one list no two intervals overlap. Return every common part of an interval from the first list and an interval from the second, in order. A common part can be a single point. Our example: A = ${list(A)}, B = ${list(B)} — the answer is [1, 2], [5, 6], [8, 9], [11, 12].`,
    `Даны два списка интервалов. Каждый отсортирован, и внутри одного списка интервалы не пересекаются. Нужно вернуть по порядку все общие куски интервала из первого списка и интервала из второго. Общий кусок может быть и одной точкой. Наш пример: A = ${list(A)}, B = ${list(B)} — ответ [1, 2], [5, 6], [8, 9], [11, 12].`,
  ),
  example: T(
    `A = ${list(A)}, B = ${list(B)}. Each list is one row on the axis; the lines show lo and hi, the result is at the bottom.`,
    `A = ${list(A)}, B = ${list(B)}. Каждый список — строка на оси; линии показывают lo и hi, внизу результат.`,
  ),
  why: {
    en: [
      'Two intervals share the part from the later start, lo, to the earlier end, hi. If lo > hi, one ends before the other starts and they share nothing.',
      'The interval that ends first is done: every later interval of the other list starts after the current one ends, and that is already past this end. So it moves on, and the other one stays.',
      'The one that stays can meet more: B’s [8, 12] shares [8, 9] with [5, 9] and then [11, 12] with [11, 12]. Moving both at once would lose the second piece.',
    ],
    ru: [
      'У двух интервалов общий кусок от более позднего начала, lo, до более раннего конца, hi. Если lo > hi, один кончается раньше, чем начинается другой, и общего нет.',
      'Интервал, который кончается раньше, отработал: все следующие интервалы другого списка начинаются после конца текущего, а он и так дальше этого конца. Поэтому сдвигается он, а второй остаётся.',
      'Оставшийся может встретить ещё что-то: [8, 12] из B даёт [8, 9] с [5, 9], а потом [11, 12] с [11, 12]. Если сдвигать оба сразу, второй кусок потеряется.',
    ],
  },
  complexity: T(
    'Time O(n + m): each step moves one of the two lists forward. Memory O(1) besides the result.',
    'Время O(n + m): каждый шаг продвигает один из двух списков. Память O(1), не считая результата.',
  ),
  code: [
    'function intervalIntersection(A, B):',
    '    result = []',
    '    i = 0; j = 0',
    '    while i < len(A) and j < len(B):',
    '        lo = max(A[i].start, B[j].start)',
    '        hi = min(A[i].end, B[j].end)',
    '        if lo <= hi:',
    '            add [lo, hi] to result',
    '        if A[i].end < B[j].end:',
    '            i = i + 1',
    '        else:',
    '            j = j + 1',
    '    return result',
  ],
  legend: [
    ['new', T('not looked at yet', 'ещё впереди')],
    ['cur', T('A[i] and B[j], the new common part', 'A[i] и B[j], новый общий кусок')],
    ['out', T('already handled', 'уже учтён')],
    ['done', T('result', 'результат')],
  ],
  frames,
  render(view, lang) {
    let s = barRow('A', view.a, A_Y) + barRow('B', view.b, B_Y);
    s += barRow(lang === 'ru' ? 'итог' : 'result', view.result, RESULT_Y);
    const marks: [number | null, string][] = [
      [view.lo, 'lo'],
      [view.hi, 'hi'],
    ];
    for (const [v, name] of marks) {
      if (v === null) continue;
      s += guide(v, A_Y - 4, RESULT_Y + BAR + 2);
      // lo and hi on one value share one label.
      const label = view.lo === view.hi ? 'lo, hi' : name;
      if (name === 'hi' && view.lo === view.hi) continue;
      s += text(X(v), 6, label, 'ts');
    }
    s += axis(AXIS_Y);
    return svg(AXIS_Y + 22, s, `${list(A)}; ${list(B)}`);
  },
  check(fs) {
    // Brute force: the common part of every pair, sorted by start.
    const want: Interval[] = [];
    for (const a of A)
      for (const b of B) {
        const s = Math.max(a[0], b[0]);
        const e = Math.min(a[1], b[1]);
        if (s <= e) want.push([s, e]);
      }
    want.sort((x, y) => x[0] - y[0]);
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'result')?.[1];
    return last?.line === 12 && got === listOf(want) ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${listOf(want)}` };
  },
};

export default walkthrough;
