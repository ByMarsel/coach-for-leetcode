import { T, W, svg, text, array, row, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

type Ptr = [number | null, string];
type View = { states: CellState[]; ptrs: Ptr[]; hours: number[]; at: number | null; total: number | null };

const PILES = [3, 6, 7, 11];
const H = 8;
const MAX = Math.max(...PILES);
const SPEEDS = Array.from({ length: MAX }, (_, k) => k + 1);
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const d = n % 10;
  const h = n % 100;
  return d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const hoursRu = (n: number): string => `${n} ${ruPlural(n, 'час', 'часа', 'часов')}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let hours: number | null = null;
  let perPile: number[] = [];
  let at: number | null = null;
  let found = false;
  const vars = (): [string, string][] => [['lo', show(lo)], ['hi', show(hi)], ['mid', show(mid)], ['hours', show(hours)]];
  const view = (): View => {
    // A mid that has just been ruled out gets no pointer: it would sit on a faded cell.
    const midPtr: Ptr[] = mid !== null && lo !== null && hi !== null && mid >= lo && mid <= hi ? [[mid - 1, 'mid']] : [];
    return {
      states: SPEEDS.map((s): CellState => {
        if (found && s === lo) return 'done';
        if ((lo !== null && s < lo) || (hi !== null && s > hi)) return 'out';
        return s === mid ? 'cur' : 'fr';
      }),
      ptrs: [[lo === null ? null : lo - 1, 'lo'], ...midPtr, [hi === null ? null : hi - 1, 'hi']],
      hours: [...perPile],
      at,
      total: hours,
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  lo = 1;
  push(1, `The slowest speed to try is 1 banana an hour: lo = ${lo}`, `Самая низкая скорость — 1 банан в час: lo = ${lo}`);
  hi = MAX;
  push(
    2,
    `At ${hi} an hour each pile takes one hour, so going faster never helps: hi = ${hi}`,
    `При ${hi} в час любая кучка съедается за час, быстрее незачем: hi = ${hi}`,
  );
  while (lo < hi) {
    const n = hi - lo + 1;
    push(3, `${lo} < ${hi}: ${n} speeds are still possible`, `${lo} < ${hi}: возможны ещё ${n} ${ruPlural(n, 'скорость', 'скорости', 'скоростей')}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Try the middle of ${lo}..${hi}: mid = ${mid}`, `Пробуем середину ${lo}..${hi}: mid = ${mid}`);
    const speed = mid;
    perPile = PILES.map((p) => Math.ceil(p / speed));
    at = mid;
    hours = perPile.reduce((a, b) => a + b, 0);
    push(
      5,
      `At ${mid} an hour the piles take ${perPile.join(' + ')} = ${hours} hours`,
      `При скорости ${mid} на кучки уходит ${perPile.join(' + ')} = ${hoursRu(hours)}`,
    );
    if (hours <= H) {
      push(6, `${hours} <= ${H}: speed ${mid} finishes in time`, `${hours} <= ${H}: со скоростью ${mid} успеваем`);
      hi = mid;
      push(
        7,
        `Every speed above ${mid} works too: drop them, keep ${mid}, hi = ${hi}`,
        `Все скорости выше ${mid} тоже успевают: отбрасываем их, ${mid} оставляем, hi = ${hi}`,
      );
      continue;
    }
    push(6, `${hours} > ${H}: speed ${mid} is too slow`, `${hours} > ${H}: со скоростью ${mid} не успеваем`);
    push(8, `So speed ${mid} and every slower one miss the deadline`, `Значит, не успеть ни на скорости ${mid}, ни на более низких`);
    const from = lo;
    lo = mid + 1;
    push(
      9,
      from === mid ? `Drop speed ${mid}: lo = ${lo}` : `Drop speeds ${from}..${mid}: lo = ${lo}`,
      from === mid ? `Отбрасываем скорость ${mid}: lo = ${lo}` : `Отбрасываем скорости ${from}..${mid}: lo = ${lo}`,
    );
  }
  push(3, `${lo} = ${hi}: only one speed is left`, `${lo} = ${hi}: осталась одна скорость`);
  found = true;
  push(
    10,
    `The slowest speed that finishes in ${H} hours is ${lo}: return ${lo}`,
    `Наименьшая скорость, чтобы успеть за ${hoursRu(H)}, — ${lo}: возвращаем ${lo}`,
  );
  return f;
}

const variant: Variant<View> = {
  id: 'answer',
  label: T('Search the answer', 'Поиск по ответу'),
  example: T(
    `banana piles: [${PILES.join(', ')}]. In an hour you can eat up to k bananas, all from one pile; if the pile has fewer, the hour is still spent on it. What is the smallest k that eats everything within ${H} hours? Answer: 4.`,
    `кучки бананов: [${PILES.join(', ')}]. За час можно съесть до k бананов и только из одной кучки; если в ней меньше, час всё равно уходит на неё. При каком наименьшем k всё будет съедено за ${hoursRu(H)}? Ответ: 4.`,
  ),
  idea: T(
    'The same, but search for the answer itself, such as the lowest speed, not for an item in an array. It works when any guess is easy to check and the checks go "no, no, …, yes, yes": the border between no and yes is the answer.',
    'То же, но ищем не элемент в массиве, а сам ответ, например наименьшую скорость. Работает, когда любой вариант легко проверить, а проверки идут «нет, нет, …, да, да»: граница между «нет» и «да» и есть ответ.',
  ),
  how: {
    en: [
      'Spot it: the task asks for "the minimum x such that ..." (or the maximum), and checking one given x is easy.',
      'Find the bounds: lo is the smallest x that could work, hi is a value that surely works, like the largest pile here.',
      'Write feasible(x), a yes-or-no check, and make sure it is monotonic: once it says yes, it says yes for every bigger x.',
      'Loop while lo < hi: if feasible(mid), set hi = mid so mid stays in the range, else set lo = mid + 1. When they meet, lo is the left-most feasible value.',
    ],
    ru: [
      'Как узнать: просят «наименьшее x, такое что ...» (или наибольшее), а проверить одно данное x легко.',
      'Найди границы: lo — наименьшее x, которое может подойти, hi — значение, которое точно подходит, здесь это самая большая кучка.',
      'Напиши feasible(x) — проверку «да или нет» — и убедись, что она монотонна: если для x ответ «да», то и для любого большего x тоже «да».',
      'Повторяй, пока lo < hi: если feasible(mid), ставь hi = mid, чтобы mid остался в диапазоне, иначе lo = mid + 1. Когда они встретятся, lo — самое левое подходящее значение.',
    ],
  },
  code: [
    'function minSpeed(piles, h):',
    '    lo = 1',
    '    hi = max(piles)',
    '    while lo < hi:',
    '        mid = floor((lo + hi) / 2)',
    '        hours = sum of ceil(pile / mid)',
    '        if hours <= h:',
    '            hi = mid  // keep mid',
    '        else:',
    '            lo = mid + 1',
    '    return lo',
  ],
  legend: [
    ['fr', T('speed still possible', 'скорость ещё возможна')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('ruled out', 'отброшена')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    let s = text(W / 2, 12, lang === 'ru' ? 'скорость, бананов в час' : 'speed, bananas per hour', 'ts');
    s += array({ values: SPEEDS, states: view.states, ptrs: view.ptrs, y: 26, h: 34, index: false }).svg;
    s += row(lang === 'ru' ? 'кучки' : 'piles', PILES.map((p): [number, CellState] => [p, 'new']), 104);
    s += row(
      lang === 'ru' ? 'часы' : 'hours',
      view.hours.map((x): [number, CellState] => [x, 'new']),
      144,
      { sub: view.at === null ? '' : lang === 'ru' ? `при скорости ${view.at}` : `at speed ${view.at}` },
    );
    s += text(8, 199, lang === 'ru' ? 'сумма' : 'sum', 'th', 'start');
    s +=
      view.total === null
        ? text(104, 199, '—', 'ts', 'start')
        : text(104, 199, `${view.total} ${view.total <= H ? '≤' : '>'} h = ${H}`, 'th', 'start');
    return svg(218, s);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'lo')?.[1]);
    let want = 1;
    while (PILES.reduce((a, p) => a + Math.ceil(p / want), 0) > H) want++;
    return last?.line === 10 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, trying every speed finds ${want}` };
  },
};

export default variant;
