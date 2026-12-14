// 135. Candy, on our own example: two greedy passes, each fixing one side. Left to right, a child rated above its
// left neighbour gets one more than that neighbour; right to left, the same against the right neighbour, keeping the
// larger count. The peak 5 got 2 from its left, but the slope 5 > 2 > 1 on its right needs 3: max() raises it.
import { T, W, array, edge, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const RATINGS = [2, 4, 3, 5, 2, 1, 1, 3];
const N = RATINGS.length;
const CW = 34;
const GAP = 8;
const X0 = (W - (N * CW + (N - 1) * GAP)) / 2;
const RY = 48;
const CY = 112;

type View = {
  ratings: CellState[];
  candies: number[];
  changed: number | null;
  i: number | null;
  // The neighbour i is compared with, and whether i is rated higher.
  cmp: [number, number, EdgeKind] | null;
  pass: 0 | 1 | 2;
  sum: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let n: number | null = null;
  let i: number | null = null;
  let candies: number[] | null = null;
  let pass: 0 | 1 | 2 = 0;
  let sum: number | null = null;
  const vars = (): [string, string][] => [
    ['n', n === null ? '–' : String(n)],
    ['i', i === null ? '–' : String(i)],
    ['candies', candies === null ? '–' : `[${candies.join(', ')}]`],
  ];
  const push = (line: number, en: string, ru: string, { other = null, changed = null }: { other?: number | null; changed?: number | null } = {}): void => {
    const cur = i;
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        ratings: RATINGS.map((_, k): CellState => (k === cur ? 'cur' : k === other ? 'fr' : 'new')),
        candies: [...(candies ?? [])],
        changed,
        i: cur,
        cmp:
          cur !== null && other !== null
            ? [other, cur, (RATINGS[cur] ?? 0) > (RATINGS[other] ?? 0) ? 'cur' : 'out']
            : null,
        pass,
        sum,
      },
    });
  };

  n = N;
  push(1, `${N} children in a row`, `${N} детей в ряд`);
  candies = RATINGS.map(() => 1);
  push(2, 'Everyone gets one candy to begin with', 'Для начала каждому по одной конфете');
  pass = 1;
  for (let k = 1; k < N; k++) {
    i = k;
    const a = RATINGS[k] ?? 0;
    const b = RATINGS[k - 1] ?? 0;
    push(3, `Left to right: child ${k}`, `Слева направо: ребёнок ${k}`);
    if (a > b) {
      push(4, `${a} > ${b}: rated above the left neighbour`, `${a} > ${b}: оценка выше, чем у соседа слева`, { other: k - 1 });
      candies[k] = (candies[k - 1] ?? 0) + 1;
      push(
        5,
        `One more than the left neighbour: candies[${k}] = ${candies[k - 1]} + 1 = ${candies[k]}`,
        `На одну больше, чем у соседа слева: candies[${k}] = ${candies[k - 1]} + 1 = ${candies[k]}`,
        { other: k - 1, changed: k },
      );
    } else
      push(
        4,
        `${a} ≤ ${b}: no rule from the left, keep ${candies[k]}`,
        `${a} ≤ ${b}: слева правило не действует, оставляем ${candies[k]}`,
        { other: k - 1 },
      );
  }
  pass = 2;
  for (let k = N - 2; k >= 0; k--) {
    i = k;
    const a = RATINGS[k] ?? 0;
    const b = RATINGS[k + 1] ?? 0;
    push(6, `Right to left: child ${k}`, `Справа налево: ребёнок ${k}`);
    if (!(a > b)) {
      push(
        7,
        `${a} ≤ ${b}: no rule from the right, keep ${candies[k]}`,
        `${a} ≤ ${b}: справа правило не действует, оставляем ${candies[k]}`,
        { other: k + 1 },
      );
      continue;
    }
    push(7, `${a} > ${b}: rated above the right neighbour`, `${a} > ${b}: оценка выше, чем у соседа справа`, { other: k + 1 });
    const have = candies[k] ?? 0;
    const need = (candies[k + 1] ?? 0) + 1;
    candies[k] = Math.max(have, need);
    if (need > have)
      push(
        8,
        `The left pass gave ${have}, but the right neighbour has ${need - 1}: max(${have}, ${need - 1} + 1) = ${need}. Raising it keeps the left rule too`,
        `Проход слева дал ${have}, но у соседа справа ${need - 1}: max(${have}, ${need - 1} + 1) = ${need}. Прибавка не ломает и правило слева`,
        { other: k + 1, changed: k },
      );
    else
      push(
        8,
        `max(${have}, ${need - 1} + 1) = ${have}: the left pass already gave enough, and lowering it would break the left rule`,
        `max(${have}, ${need - 1} + 1) = ${have}: проход слева уже дал достаточно, а уменьшить нельзя — сломается правило слева`,
        { other: k + 1 },
      );
  }
  i = null;
  pass = 0;
  sum = candies.reduce((x, y) => x + y, 0);
  push(9, `Both rules hold for everyone: return ${candies.join(' + ')} = ${sum}`, `Оба правила выполнены для всех: возвращаем ${candies.join(' + ')} = ${sum}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'candy',
  pattern: 'greedy',
  titleRu: 'Раздача конфет',
  hook: T('Two passes: left to right for the left neighbour, right to left with max for the right one, O(n).', 'Два прохода: слева направо для левого соседа, справа налево через max для правого — O(n).'),
  label: T('Two passes', 'Два прохода'),
  retold: T(
    `Children stand in a row, each with a rating. Give them candies: everyone gets at least one, and a child rated higher than a neighbour gets more than that neighbour. Find the fewest candies in all. Our example: [${RATINGS.join(', ')}] — the answer is 13: [1, 2, 1, 3, 2, 1, 1, 2].`,
    `Дети стоят в ряд, у каждого есть оценка. Раздайте им конфеты: каждому хотя бы одну, а ребёнку с оценкой выше, чем у соседа, — больше, чем этому соседу. Найдите наименьшее число конфет всего. Наш пример: [${RATINGS.join(', ')}] — ответ 13: [1, 2, 1, 3, 2, 1, 1, 2].`,
  ),
  example: T(
    `[${RATINGS.join(', ')}]. The top row is the ratings, the arc compares i with a neighbour; the bottom row is the candies.`,
    `[${RATINGS.join(', ')}]. Верхний ряд — оценки, дуга сравнивает i с соседом; нижний ряд — конфеты.`,
  ),
  why: {
    en: [
      'The rule has two sides, and each pass settles one. Left to right, every child gets the fewest candies that satisfy the left neighbour, given what that neighbour already has.',
      'Right to left, max(candies[i], candies[i + 1] + 1) adds the right side without breaking the left one: a count only grows, and growing never hurts a child that must have more than its left neighbour.',
      'Each count is the length of the longest rising run that ends at the child, from the left or from the right, whichever is longer; no valid sharing can give less.',
    ],
    ru: [
      'У правила две стороны, и каждый проход закрывает одну. Слева направо каждый ребёнок получает наименьшее число конфет, которое устраивает соседа слева, с учётом того, сколько уже у соседа.',
      'Справа налево max(candies[i], candies[i + 1] + 1) добавляет правую сторону, не ломая левую: число конфет только растёт, а рост не мешает ребёнку, которому положено больше, чем соседу слева.',
      'Каждое число — длина самого длинного подъёма оценок, который кончается на этом ребёнке, слева или справа, какой длиннее; никакая правильная раздача не даст меньше.',
    ],
  },
  complexity: T(
    'Time O(n): two passes over the row. Memory O(n) for the candies.',
    'Время O(n): два прохода по ряду. Память O(n) на конфеты.',
  ),
  code: [
    'function candy(ratings):',
    '    n = len(ratings)',
    '    candies = [1] * n',
    '    for i from 1 to n - 1:',
    '        if ratings[i] > ratings[i - 1]:',
    '            candies[i] = candies[i - 1] + 1',
    '    for i from n - 2 down to 0:',
    '        if ratings[i] > ratings[i + 1]:',
    '            candies[i] = max(candies[i], candies[i + 1] + 1)',
    '    return sum(candies)',
  ],
  legend: [
    ['cur', T('child i', 'ребёнок i')],
    ['fr', T('the neighbour compared with', 'сосед, с которым сравниваем')],
    ['done', T('candies so far', 'конфеты на сейчас')],
    ['alt', T('candies just changed', 'конфеты только что изменились')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = text(8, 10, ru ? 'оценки' : 'ratings', 'th', 'start');
    if (view.pass)
      s += text(W - 8, 10, view.pass === 1 ? (ru ? 'проход →' : 'pass →') : ru ? '← проход' : '← pass', 'ts', 'end');
    const r = array({ values: RATINGS, states: view.ratings, y: RY, w: CW, gap: GAP, h: 34, x0: X0 });
    s += r.svg;
    if (view.cmp) {
      const [from, to, kind] = view.cmp;
      s += edge(r.X(from) + CW / 2, RY - 22, r.X(to) + CW / 2, RY - 22, kind, { arrow: true, curve: from < to ? -10 : 10 });
    }
    s += text(8, CY - 14, ru ? 'конфеты' : 'candies', 'th', 'start');
    if (view.sum !== null) s += text(W - 8, CY - 14, ru ? `всего ${view.sum}` : `total ${view.sum}`, 'th', 'end');
    if (view.candies.length) {
      const states = view.candies.map((_, k): CellState => (k === view.changed ? 'alt' : 'done'));
      s += array({ values: view.candies, states, y: CY, w: CW, gap: GAP, h: 34, x0: X0, index: false, ptrs: [[view.i, 'i']] }).svg;
    }
    return svg(186, s, `[${RATINGS.join(', ')}]`);
  },
  check(fs) {
    // Start from one each and fix any broken neighbour until nothing changes: the least sharing that keeps the rule.
    const c = RATINGS.map(() => 1);
    for (let moved = true; moved; ) {
      moved = false;
      for (let k = 0; k < N; k++)
        for (const j of [k - 1, k + 1])
          if (j >= 0 && j < N && (RATINGS[k] ?? 0) > (RATINGS[j] ?? 0) && (c[k] ?? 0) <= (c[j] ?? 0)) {
            c[k] = (c[j] ?? 0) + 1;
            moved = true;
          }
    }
    const want = c.reduce((x, y) => x + y, 0);
    const last = fs.at(-1);
    return last?.line === 9 && last.view.sum === want ? { ok: true } : { ok: false, msg: `returned ${last?.view.sum}, brute force ${want}` };
  },
};

export default walkthrough;
