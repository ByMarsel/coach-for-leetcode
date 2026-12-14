// 134. Gas Station, on our own example: one pass with a running tank from the current start. When the tank goes below
// zero at station 2, stations 0, 1 and 2 are all ruled out at once, not only the start: each of them would arrive at 2
// with no more fuel than the trip from 0 did. The next start is 3, and the total says whether a whole circle is possible.
import { T, cell, pointer, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const GAS = [4, 3, 1, 5, 2, 4, 1];
const COST = [2, 2, 5, 2, 3, 2, 3];
const N = GAS.length;
const GAINS = GAS.map((g, k) => g - (COST[k] ?? 0));
const signed = (x: number): string => (x > 0 ? `+${x}` : String(x));
const plus = (a: number, b: number): string => `${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;

type View = {
  gains: CellState[];
  // The tank after each station passed so far, and whether that trip still counts.
  tanks: ([number, CellState] | null)[];
  start: number | null;
  i: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let total: number | null = null;
  let tank: number | null = null;
  let start: number | null = null;
  let i: number | null = null;
  let gain: number | null = null;
  const out = new Set<number>();
  const tanks: ([number, CellState] | null)[] = GAINS.map(() => null);
  let answer = false;
  const vars = (): [string, string][] => [
    ['total', total === null ? '–' : String(total)],
    ['tank', tank === null ? '–' : String(tank)],
    ['start', start === null ? '–' : String(start)],
    ['i', i === null ? '–' : String(i)],
    ['gain', gain === null ? '–' : String(gain)],
  ];
  const view = (): View => ({
    gains: GAINS.map((_, k): CellState => {
      if (answer) return k === start ? 'done' : out.has(k) ? 'out' : 'fr';
      if (out.has(k)) return 'out';
      if (k === i) return 'cur';
      if (start !== null && i !== null && k >= start && k < i) return 'fr';
      return 'new';
    }),
    tanks: tanks.map((t) => (t ? [...t] : null)),
    start: answer || start === null || start >= N ? null : start,
    i: answer ? null : i,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  total = 0;
  push(1, 'total sums every station: 0 so far', 'total — сумма по всем станциям: пока 0');
  tank = 0;
  push(2, 'The tank starts empty: tank = 0', 'Бак сначала пуст: tank = 0');
  start = 0;
  push(3, 'Try to start at station 0', 'Пробуем начать со станции 0');
  for (let k = 0; k < N; k++) {
    i = k;
    gain = null;
    push(4, `Station ${k}`, `Станция ${k}`);
    gain = GAINS[k] ?? 0;
    push(
      5,
      `Fill up ${GAS[k]}, the road to the next station takes ${COST[k]}: gain = ${signed(gain)}`,
      `Заправка ${GAS[k]}, дорога до следующей станции стоит ${COST[k]}: gain = ${signed(gain)}`,
    );
    const t0 = total;
    total += gain;
    push(6, `total = ${plus(t0, gain)} = ${total}`, `total = ${plus(t0, gain)} = ${total}`);
    const k0 = tank;
    tank += gain;
    tanks[k] = [tank, tank < 0 ? 'out' : 'fr'];
    push(
      7,
      `Leaving station ${k}, the tank holds ${plus(k0, gain)} = ${tank}`,
      `Уезжая со станции ${k}, в баке ${plus(k0, gain)} = ${tank}`,
    );
    if (tank >= 0) {
      push(8, `${tank} ≥ 0: the car gets to the next station`, `${tank} ≥ 0: машина доезжает до следующей станции`);
      continue;
    }
    push(
      8,
      `${tank} < 0: starting at ${start}, the car runs dry before station ${(k + 1) % N}`,
      `${tank} < 0: если начать с ${start}, бензин кончится раньше станции ${(k + 1) % N}`,
    );
    const from = start;
    for (let d = from; d <= k; d++) {
      out.add(d);
      const t = tanks[d];
      if (t) tanks[d] = [t[0], 'out'];
    }
    start = k + 1;
    const all = Array.from({ length: k - from + 1 }, (_, d) => from + d).join(', ');
    push(
      9,
      k > from
        ? `Stations ${all} are ruled out at once: from any of them the car reaches ${k} with no more fuel than from ${from}, as the way there never went below 0. Next start: ${start}`
        : `Station ${k} is ruled out. Next start: ${start}`,
      k > from
        ? `Станции ${all} отпадают все сразу: с любой из них машина приедет на ${k} не с большим запасом, чем от ${from}, ведь по дороге бак ни разу не уходил в минус. Следующий старт: ${start}`
        : `Станция ${k} отпадает. Следующий старт: ${start}`,
    );
    tank = 0;
    push(10, `Start over from station ${start} with an empty tank`, `Начинаем заново со станции ${start} с пустым баком`);
  }
  i = null;
  gain = null;
  answer = total >= 0;
  push(
    11,
    total >= 0
      ? `total = ${total} ≥ 0: there is fuel for the whole circle, so the start ${start} makes it round: return ${start}`
      : `total = ${total} < 0: there is not enough fuel for the whole circle: return -1`,
    total >= 0
      ? `total = ${total} ≥ 0: бензина хватает на весь круг, значит, со старта ${start} круг проходится: возвращаем ${start}`
      : `total = ${total} < 0: бензина на весь круг не хватает: возвращаем -1`,
  );
  return f;
}

// The drawing: rows of gas and cost per station, the gain under them with start and i, and the tank after each station.
const X0 = 70;
const CW = 34;
const STEP = 40;
const X = (k: number): number => X0 + k * STEP;

function render(v: View, lang: string): string {
  const ru = lang === 'ru';
  let s = '';
  s += text(8, 35, ru ? 'бензин' : 'gas', 'ts', 'start');
  s += text(8, 65, ru ? 'дорога' : 'cost', 'ts', 'start');
  s += text(8, 101, 'gain', 'th', 'start');
  s += text(8, 175, 'tank', 'th', 'start');
  GAINS.forEach((g, k) => {
    s += text(X(k) + CW / 2, 12, k, 'ts');
    s += text(X(k) + CW / 2, 35, GAS[k], 't');
    s += text(X(k) + CW / 2, 65, `−${COST[k]}`, 't');
    s += cell(X(k), 86, CW, 30, v.gains[k] ?? 'new', signed(g));
    const t = v.tanks[k];
    if (t) s += cell(X(k), 162, CW, 26, t[1], t[0]);
  });
  const marks = new Map<number, string[]>();
  if (v.start !== null) marks.set(v.start, ['start']);
  if (v.i !== null) marks.set(v.i, [...(marks.get(v.i) ?? []), 'i']);
  for (const [k, names] of marks) s += pointer(X(k) + CW / 2, 122, names.join(', '));
  return svg(196, s, ru ? `бензин [${GAS.join(', ')}], дорога [${COST.join(', ')}]` : `gas [${GAS.join(', ')}], cost [${COST.join(', ')}]`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'gas-station',
  pattern: 'greedy',
  titleRu: 'Заправочные станции',
  hook: T('When the tank runs dry at i, restart at i + 1; a non-negative total makes it work: O(n).', 'Если бак опустел на станции i, начинаем с i + 1; при общем остатке ≥ 0 ответ есть, O(n).'),
  label: T('Reset the start', 'Сброс старта'),
  retold: T(
    `Gas stations stand on a circular road. Station k gives gas[k] units of fuel, and the road from it to the next station takes cost[k]. The car starts at some station with an empty tank. Find the station from which it can drive the whole circle, or return -1 if there is none; if there is one, it is the only one. Our example: gas [${GAS.join(', ')}], cost [${COST.join(', ')}] — the answer is 3.`,
    `На кольцевой дороге стоят заправки. Станция k даёт gas[k] единиц бензина, а дорога от неё до следующей стоит cost[k]. Машина стартует с какой-то станции с пустым баком. Найдите станцию, с которой можно проехать весь круг, или верните -1, если такой нет; если она есть, то одна. Наш пример: gas [${GAS.join(', ')}], cost [${COST.join(', ')}] — ответ 3.`,
  ),
  example: T(
    `gas [${GAS.join(', ')}], cost [${COST.join(', ')}]. gain is what a station adds to the tank after its road; tank is the fuel on leaving each station on the trip from start.`,
    `gas [${GAS.join(', ')}], cost [${COST.join(', ')}]. gain — сколько станция добавляет в бак за вычетом своей дороги; tank — бензин при выезде с каждой станции на пути от start.`,
  ),
  why: {
    en: [
      'If the car starting at start runs dry right after station i, no station between them works either: it would reach i with only part of the same fuel, and every part before it added ≥ 0. So the next start to try is i + 1, and no station is tried twice.',
      'If total ≥ 0, the circle has enough fuel in all. The trip from the last start to the end never runs dry, and what it has left covers the stretch before start, which lost exactly what the rest gained.',
      'If total < 0, no start can help: the circle burns more than it gives.',
    ],
    ru: [
      'Если машина от start осталась без бензина сразу после станции i, то ни одна станция между ними тоже не подходит: на i она приехала бы лишь с частью того же бензина, а каждый кусок до неё добавлял ≥ 0. Поэтому следующий старт — i + 1, и ни одна станция не проверяется дважды.',
      'Если total ≥ 0, бензина на круг хватает в сумме. Путь от последнего start до конца ни разу не уходит в минус, а оставшийся запас покрывает отрезок до start, который потерял ровно столько, сколько набрал остальной круг.',
      'Если total < 0, никакой старт не поможет: круг сжигает больше, чем даёт.',
    ],
  },
  complexity: T(
    'Time O(n): one pass over the stations, each looked at once. Memory O(1): only total, tank and start. Trying every start would take O(n²).',
    'Время O(n): один проход, каждая станция просматривается один раз. Память O(1): только total, tank и start. Перебор всех стартов занял бы O(n²).',
  ),
  code: [
    'function canCompleteCircuit(gas, cost):',
    '    total = 0',
    '    tank = 0',
    '    start = 0',
    '    for i from 0 to len(gas) - 1:',
    '        gain = gas[i] - cost[i]',
    '        total = total + gain',
    '        tank = tank + gain',
    '        if tank < 0:',
    '            start = i + 1  // none of start..i works',
    '            tank = 0',
    '    return start if total >= 0 else -1',
  ],
  legend: [
    ['new', T('not reached', 'ещё не дошли')],
    ['fr', T('on the trip from start', 'на пути от start')],
    ['cur', T('station i', 'станция i')],
    ['out', T('ruled out as a start', 'не годится как старт')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render,
  check(fs) {
    // Drive the circle from every station.
    let want = -1;
    for (let s0 = 0; s0 < N && want < 0; s0++) {
      let fuel = 0;
      let ok = true;
      for (let d = 0; d < N && ok; d++) {
        fuel += GAINS[(s0 + d) % N] ?? 0;
        ok = fuel >= 0;
      }
      if (ok) want = s0;
    }
    const last = fs.at(-1);
    const total = Number(last?.vars.find(([k]) => k === 'total')?.[1]);
    const got = total >= 0 ? Number(last?.vars.find(([k]) => k === 'start')?.[1]) : -1;
    return last?.line === 11 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
