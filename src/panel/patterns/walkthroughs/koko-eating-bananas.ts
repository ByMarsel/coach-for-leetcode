// 875. Koko Eating Bananas, on our own example: search the answer over eating speeds, counting the hours pile by pile.
// At speed 6 the pile of 2 still costs a whole hour, which is why 6 misses the deadline by one hour and 7 is the answer.
import { T, W, array, row, show, stackedPointers, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const PILES = [4, 9, 2, 13];
const H = 6;
const MAX = Math.max(...PILES);
const SPEEDS = Array.from({ length: MAX }, (_, k) => k + 1);

type Ptr = [number | null, string];
// perPile: hours of the piles counted so far at speed `at`; pile: the one counted at this step.
type View = { states: CellState[]; ptrs: Ptr[]; perPile: number[]; pile: number | null; at: number | null; total: number | null };

// Russian plurals: 1 час, 2–4 часа, 5–20 часов, then by the last digit.
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const d = n % 10;
  const h = n % 100;
  return d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const hoursEn = (n: number): string => `${n} ${n === 1 ? 'hour' : 'hours'}`;
const hoursRu = (n: number): string => `${n} ${ruPlural(n, 'час', 'часа', 'часов')}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let pile: number | null = null;
  let hours: number | null = null;
  let perPile: number[] = [];
  let k: number | null = null;
  let done = false;
  // The hours are drawn from the step that starts counting them until the next mid is picked.
  let counting = false;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
    ['pile', show(pile)],
    ['hours', show(hours)],
  ];
  const inRange = (s: number): boolean => lo !== null && hi !== null && s >= lo && s <= hi;
  const view = (): View => ({
    states: SPEEDS.map((s): CellState => {
      if (done) return s === lo ? 'done' : 'out';
      if (lo !== null && hi !== null && !inRange(s)) return 'out';
      return s === mid ? 'cur' : 'fr';
    }),
    // Speed s sits at index s - 1.
    ptrs: done
      ? [[lo === null ? null : lo - 1, 'lo, hi']]
      : [
          [lo === null ? null : lo - 1, 'lo'],
          ...(mid !== null && inRange(mid) ? [[mid - 1, 'mid'] as Ptr] : []),
          [hi === null ? null : hi - 1, 'hi'],
        ],
    perPile: [...perPile],
    pile: k,
    at: counting ? mid : null,
    total: counting ? hours : null,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = 1;
  push(1, 'The slowest speed is 1 banana an hour: lo = 1', 'Самая низкая скорость — 1 банан в час: lo = 1');
  hi = MAX;
  push(
    2,
    `At ${MAX} an hour every pile takes one hour, so going faster never helps: hi = ${hi}`,
    `При ${MAX} в час любая кучка съедается за час, быстрее незачем: hi = ${hi}`,
  );
  while (lo < hi) {
    const n = hi - lo + 1;
    counting = false;
    perPile = [];
    k = null;
    push(3, `${lo} < ${hi}: ${n} speeds still possible`, `${lo} < ${hi}: возможны ещё ${n} ${ruPlural(n, 'скорость', 'скорости', 'скоростей')}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Try the middle of ${lo}..${hi}: mid = ${mid}`, `Пробуем середину ${lo}..${hi}: mid = ${mid}`);
    hours = 0;
    counting = true;
    push(5, `Count the hours at speed ${mid}, pile by pile`, `Считаем часы на скорости ${mid}, кучка за кучкой`);
    for (let i = 0; i < PILES.length; i++) {
      const p = PILES[i] ?? 0;
      pile = p;
      k = i;
      const t = Math.ceil(p / mid);
      perPile.push(t);
      hours += t;
      if (p < mid)
        push(
          7,
          `${p} < ${mid}: the pile is eaten before the hour is up, but the rest of the hour is lost. ${hoursEn(1)}, hours = ${hours}`,
          `${p} < ${mid}: кучка съедена раньше, чем кончился час, но остаток часа пропадает. ${hoursRu(1)}, hours = ${hours}`,
        );
      else
        push(
          7,
          `Pile ${p}: ceil(${p} / ${mid}) = ${hoursEn(t)}, hours = ${hours}`,
          `Кучка ${p}: ceil(${p} / ${mid}) = ${hoursRu(t)}, hours = ${hours}`,
        );
    }
    k = null;
    if (hours <= H) {
      push(
        8,
        hours === H ? `${hours} <= ${H}: exactly in time at speed ${mid}` : `${hours} <= ${H}: speed ${mid} is in time`,
        hours === H ? `${hours} <= ${H}: на скорости ${mid} успеваем ровно в срок` : `${hours} <= ${H}: на скорости ${mid} успеваем`,
      );
      hi = mid;
      push(
        9,
        `Every speed above ${mid} is in time too: drop them, keep ${mid}, hi = ${hi}`,
        `Все скорости выше ${mid} тоже успевают: отбрасываем их, ${mid} оставляем, hi = ${hi}`,
      );
    } else {
      push(
        8,
        `${hours} > ${H}: speed ${mid} is too slow, and so is every slower one`,
        `${hours} > ${H}: на скорости ${mid} не успеваем, а на более низких — тем более`,
      );
      const from = lo;
      lo = mid + 1;
      push(
        11,
        from === mid ? `Drop speed ${mid}: lo = ${lo}` : `Drop speeds ${from}..${mid}: lo = ${lo}`,
        from === mid ? `Отбрасываем скорость ${mid}: lo = ${lo}` : `Отбрасываем скорости ${from}..${mid}: lo = ${lo}`,
      );
    }
  }
  counting = false;
  perPile = [];
  push(3, `lo = hi = ${lo}: one speed left`, `lo = hi = ${lo}: осталась одна скорость`);
  done = true;
  push(
    12,
    `The slowest speed that finishes in ${hoursEn(H)} is ${lo}: return ${lo}`,
    `Наименьшая скорость, чтобы успеть за ${hoursRu(H)}, — ${lo}: возвращаем ${lo}`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'koko-eating-bananas',
  pattern: 'binary-search',
  titleRu: 'Коко ест бананы',
  hook: T('Binary search over the speed, counting ceil(pile / speed) hours for each pile: O(n log m).', 'Бинарный поиск по скорости, часы на кучу считаем как ceil(pile / speed), — O(n log m).'),
  retold: T(
    `There are piles of bananas and h hours. Each hour you pick one pile and eat up to k bananas from it; if the pile has fewer, you finish it and wait for the next hour. Find the smallest whole speed k that eats every pile within h hours. Our example: piles [${PILES.join(', ')}], h = ${H} — the answer is 7.`,
    `Есть кучки бананов и h часов. Каждый час выбираешь одну кучку и съедаешь из неё до k бананов; если в ней меньше, доедаешь её и ждёшь следующего часа. Нужно найти наименьшую целую скорость k, при которой все кучки будут съедены за h часов. Наш пример: кучки [${PILES.join(', ')}], h = ${H} — ответ 7.`,
  ),
  example: T(
    `Piles [${PILES.join(', ')}], h = ${H}. The top row is the speeds 1..${MAX}; below are the hours each pile takes at speed mid.`,
    `Кучки [${PILES.join(', ')}], h = ${H}. Верхний ряд — скорости 1..${MAX}; ниже — сколько часов уходит на каждую кучку на скорости mid.`,
  ),
  why: {
    en: [
      'The faster you eat, the fewer hours it takes. So over speeds 1, 2, 3, … the checks "in time?" go no, …, no, yes, …, yes, and the answer is the first yes.',
      'A pile takes ceil(pile / speed) hours: at most speed bananas an hour, and never two piles in one hour. So a small pile still costs a whole hour, as the pile of 2 does at speed 6.',
      'If mid is in time, it may be the answer, so hi = mid keeps it. If not, every slower speed is late too: lo = mid + 1.',
    ],
    ru: [
      'Чем быстрее ешь, тем меньше нужно часов. Поэтому по скоростям 1, 2, 3, … проверки «успеваем?» идут «нет, …, нет, да, …, да», а ответ — первое «да».',
      'На кучку уходит ceil(pile / speed) часов: за час не больше speed бананов и никогда две кучки за один час. Поэтому маленькая кучка всё равно стоит целого часа, как кучка из 2 на скорости 6.',
      'Если на mid успеваем, он может быть ответом, и hi = mid его оставляет. Если нет, на всех скоростях ниже тоже не успеть: lo = mid + 1.',
    ],
  },
  complexity: T(
    'Time O(n log m), where n is the number of piles and m the biggest pile: about log m speeds are tried, and each check walks over all piles. Memory O(1).',
    'Время O(n log m), где n — число кучек, а m — самая большая кучка: пробуем около log m скоростей, и каждая проверка проходит по всем кучкам. Память O(1).',
  ),
  code: [
    'function minEatingSpeed(piles, h):',
    '    lo = 1',
    '    hi = max(piles)  // faster never helps',
    '    while lo < hi:',
    '        mid = floor((lo + hi) / 2)',
    '        hours = 0',
    '        for each pile in piles:',
    '            hours = hours + ceil(pile / mid)',
    '        if hours <= h:',
    '            hi = mid  // in time: keep mid',
    '        else:',
    '            lo = mid + 1',
    '    return lo',
  ],
  legend: [
    ['fr', T('speed still possible', 'скорость ещё возможна')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('ruled out', 'отброшена')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    let s = text(W / 2, 12, lang === 'ru' ? 'скорость, бананов в час' : 'speed, bananas per hour', 'ts');
    const a = array({ values: SPEEDS, states: view.states, y: 26, h: 34, index: false });
    s += a.svg + stackedPointers(view.ptrs.flatMap(([i, n]: Ptr): [number, string][] => (i === null || i < 0 || i >= SPEEDS.length ? [] : [[a.X(i) + a.w / 2, n]])), 66).svg;
    s += row(
      lang === 'ru' ? 'кучки' : 'piles',
      PILES.map((p, i): [number, CellState] => [p, i === view.pile ? 'cur' : 'new']),
      118,
    );
    s += row(
      lang === 'ru' ? 'часы' : 'hours',
      view.perPile.map((x, i): [number, CellState] => [x, i === view.pile ? 'cur' : 'fr']),
      158,
      { sub: view.at === null ? '' : lang === 'ru' ? `скорость ${view.at}` : `at speed ${view.at}` },
    );
    s += text(8, 213, lang === 'ru' ? 'сумма' : 'sum', 'th', 'start');
    // Compared with h only once every pile is counted.
    s +=
      view.total === null
        ? text(104, 213, '—', 'ts', 'start')
        : view.perPile.length < PILES.length
          ? text(104, 213, view.total, 'th', 'start')
          : text(104, 213, `${view.total} ${view.total <= H ? '≤' : '>'} h = ${H}`, 'th', 'start');
    return svg(232, s, `[${PILES.join(', ')}], h = ${H}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'lo')?.[1]);
    let want = 1;
    while (PILES.reduce((a, p) => a + Math.ceil(p / want), 0) > H) want++;
    return last?.line === 12 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, trying every speed finds ${want}` };
  },
};

export default walkthrough;
