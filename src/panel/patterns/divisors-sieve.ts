import { T, svg, cell, text, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const N = 30;
const COLS = 10;

// prime: what is known of each number so far; p: the prime whose multiples are crossed out; just: crossed out this step.
type View = { prime: boolean[]; p: number | null; just: number[]; final: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const prime = Array.from({ length: N }, (_, k) => k >= 2);
  let p: number | null = null;
  let just: number[] = [];
  let final = false;
  let count: number | null = null;
  const vars = (): [string, string][] => [['p', show(p)], ['count', show(count)]];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { prime: [...prime], p, just: [...just], final } });
  };

  push(1, `Mark every number below ${N} as prime, except 0 and 1`, `Отмечаем все числа меньше ${N} как простые, кроме 0 и 1`);
  for (p = 2; ; p++) {
    just = [];
    if (p * p >= N) {
      push(
        2,
        `${p} × ${p} = ${p * p} ≥ ${N}: every composite number below ${N} has a divisor smaller than ${p}, so it is already crossed out`,
        `${p} × ${p} = ${p * p} ≥ ${N}: у каждого составного числа меньше ${N} есть делитель меньше ${p}, значит, оно уже вычеркнуто`,
      );
      break;
    }
    push(2, `p = ${p}: ${p} × ${p} = ${p * p} < ${N}`, `p = ${p}: ${p} × ${p} = ${p * p} < ${N}`);
    if (!prime[p]) {
      push(3, `${p} is crossed out: its multiples were crossed out with its divisor`, `${p} вычеркнуто: его кратные вычеркнули вместе с его делителем`);
      continue;
    }
    push(3, `${p} is still marked, so it is prime`, `${p} не вычеркнуто, значит, оно простое`);
    const ms: number[] = [];
    for (let m = p * p; m < N; m += p) ms.push(m);
    push(
      4,
      `m walks from ${p * p} in steps of ${p}: ${ms.join(', ')}`,
      `m идёт от ${p * p} с шагом ${p}: ${ms.join(', ')}`,
    );
    for (let m = p * p; m < N; m += p) {
      if (prime[m]) just.push(m);
      prime[m] = false;
    }
    push(
      5,
      `Cross out the multiples of ${p} from ${p * p}: smaller ones were crossed out by smaller primes`,
      `Вычёркиваем кратные ${p}, начиная с ${p * p}: меньшие уже вычеркнули меньшие простые`,
    );
  }
  just = [];
  p = null;
  final = true;
  count = prime.filter(Boolean).length;
  push(6, `${count} numbers are left marked: they are the primes below ${N}`, `Осталось ${count} отмеченных чисел — это простые меньше ${N}`);
  return f;
}

const CW = 30;
const GAP = 4;
const X0 = (360 - COLS * CW - (COLS - 1) * GAP) / 2;

const variant: Variant<View> = {
  id: 'sieve',
  label: T('Sieve', 'Решето'),
  example: T(`how many primes are there below ${N}? Answer: 10.`, `сколько простых чисел меньше ${N}? Ответ: 10.`),
  idea: T(
    'The same divisors, the other way round: instead of testing each number for divisors, take each prime and cross out its multiples. Whatever is never crossed out is prime. Use it when many numbers need checking at once.',
    'Те же делители, но наоборот: вместо того чтобы искать делители каждого числа, берём каждое простое и вычёркиваем его кратные. Что ни разу не вычеркнули — простое. Подходит, когда проверить нужно сразу много чисел.',
  ),
  how: {
    en: [
      'Keep an array of n flags, all true except 0 and 1.',
      'For each p while p × p < n: if p is still marked, cross out p × p, p × p + p, and so on.',
      'Start at p × p: a smaller multiple has a smaller prime factor and is already crossed out.',
      'The cost is about n log log n, nearly linear; the flags take n memory.',
    ],
    ru: [
      'Держи массив из n флагов, все true, кроме 0 и 1.',
      'Для каждого p, пока p × p < n: если p не вычеркнуто, вычеркни p × p, p × p + p и так далее.',
      'Начинай с p × p: у меньших кратных есть меньший простой делитель, они уже вычеркнуты.',
      'Это стоит около n log log n, почти линейно; флаги занимают n памяти.',
    ],
  },
  code: [
    'function countPrimes(n):',
    '    prime = [true] * max(n, 2), prime[0] = prime[1] = false',
    '    for p from 2 while p * p < n:',
    '        if prime[p]:',
    '            for m from p * p to n - 1 step p:',
    '                prime[m] = false',
    '    return count of true in prime',
  ],
  legend: [
    ['fr', T('still marked as prime', 'пока отмечено как простое')],
    ['alt', T('p, the prime being used', 'p — простое, которым вычёркиваем')],
    ['cur', T('crossed out just now', 'только что вычеркнуто')],
    ['out', T('crossed out', 'вычеркнуто')],
    ['done', T('a prime', 'простое число')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    for (let k = 0; k < N; k++) {
      const x = X0 + (k % COLS) * (CW + GAP);
      const y = 6 + Math.floor(k / COLS) * (CW + GAP);
      const st: CellState = view.just.includes(k)
        ? 'cur'
        : k === view.p
          ? 'alt'
          : !view.prime[k]
            ? 'out'
            : view.final
              ? 'done'
              : 'fr';
      s += cell(x, y, CW, CW, st, k);
    }
    const y = 6 + Math.ceil(N / COLS) * (CW + GAP) + 10;
    if (view.final) s += text(180, y, lang === 'ru' ? `простых: ${view.prime.filter(Boolean).length}` : `primes: ${view.prime.filter(Boolean).length}`, 'th');
    else if (view.p !== null) s += text(180, y, `p = ${view.p}`, 'th');
    return svg(y + 14, s);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'count')?.[1]);
    let want = 0;
    for (let k = 2; k < N; k++) {
      let ok = true;
      for (let d = 2; d < k; d++) if (k % d === 0) ok = false;
      if (ok) want++;
    }
    return last.line === 6 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default variant;
