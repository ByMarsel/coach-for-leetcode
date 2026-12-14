// 12. Integer to Roman, on our own example: take the biggest value of the table that still fits, again and again. The
// table holds the six subtracted pairs (CM, CD, XC, XL, IX, IV) next to the plain symbols, so greed never writes four
// of a kind: 394 skips CD and takes C three times, and 94 is XC in one piece, not LXXXX.
import { T, W, cell, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUM = 2894;
const TABLE: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];
// The table in two rows of cells, M to XC and L to I, each value over its symbol.
const PER_ROW = 7;
const CW = 40;
const GAP = 8;
const X0 = (W - (PER_ROW * CW + (PER_ROW - 1) * GAP)) / 2;
const cellX = (k: number): number => X0 + (k % PER_ROW) * (CW + GAP);
const cellY = (k: number): number => (k < PER_ROW ? 22 : 76);

type View = { table: CellState[]; num: number; out: string[]; fresh: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let num = NUM;
  let out: string[] | null = null;
  let value: number | null = null;
  let symbol: string | null = null;
  let at: number | null = null;
  const used = new Set<number>();
  let fresh = false;
  let over = false;
  const vars = (): [string, string][] => [
    ['num', String(num)],
    ['out', out === null ? '–' : `"${out.join('')}"`],
    ['value', value === null ? '–' : String(value)],
    ['symbol', symbol === null ? '–' : symbol],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        table: TABLE.map((_, k): CellState => {
          if (over) return used.has(k) ? 'done' : 'out';
          if (k === at) return 'cur';
          if (at !== null && k < at) return used.has(k) ? 'done' : 'out';
          return 'new';
        }),
        num,
        out: [...(out ?? [])],
        fresh,
      },
    });
  };

  out = [];
  push(1, `Nothing written yet; num = ${NUM}`, `Пока ничего не записано; num = ${NUM}`);
  for (const [k, [v, sym]] of TABLE.entries()) {
    at = k;
    value = v;
    symbol = sym;
    fresh = false;
    push(2, `Next in the table: ${sym} = ${v}`, `Следующее в таблице: ${sym} = ${v}`);
    let times = 0;
    while (num >= v) {
      push(3, `${num} ≥ ${v}: ${sym} fits`, `${num} ≥ ${v}: ${sym} помещается`);
      out.push(sym);
      used.add(k);
      fresh = true;
      times++;
      push(4, `Write ${sym}: out = "${out.join('')}"`, `Пишем ${sym}: out = «${out.join('')}»`);
      const old = num;
      num -= v;
      push(5, `num = ${old} − ${v} = ${num}`, `num = ${old} − ${v} = ${num}`);
      fresh = false;
    }
    if (sym === 'CD' && num >= 100)
      push(
        3,
        `${num} < ${v}: CD does not fit, so the hundreds go as C, one by one`,
        `${num} < ${v}: CD не помещается, значит, сотни пойдут по одной C`,
      );
    else if (sym === 'XC' && times)
      push(
        3,
        `${num} < ${v}: done with XC. ${v} went in one piece: L and four X would break the rule of at most three in a row`,
        `${num} < ${v}: с XC всё. ${v} записано одним куском: L и четыре X нарушили бы правило «не больше трёх подряд»`,
      );
    else
      push(
        3,
        times ? `${num} < ${v}: no more ${sym}` : `${num} < ${v}: ${sym} does not fit, skip it`,
        times ? `${num} < ${v}: больше ${sym} не помещается` : `${num} < ${v}: ${sym} не помещается, пропускаем`,
      );
  }
  at = null;
  value = null;
  symbol = null;
  over = true;
  push(6, `Return "${out.join('')}"`, `Возвращаем «${out.join('')}»`);
  return f;
}

// Standard Roman digits, one decimal place at a time: a separate way to the same answer.
const byDigits = (n: number): string => {
  const ones = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  const tens = ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'];
  const hundreds = ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'];
  return 'M'.repeat(Math.floor(n / 1000)) + hundreds[Math.floor(n / 100) % 10] + tens[Math.floor(n / 10) % 10] + ones[n % 10];
};

const walkthrough: Walkthrough<View> = {
  slug: 'integer-to-roman',
  pattern: 'greedy',
  titleRu: 'Перевод целого числа в римское',
  hook: T('Greedily take the biggest value that fits, with CM, IV and the other pairs in the table: O(1).', 'Жадно берём наибольшее значение, что помещается; пары CM, IV и другие есть в таблице — O(1).'),
  label: T('Biggest piece first', 'Сначала самое крупное'),
  retold: T(
    `Write a whole number from 1 to 3999 in Roman numerals. I, V, X, L, C, D and M are 1, 5, 10, 50, 100, 500 and 1000, written from the biggest down and added up. A symbol may repeat at most three times; for 4, 9, 40, 90, 400 and 900 a smaller symbol goes before a bigger one and is taken away: IV, IX, XL, XC, CD, CM. Our example: ${NUM} — the answer is "${byDigits(NUM)}".`,
    `Запишите целое число от 1 до 3999 римскими цифрами. I, V, X, L, C, D и M — это 1, 5, 10, 50, 100, 500 и 1000, они пишутся от больших к меньшим и складываются. Один символ подряд — не больше трёх раз; для 4, 9, 40, 90, 400 и 900 меньший символ ставится перед большим и вычитается: IV, IX, XL, XC, CD, CM. Наш пример: ${NUM} — ответ «${byDigits(NUM)}».`,
  ),
  example: T(
    `${NUM}. On top is the table from the biggest value down, the subtracted pairs among the plain symbols; below, what is left of num and the symbols written so far.`,
    `${NUM}. Сверху — таблица от большего к меньшему, пары с вычитанием стоят среди обычных символов; ниже — остаток num и уже записанные символы.`,
  ),
  why: {
    en: [
      'With only the symbols below a value, a correct numeral stays under that value: below CM = 900 the most is DCCCXCIX = 899. So when a value fits, the numeral has to take it now; the smaller ones cannot make it up.',
      'The pairs CM, CD, XC, XL, IX and IV are in the table as values of their own. Thanks to them greed never needs four of a kind: 94 becomes XC + IV, not LXXXX + IIII.',
      'num only shrinks, and the table is walked once from the top, so the symbols come out from the biggest down, as Roman numerals require.',
    ],
    ru: [
      'Одними символами меньше какого-то значения правильная запись до него не дотягивает: меньше CM = 900 самое большое — DCCCXCIX = 899. Поэтому если значение помещается, запись обязана взять его сейчас: меньшие его не наберут.',
      'Пары CM, CD, XC, XL, IX и IV стоят в таблице как отдельные значения. Благодаря им жадности не нужны четыре одинаковых символа: 94 — это XC + IV, а не LXXXX + IIII.',
      'num только уменьшается, а таблица проходится один раз сверху вниз, поэтому символы выходят от больших к меньшим, как и требует римская запись.',
    ],
  },
  complexity: T(
    'Time O(1): the table has 13 values, and no symbol is written more than three times in a row, so at most 15 symbols come out. Memory O(1) besides the answer.',
    'Время O(1): в таблице 13 значений, и ни один символ не пишется больше трёх раз подряд, поэтому символов выходит не больше 15. Память O(1), не считая ответа.',
  ),
  code: [
    'function intToRoman(num):',
    '    out = ""',
    '    for each (value, symbol) in table:  // 1000 M, 900 CM, 500 D, 400 CD, …, 4 IV, 1 I',
    '        while num >= value:',
    '            out = out + symbol',
    '            num = num - value',
    '    return out',
  ],
  legend: [
    ['new', T('not tried yet', 'ещё не пробовали')],
    ['cur', T('value being tried', 'пробуем это значение')],
    ['done', T('used', 'использовано')],
    ['out', T('did not fit', 'не поместилось')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    TABLE.forEach(([v, sym], k) => {
      s += text(cellX(k) + CW / 2, cellY(k) - 10, v, 'ts');
      s += cell(cellX(k), cellY(k), CW, 30, view.table[k] ?? 'new', sym);
    });
    s += text(8, 134, 'num', 'th', 'start') + text(60, 134, view.num, 'th', 'start');
    s += row('out', view.out.map((sym, k): [string, CellState] => [sym, view.fresh && k === view.out.length - 1 ? 'cur' : 'done']), 152, { x0: 60, w: 26, gap: 3 });
    return svg(192, s, lang === 'ru' ? `число ${NUM}` : `number ${NUM}`);
  },
  check(fs) {
    const want = byDigits(NUM);
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'out')?.[1];
    return last?.line === 6 && got === `"${want}"` ? { ok: true } : { ok: false, msg: `returned ${got}, digit by digit ${want}` };
  },
};

export default walkthrough;
