// 1011. Capacity To Ship Packages Within D Days, on our own example: search the answer over capacities from the heaviest
// package to the total. Each capacity is checked by loading the packages in order, a new day when the next one does not fit.
import { T, W, array, cell, show, stackedPointers, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const WEIGHTS = [3, 2, 2, 4, 1, 4];
const DAYS = 3;
const LO = Math.max(...WEIGHTS);
const HI = WEIGHTS.reduce((a, b) => a + b, 0);
const CAPS = Array.from({ length: HI - LO + 1 }, (_, k) => LO + k);

type Ptr = [number | null, string];
// day: the day each package loaded so far ships on; at: the package loaded at this step.
type View = { states: CellState[]; ptrs: Ptr[]; day: number[]; at: number | null; need: number | null };

const daysEn = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`;
const daysRu = (n: number): string => `${n} ${n === 1 ? 'день' : n >= 2 && n <= 4 ? 'дня' : 'дней'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let need: number | null = null;
  let load: number | null = null;
  let day: number[] = [];
  let at: number | null = null;
  let done = false;
  // The days are drawn from the step that starts loading until the next mid is picked.
  let loading = false;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
    ['need', show(need)],
    ['load', show(load)],
  ];
  const inRange = (c: number): boolean => lo !== null && hi !== null && c >= lo && c <= hi;
  const view = (): View => ({
    states: CAPS.map((c): CellState => {
      if (done) return c === lo ? 'done' : 'out';
      if (lo !== null && hi !== null && !inRange(c)) return 'out';
      return c === mid ? 'cur' : 'fr';
    }),
    // Capacity c sits at index c - LO.
    ptrs: done
      ? [[lo === null ? null : lo - LO, 'lo, hi']]
      : [
          [lo === null ? null : lo - LO, 'lo'],
          ...(mid !== null && inRange(mid) ? [[mid - LO, 'mid'] as Ptr] : []),
          [hi === null ? null : hi - LO, 'hi'],
        ],
    day: [...day],
    at,
    need: loading ? need : null,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = LO;
  push(1, `The heaviest package, ${LO}, has to fit into one day: lo = ${lo}`, `Самая тяжёлая посылка, ${LO}, должна влезть в один день: lo = ${lo}`);
  hi = HI;
  push(2, `With ${HI}, the total, everything ships on day one: hi = ${hi}`, `При ${HI}, общем весе, всё уезжает в первый же день: hi = ${hi}`);
  while (lo < hi) {
    loading = false;
    day = [];
    at = null;
    push(3, `${lo} < ${hi}: capacities ${lo}..${hi} are still possible`, `${lo} < ${hi}: ещё возможны грузоподъёмности ${lo}..${hi}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Try the middle of ${lo}..${hi}: mid = ${mid}`, `Пробуем середину ${lo}..${hi}: mid = ${mid}`);
    need = 1;
    load = 0;
    loading = true;
    push(5, `Day 1 starts empty: need = 1, load = 0`, `День 1 начинается пустым: need = 1, load = 0`);
    for (let i = 0; i < WEIGHTS.length; i++) {
      const w = WEIGHTS[i] ?? 0;
      at = i;
      if (load + w > mid) {
        const was = load;
        need += 1;
        load = 0;
        push(
          7,
          `${was} + ${w} = ${was + w} > ${mid}: the ${w} does not fit, day ${need} starts`,
          `${was} + ${w} = ${was + w} > ${mid}: ${w} не влезает, начинается день ${need}`,
        );
      }
      load += w;
      day.push(need);
      if (load === mid && load > w)
        push(8, `load = ${load - w} + ${w} = ${load}: exactly ${mid}, still fits on day ${need}`, `load = ${load - w} + ${w} = ${load}: ровно ${mid}, ещё влезает в день ${need}`);
      else push(8, `The ${w} goes on day ${need}: load = ${load}`, `${w} уезжает в день ${need}: load = ${load}`);
    }
    at = null;
    if (need <= DAYS) {
      push(9, `${need} <= ${DAYS}: capacity ${mid} ships in time`, `${need} <= ${DAYS}: с грузоподъёмностью ${mid} успеваем`);
      hi = mid;
      push(10, `Every bigger capacity is in time too: keep ${mid}, hi = ${hi}`, `С любой большей тоже успеваем: ${mid} оставляем, hi = ${hi}`);
    } else {
      push(
        9,
        `${need} > ${DAYS}: capacity ${mid} needs ${daysEn(need)}, and every smaller one at least as many`,
        `${need} > ${DAYS}: с грузоподъёмностью ${mid} нужно ${daysRu(need)}, а с меньшими — не меньше`,
      );
      const from = lo;
      lo = mid + 1;
      push(12, from === mid ? `Drop ${mid}: lo = ${lo}` : `Drop ${from}..${mid}: lo = ${lo}`, from === mid ? `Отбрасываем ${mid}: lo = ${lo}` : `Отбрасываем ${from}..${mid}: lo = ${lo}`);
    }
  }
  loading = false;
  day = [];
  push(3, `lo = hi = ${lo}: one capacity left`, `lo = hi = ${lo}: осталась одна грузоподъёмность`);
  done = true;
  push(
    13,
    `The smallest capacity that ships in ${daysEn(DAYS)} is ${lo}: return ${lo}`,
    `Наименьшая грузоподъёмность, чтобы успеть за ${daysRu(DAYS)}, — ${lo}: возвращаем ${lo}`,
  );
  return f;
}

// Packages row: one cell per package, a bracket with the day under each day's packages.
const PKG_Y = 122;
const PKG_W = 34;
const PKG_GAP = 8;

const walkthrough: Walkthrough<View> = {
  slug: 'capacity-to-ship-packages-within-d-days',
  pattern: 'binary-search',
  titleRu: 'Грузоподъёмность для доставки посылок за D дней',
  hook: T('Binary search on capacity, each guess checked by greedy day-by-day loading: O(n log s).', 'Бинарный поиск по грузоподъёмности, каждую проверяем жадной погрузкой по дням, — O(n log s).'),
  retold: T(
    `Packages with given weights have to be shipped in their order within a number of days. Each day the ship takes the next packages in line, as long as their total weight fits its capacity. Find the smallest capacity that ships everything in time. Our example: weights [${WEIGHTS.join(', ')}], ${daysEn(DAYS)} — the answer is 6: [3, 2], [2, 4], [1, 4].`,
    `Посылки с заданными весами нужно отправить по порядку за заданное число дней. Каждый день корабль берёт следующие посылки из очереди, пока их общий вес не превышает его грузоподъёмность. Нужно найти наименьшую грузоподъёмность, при которой всё уедет вовремя. Наш пример: веса [${WEIGHTS.join(', ')}], ${daysRu(DAYS)} — ответ 6: [3, 2], [2, 4], [1, 4].`,
  ),
  example: T(
    `Weights [${WEIGHTS.join(', ')}], ${daysEn(DAYS)}. The top row is the capacities ${LO}..${HI}; below, the packages grouped by the day they ship on at capacity mid.`,
    `Веса [${WEIGHTS.join(', ')}], ${daysRu(DAYS)}. Верхний ряд — грузоподъёмности ${LO}..${HI}; ниже посылки, сгруппированные по дню отправки при грузоподъёмности mid.`,
  ),
  why: {
    en: [
      'A bigger ship never needs more days. So over capacities the checks "in time?" go no, …, no, yes, …, yes, and the answer is the first yes.',
      'The capacity is at least the heaviest package, or that package never ships, and at most the total weight, which ships everything in one day. So lo starts at max(weights), not at 1.',
      'To check one capacity, load the packages in order and start a new day only when the next one does not fit. Filling each day as much as possible never takes more days than any other split.',
    ],
    ru: [
      'Большему кораблю никогда не нужно больше дней. Поэтому по грузоподъёмностям проверки «успеваем?» идут «нет, …, нет, да, …, да», а ответ — первое «да».',
      'Грузоподъёмность не меньше самой тяжёлой посылки, иначе та никогда не уедет, и не больше общего веса, при котором всё уезжает за день. Поэтому lo начинается с max(weights), а не с 1.',
      'Чтобы проверить одну грузоподъёмность, грузим посылки по порядку и начинаем новый день, только когда следующая не влезает. Если заполнять каждый день до предела, дней никогда не понадобится больше, чем при любой другой раскладке.',
    ],
  },
  complexity: T(
    'Time O(n log s), where n is the number of packages and s their total weight: about log s capacities are tried, and each check walks over all packages. Memory O(1).',
    'Время O(n log s), где n — число посылок, а s — их общий вес: пробуем около log s грузоподъёмностей, и каждая проверка проходит по всем посылкам. Память O(1).',
  ),
  code: [
    'function shipWithinDays(weights, days):',
    '    lo = max(weights)  // the heaviest has to fit',
    '    hi = sum(weights)  // everything in one day',
    '    while lo < hi:',
    '        mid = floor((lo + hi) / 2)',
    '        need = 1; load = 0',
    '        for each w in weights:',
    '            if load + w > mid: need = need + 1; load = 0',
    '            load = load + w',
    '        if need <= days:',
    '            hi = mid  // in time: keep mid',
    '        else:',
    '            lo = mid + 1',
    '    return lo',
  ],
  legend: [
    ['fr', T('capacity still possible', 'грузоподъёмность ещё возможна')],
    ['cur', T('checked now', 'проверяем')],
    ['alt', T('loaded on its day', 'погружена в свой день')],
    ['out', T('ruled out', 'отброшена')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    let s = text(W / 2, 12, lang === 'ru' ? 'грузоподъёмность' : 'capacity', 'ts');
    const a = array({ values: CAPS, states: view.states, y: 26, h: 34, index: false });
    s += a.svg + stackedPointers(view.ptrs.flatMap(([i, n]: Ptr): [number, string][] => (i === null || i < 0 || i >= CAPS.length ? [] : [[a.X(i) + a.w / 2, n]])), 66).svg;
    s += text(8, PKG_Y + 15, lang === 'ru' ? 'посылки' : 'packages', 'th', 'start');
    const x0 = 104;
    const X = (i: number): number => x0 + i * (PKG_W + PKG_GAP);
    WEIGHTS.forEach((w, i) => {
      const st: CellState = i === view.at ? 'cur' : view.day[i] === undefined ? 'new' : 'alt';
      s += cell(X(i), PKG_Y, PKG_W, 30, st, w);
    });
    // A bracket under each day's packages, with the day's number.
    for (let i = 0; i < view.day.length; ) {
      const d = view.day[i];
      let j = i;
      while (j + 1 < view.day.length && view.day[j + 1] === d) j++;
      const x1 = X(i) + 2;
      const x2 = X(j) + PKG_W - 2;
      const y = PKG_Y + 36;
      s += `<path class="ed-alt" fill="none" d="M${x1} ${y} V${y + 5} H${x2} V${y}"/>`;
      s += text((x1 + x2) / 2, y + 16, lang === 'ru' ? `день ${d}` : `day ${d}`, 'ts');
      i = j + 1;
    }
    s += text(8, 202, lang === 'ru' ? 'дни' : 'days', 'th', 'start');
    s +=
      view.need === null
        ? text(x0, 202, '—', 'ts', 'start')
        : view.day.length < WEIGHTS.length
          ? text(x0, 202, `need = ${view.need}`, 'th', 'start')
          : text(x0, 202, `need = ${view.need} ${view.need <= DAYS ? '≤' : '>'} days = ${DAYS}`, 'th', 'start');
    return svg(220, s, `[${WEIGHTS.join(', ')}], ${DAYS}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'lo')?.[1]);
    // Brute force: try every capacity from 1 up, splitting the packages in order.
    const daysFor = (cap: number): number => {
      let n = 1;
      let l = 0;
      for (const w of WEIGHTS) {
        if (w > cap) return Infinity;
        if (l + w > cap) {
          n++;
          l = 0;
        }
        l += w;
      }
      return n;
    };
    let want = 1;
    while (daysFor(want) > DAYS) want++;
    return last?.line === 13 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, trying every capacity finds ${want}` };
  },
};

export default walkthrough;
