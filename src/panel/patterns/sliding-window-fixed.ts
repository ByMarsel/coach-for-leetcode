import { T, svg, text, array, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const NUMS = [2, 1, 5, 1, 3, 2];
const K = 3;
const list = (a: number[]): string => `[${a.join(', ')}]`;

type View = { states: CellState[]; ptrs: [number | null, string][]; sum: string; best: string };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let sum: number | null = null;
  let i: number | null = null;
  let best: number | null = null;
  let right: number | null = null;
  let bestAt = 0;
  const vars = (): [string, string][] => [['sum', show(sum)], ['i', show(i)], ['best', show(best)], ['right', show(right)]];
  // lo..hi is the window on screen; cells before lo have left it.
  const view = (
    lo: number,
    hi: number,
    { inc = -1, dec = -1, sumNote = show(sum), bestNote = show(best) }: { inc?: number; dec?: number; sumNote?: string; bestNote?: string } = {},
  ): View => ({
    states: NUMS.map((_, j) => (j === inc ? 'cur' : j === dec ? 'alt' : j >= lo && j <= hi ? 'fr' : j < lo ? 'out' : 'new')),
    ptrs: right === null ? [[i, 'i']] : [[right - K, 'right - k'], [right, 'right']],
    sum: sumNote,
    best: bestNote,
  });
  const push = (line: number, v: View, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: v });

  sum = 0;
  push(1, view(0, -1), 'Start with an empty sum: sum = 0', 'Начинаем с нулевой суммы: sum = 0');
  for (let j = 0; j < K; j++) {
    i = j;
    const x = NUMS[j] ?? 0;
    push(2, view(0, j - 1), `Build the first window: take nums[${j}] = ${x}`, `Собираем первое окно: берём nums[${j}] = ${x}`);
    const before = sum;
    sum += x;
    push(3, view(0, j - 1, { inc: j, sumNote: `${before} + ${x} = ${sum}` }), `Add ${x}: sum = ${before} + ${x} = ${sum}`, `Прибавляем ${x}: sum = ${before} + ${x} = ${sum}`);
  }
  i = null;
  best = sum;
  const first = list(NUMS.slice(0, K));
  push(4, view(0, K - 1), `The first window ${first} sums to ${sum}: best = ${best}`, `Первое окно ${first} даёт ${sum}: best = ${best}`);
  for (let r = K; r < NUMS.length; r++) {
    right = r;
    const x = NUMS[r] ?? 0;
    const y = NUMS[r - K] ?? 0;
    push(
      5,
      view(r - K, r - 1),
      `Slide the window: ${x} at index ${r} comes in, ${y} at index ${r - K} goes out`,
      `Сдвигаем окно: входит ${x} с индексом ${r}, уходит ${y} с индексом ${r - K}`,
    );
    const before = sum;
    sum += x;
    push(
      6,
      view(r - K, r - 1, { inc: r, sumNote: `${before} + ${x} = ${sum}` }),
      `Add the incoming ${x}: sum = ${before} + ${x} = ${sum}`,
      `Прибавляем входящее число ${x}: sum = ${before} + ${x} = ${sum}`,
    );
    const mid = sum;
    sum -= y;
    const win = list(NUMS.slice(r - K + 1, r + 1));
    push(
      7,
      view(r - K + 1, r - 1, { inc: r, dec: r - K, sumNote: `${mid} - ${y} = ${sum}` }),
      `Subtract the outgoing ${y}: sum = ${mid} - ${y} = ${sum}, the sum of ${win}`,
      `Вычитаем уходящее число ${y}: sum = ${mid} - ${y} = ${sum}, это сумма ${win}`,
    );
    const prev = best;
    best = Math.max(best, sum);
    if (best > prev) bestAt = r - K + 1;
    push(
      8,
      view(r - K + 1, r, { bestNote: `max(${prev}, ${sum}) = ${best}` }),
      best > prev ? `${sum} beats ${prev}: best = ${best}` : `${sum} does not beat ${prev}: best stays ${best}`,
      best > prev ? `${sum} больше ${prev}: best = ${best}` : `${sum} не больше ${prev}: best остаётся ${best}`,
    );
  }
  const top = list(NUMS.slice(bestAt, bestAt + K));
  f.push({
    line: 9,
    vars: vars(),
    cap: T(`Every window is checked: return ${best}, the sum of ${top}`, `Все окна проверены: возвращаем ${best}, это сумма ${top}`),
    view: { states: NUMS.map((_, j) => (j >= bestAt && j < bestAt + K ? 'done' : 'new')), ptrs: [], sum: show(sum), best: show(best) },
  });
  return f;
}

const variant: Variant<View> = {
  id: 'fixed',
  label: T('Fixed size', 'Фиксированный размер'),
  example: T(
    `what is the largest sum of k = ${K} numbers in a row in ${list(NUMS)}? Answer: 9, from 5 + 1 + 3.`,
    `какую наибольшую сумму дают k = ${K} числа подряд в ${list(NUMS)}? Ответ: 9 — 5 + 1 + 3.`,
  ),
  idea: T(
    'The same, but the window keeps its size: each step one item comes in and one leaves. The answer for the window is adjusted from the last one, not counted again.',
    'То же, но размер окна не меняется: на каждом шаге один элемент входит и один выходит. Ответ для окна не считаем заново, а поправляем от предыдущего.',
  ),
  how: {
    en: [
      'Check that the window has a fixed length k: k numbers in a row, a substring as long as the pattern.',
      'Choose what to keep about the window so that one item in or out updates it in O(1): a running sum, a map of letter counts.',
      'Build the first window from the first k items and record the answer for it.',
      'Slide: add the item at right, remove the one at right - k, then update the answer. The same works for averages and for anagram windows with letter counts.',
    ],
    ru: [
      'Убедись, что длина окна фиксирована: k чисел подряд, подстрока длиной с образец.',
      'Реши, что хранить об окне, чтобы один вошедший или ушедший элемент обновлял это за O(1): текущую сумму, словарь счётчиков букв.',
      'Собери первое окно из первых k элементов и запиши для него ответ.',
      'Сдвигай: добавь элемент на right, убери элемент на right - k и обнови ответ. Так же считаются средние и окна-анаграммы со счётчиками букв.',
    ],
  },
  code: [
    'function maxSumOfK(nums, k):',
    '    sum = 0',
    '    for i from 0 to k - 1:',
    '        sum = sum + nums[i]',
    '    best = sum',
    '    for right from k to len(nums) - 1:',
    '        sum = sum + nums[right]',
    '        sum = sum - nums[right - k]',
    '        best = max(best, sum)',
    '    return best',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('window', 'окно')],
    ['cur', T('number coming in', 'входящее число')],
    ['alt', T('number going out', 'уходящее число')],
    ['out', T('left the window', 'вышло из окна')],
    ['done', T('best window', 'лучшее окно')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs });
    const s = text(8, 124, 'sum', 'th', 'start') + text(56, 124, view.sum, 't', 'start') + text(8, 148, 'best', 'th', 'start') + text(56, 148, view.best, 't', 'start');
    return svg(164, a.svg + s);
  },
  check(fs) {
    let brute = -Infinity;
    for (let s = 0; s + K <= NUMS.length; s++) brute = Math.max(brute, NUMS.slice(s, s + K).reduce((p, q) => p + q, 0));
    const got = Number(fs.at(-1)?.vars.find(([k]) => k === 'best')?.[1]);
    return got === brute ? { ok: true } : { ok: false, msg: `best ${got}, brute force ${brute}` };
  },
};

export default variant;
