// 525. Contiguous Array, on our own example: a 1 counts as +1, a 0 as -1, and equal balances at two ends mean
// as many 0s as 1s between them. The map keeps the first index of each balance: balance 1 comes back at index 4,
// first[1] stays 2, and that is what gives the answer 6 at index 8.
import { T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [0, 1, 1, 0, 1, 1, 1, 0, 0];
const N = NUMS.length;
const STEP = 29;
const CW = 23;
const PW = 24;
// The balance after nums[0..j-1] sits in the gap before nums[j]; gap 0 is index -1 of the map.
const gapX = (j: number): number => 78 + j * STEP;
const showMap = (m: Map<number, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : show(null));

type View = {
  nums: CellState[];
  balances: [number | null, CellState][];
  // The subarray with as many 0s as 1s, as gaps: from the gap after the first index to the gap after i.
  bracket: [number, number] | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let best: number | null = null;
  let balance: number | null = null;
  let first: Map<number, number> | null = null;
  let i: number | null = null;
  // Balances at every gap reached so far.
  const B: number[] = [];
  const vars = (): [string, string][] => [
    ['best', show(best)],
    ['balance', show(balance)],
    ['first', showMap(first)],
    ['i', show(i)],
  ];
  // match: the index first[balance] when the balance was seen before; found: draw its subarray.
  const view = ({ match = null, found = false, end = false }: { match?: number | null; found?: boolean; end?: boolean } = {}): View => {
    const from = match === null ? null : match + 1;
    const now = i === null ? null : B.length - 1;
    return {
      nums: NUMS.map((_, k): CellState => {
        if (end) return 'fr';
        if (i === null) return 'new';
        if (found && from !== null && k >= from && k <= i) return 'done';
        return k === i ? 'cur' : k < i ? 'fr' : 'new';
      }),
      balances: Array.from({ length: N + 1 }, (_, j): [number | null, CellState] => {
        const v = B[j];
        if (v === undefined) return [null, 'new'];
        return [v, j === now && !end ? 'cur' : j === from ? 'alt' : 'fr'];
      }),
      bracket: found && from !== null && now !== null ? [from, now] : null,
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  best = 0;
  push(1, view(), 'Nothing found yet: best = 0', 'Пока ничего не нашли: best = 0');
  balance = 0;
  B.push(0);
  push(2, view(), 'No numbers read yet: balance = 0', 'Ещё ни одного числа: balance = 0');
  first = new Map([[0, -1]]);
  push(
    3,
    view(),
    'Balance 0 is there before index 0, at -1: a subarray from the start can count too',
    'Баланс 0 был ещё до индекса 0, на -1: так посчитается и подмассив с самого начала',
  );
  for (i = 0; i < N; i++) {
    const x = NUMS[i] ?? 0;
    push(4, view(), `i = ${i}, nums[${i}] = ${x}`, `i = ${i}, nums[${i}] = ${x}`);
    const before = balance;
    balance += x === 1 ? 1 : -1;
    B.push(balance);
    if (x === 1) push(5, view(), `A 1 counts as +1: balance = ${before} + 1 = ${balance}`, `1 считаем за +1: balance = ${before} + 1 = ${balance}`);
    else push(6, view(), `A 0 counts as -1: balance = ${before} - 1 = ${balance}`, `0 считаем за -1: balance = ${before} - 1 = ${balance}`);
    const j = first.get(balance);
    if (j !== undefined) {
      push(
        7,
        view({ match: j }),
        j === -1
          ? `Balance ${balance} is in first at -1, before index 0: from the start to index ${i} there are as many 0s as 1s`
          : `Balance ${balance} is in first at index ${j}, and first[${balance}] does not move: from ${j + 1} to ${i} there are as many 0s as 1s`,
        j === -1
          ? `Баланс ${balance} есть в first на -1, до индекса 0: с начала по индекс ${i} нулей и единиц поровну`
          : `Баланс ${balance} есть в first на индексе ${j}, и first[${balance}] не сдвигаем: с ${j + 1} по ${i} нулей и единиц поровну`,
      );
      const length = i - j;
      const old = best;
      best = Math.max(best, length);
      const sub = `[${NUMS.slice(j + 1, i + 1).join(', ')}]`;
      const diff = `${i} - ${j < 0 ? `(${j})` : j} = ${length}`;
      push(
        8,
        view({ match: j, found: true }),
        best > old
          ? `${sub}: length ${diff}, longer than ${old}: best = ${best}`
          : `${sub}: length ${diff}, not longer than ${old}: best stays ${best}`,
        best > old
          ? `${sub}: длина ${diff}, длиннее ${old}: best = ${best}`
          : `${sub}: длина ${diff}, не длиннее ${old}: best остаётся ${best}`,
      );
    } else {
      first.set(balance, i);
      push(
        10,
        view(),
        `Balance ${balance} is new: remember its first index, first[${balance}] = ${i}`,
        `Баланс ${balance} новый: запоминаем первый индекс, first[${balance}] = ${i}`,
      );
    }
  }
  i = null;
  push(11, view({ end: true }), `The longest stretch is ${best} long: return ${best}`, `Самый длинный отрезок — длины ${best}: возвращаем ${best}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'contiguous-array',
  pattern: 'prefix-sums',
  titleRu: 'Самый длинный подмассив с равным числом 0 и 1',
  hook: T('Count 1 as +1 and 0 as -1; equal balances at two indices mean an even stretch: O(n) with a map.', 'Считаем 1 как +1, а 0 как -1; одинаковый баланс в двух точках даёт равный отрезок, O(n).'),
  retold: T(
    `You get an array of 0s and 1s. Find the length of the longest contiguous subarray with as many 0s as 1s. Our example: [${NUMS.join(', ')}] — the answer is 6: [0, 1, 1, 1, 0, 0] from index 3 to 8.`,
    `Дан массив из нулей и единиц. Нужно найти длину самого длинного непрерывного подмассива, в котором нулей и единиц поровну. Наш пример: [${NUMS.join(', ')}] — ответ 6: [0, 1, 1, 1, 0, 0] с индекса 3 по 8.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. Under the numbers is the balance: +1 for every 1 and -1 for every 0 so far; it stands before the next number.`,
    `[${NUMS.join(', ')}]. Под числами — баланс: +1 за каждую 1 и -1 за каждый 0 до этого места; он стоит перед следующим числом.`,
  ),
  why: {
    en: [
      'Count a 1 as +1 and a 0 as -1. A stretch has as many 0s as 1s exactly when its sum is 0, that is, when the running balance is the same at both of its ends.',
      'The longest stretch ending at i starts right after the first index with the same balance. So first keeps only the first index of each balance and is never overwritten: at index 4 balance 1 comes back, and first[1] stays 2.',
      'first starts with {0: -1}, balance 0 before index 0, so a stretch from the very start is counted too, as [0, 1] and [0, 1, 1, 0] are here.',
    ],
    ru: [
      'Считаем 1 за +1, а 0 за -1. В отрезке нулей и единиц поровну ровно тогда, когда его сумма 0, то есть когда баланс на двух его концах одинаковый.',
      'Самый длинный отрезок, который кончается на i, начинается сразу после первого индекса с тем же балансом. Поэтому first хранит для баланса только первый индекс и никогда его не перезаписывает: на индексе 4 баланс 1 возвращается, а first[1] остаётся 2.',
      'first начинается с {0: -1} — баланса 0 до индекса 0, поэтому считается и отрезок с самого начала, как здесь [0, 1] и [0, 1, 1, 0].',
    ],
  },
  complexity: T(
    'Time O(n): one pass, and a map lookup or store takes O(1) on average. Memory O(n): the balance stays between -n and n, one first index for each.',
    'Время O(n): один проход, а поиск и запись в словаре в среднем O(1). Память O(n): баланс лежит между -n и n, у каждого — один первый индекс.',
  ),
  code: [
    'function findMaxLength(nums):',
    '    best = 0',
    '    balance = 0',
    '    first = map {0: -1}  // balance → its first index',
    '    for i from 0 to len(nums) - 1:',
    '        if nums[i] == 1: balance = balance + 1',
    '        else: balance = balance - 1',
    '        if balance in first:',
    '            best = max(best, i - first[balance])',
    '        else:',
    '            first[balance] = i',
    '    return best',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('already seen', 'уже пройдено')],
    ['cur', T('current', 'текущее')],
    ['alt', T('the first time this balance was seen', 'где этот баланс был впервые')],
    ['done', T('as many 0s as 1s', 'нулей и единиц поровну')],
  ],
  frames,
  render(view) {
    let s = text(8, 33, 'nums', 'ts', 'start') + text(8, 76, 'balance', 'ts', 'start');
    view.nums.forEach((st, k) => {
      s += text(gapX(k) + 3 + CW / 2, 9, NUMS[k] === 1 ? '+1' : '-1', 'ts');
      s += cell(gapX(k) + 3, 18, CW, 30, st, NUMS[k]);
    });
    view.balances.forEach(([v, st], j) => (s += edge(gapX(j), 50, gapX(j), 60, 'new') + cell(gapX(j) - PW / 2, 62, PW, 28, st, v)));
    if (view.bracket) {
      const [a, b] = view.bracket;
      s += cell(gapX(a) - 1.5, 94, 3, 11, 'done') + cell(gapX(b) - 1.5, 94, 3, 11, 'done') + cell(gapX(a) - 1.5, 102, gapX(b) - gapX(a) + 3, 3, 'done');
    }
    return svg(114, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    let want = 0;
    for (let a = 0; a < N; a++) {
      let d = 0;
      for (let b = a; b < N; b++) if ((d += NUMS[b] === 1 ? 1 : -1) === 0) want = Math.max(want, b - a + 1);
    }
    const got = Number(fs.at(-1)?.vars.find(([k]) => k === 'best')?.[1]);
    const wrong = fs
      .map((fr) => fr.view.bracket)
      .find((br) => br && NUMS.slice(br[0], br[1]).reduce((d, v) => d + (v === 1 ? 1 : -1), 0) !== 0);
    if (wrong) return { ok: false, msg: `drawn subarray ${wrong} has unequal 0s and 1s` };
    return got === want ? { ok: true } : { ok: false, msg: `best ${got}, brute force ${want}` };
  },
};

export default walkthrough;
