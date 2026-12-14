// 67. Add Binary, on our own example: column addition from the lowest digit, where sum & 1 is the digit and sum >> 1 the carry.
// b runs out first, one column adds up to 3 (digit 1, carry 1), and the last carry makes the answer a digit longer.
import { T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const A = '1101';
const B = '111';
// One column more than the longer number: room for the last carry.
const COLS = Math.max(A.length, B.length) + 1;
const X0 = 104;
const CW = 30;
const GAP = 6;
// Column c counts from the right: 0 is the lowest digit.
const colX = (c: number): number => X0 + (COLS - 1 - c) * (CW + GAP);
const value = (s: string): number => (s ? parseInt(s, 2) : 0);

type View = {
  // The column being added, or null outside the loop.
  col: number | null;
  // How many columns are added already.
  added: number;
  // The carry that goes into each column, once it is known; 'alt' marks a carry just made.
  carries: [number, CellState][];
  out: string;
  outState: 'fr' | 'cur' | 'done';
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let i: number | null = null;
  let j: number | null = null;
  let carry: number | null = null;
  let sum: number | null = null;
  let out: string | null = null;
  let col: number | null = null;
  let added = 0;
  const carries: [number, CellState][] = [];
  const vars = (): [string, string][] => [
    ['i', show(i)],
    ['j', show(j)],
    ['carry', show(carry)],
    ['sum', show(sum)],
    ['out', out === null ? show(null) : `"${out}"`],
  ];
  const push = (line: number, en: string, ru: string, outState: View['outState'] = 'fr'): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { col, added, carries: carries.map(([v, s]) => [v, s]), out: out ?? '', outState } });
  };
  // A carry made on the step before is plain «known» from now on.
  const settle = (): void => carries.forEach((c) => (c[1] = 'fr'));

  i = A.length - 1;
  j = B.length - 1;
  push(1, `i and j start at the last digits, the lowest bits: a[${i}] = ${A[i]} and b[${j}] = ${B[j]}`, `i и j начинают с последних цифр, младших битов: a[${i}] = ${A[i]} и b[${j}] = ${B[j]}`);
  carry = 0;
  out = '';
  carries[0] = [0, 'fr'];
  push(2, 'Nothing to carry yet, and the answer is empty', 'Переносить пока нечего, ответ пустой');
  for (col = 0; ; col++) {
    settle();
    if (!(i >= 0 || j >= 0 || carry === 1)) {
      col = null;
      push(3, 'Both numbers are used up and carry = 0: the sum is complete', 'Оба числа кончились и carry = 0: сумма готова');
      break;
    }
    if (i < 0 && j < 0)
      push(
        3,
        `Both numbers are used up, but carry = 1: it becomes one more digit, so the answer is longer than both`,
        `Оба числа кончились, но carry = 1: он станет ещё одной цифрой, и ответ выйдет длиннее обоих чисел`,
      );
    else if (j < 0) push(3, `b is used up (j = ${j}), but a still has digits: keep going`, `b кончилось (j = ${j}), но в a ещё есть цифры: продолжаем`);
    else push(3, `Digits are left: column ${col} from the right`, `Цифры ещё есть: столбец ${col} справа`);
    sum = carry;
    push(4, `Start the column with the carry: sum = ${sum}`, `Начинаем столбец с переноса: sum = ${sum}`);
    if (i >= 0) {
      const d = Number(A[i]);
      sum += d;
      push(5, `Add a[${i}] = ${d}: sum = ${sum}`, `Прибавляем a[${i}] = ${d}: sum = ${sum}`);
    } else push(5, `i = ${i}: a has no digit here, so it adds nothing`, `i = ${i}: в a здесь цифры нет, ничего не прибавляем`);
    if (j >= 0) {
      const d = Number(B[j]);
      sum += d;
      push(6, `Add b[${j}] = ${d}: sum = ${sum}`, `Прибавляем b[${j}] = ${d}: sum = ${sum}`);
    } else push(6, `j = ${j}: b is shorter and has no digit here, so it adds nothing`, `j = ${j}: b короче, здесь цифры нет, ничего не прибавляем`);
    const s: number = sum;
    const bin = s.toString(2);
    out = String(s & 1) + out;
    added = col + 1;
    push(
      7,
      s >= 2
        ? `sum = ${s} = ${bin} in binary: its low bit ${s & 1} is the digit, written in front of out`
        : `sum = ${s}: it is the digit, written in front of out`,
      s >= 2
        ? `sum = ${s} = ${bin} в двоичной: младший бит ${s & 1} — это цифра, пишем её в начало out`
        : `sum = ${s}: это и есть цифра, пишем её в начало out`,
      'cur',
    );
    carry = s >> 1;
    if (col + 1 < COLS) carries[col + 1] = [carry, carry ? 'alt' : 'fr'];
    push(
      8,
      s === 3
        ? `${s} = 11: one 1 stays here, and the bit above it carries to the next column: carry = 1`
        : s === 2
          ? `${s} = 10: the bit above the digit carries to the next column: carry = 1`
          : `sum = ${s} < 2: nothing carries, carry = 0`,
      s === 3
        ? `${s} = 11: одна 1 остаётся здесь, а бит над ней переносится в следующий столбец: carry = 1`
        : s === 2
          ? `${s} = 10: бит над цифрой переносится в следующий столбец: carry = 1`
          : `sum = ${s} < 2: переносить нечего, carry = 0`,
    );
    i--;
    j--;
    push(9, `Move both one digit to the left: i = ${i}, j = ${j}`, `Сдвигаем обоих на цифру влево: i = ${i}, j = ${j}`);
  }
  push(
    10,
    `Return "${out}": ${value(A)} + ${value(B)} = ${value(out)}`,
    `Возвращаем "${out}": ${value(A)} + ${value(B)} = ${value(out)}`,
    'done',
  );
  return f;
}

// Digits of s placed in their columns, right-aligned: the last character is column 0.
const digits = (s: string, y: number, state: (c: number, d: string) => CellState): string =>
  [...s].map((d, k) => {
    const c = s.length - 1 - k;
    return cell(colX(c), y, CW, 30, state(c, d), d);
  }).join('');

const walkthrough: Walkthrough<View> = {
  slug: 'add-binary',
  pattern: 'bits',
  titleRu: 'Сложение двоичных чисел',
  hook: T('Add column by column from the right: sum & 1 is the digit, sum >> 1 the carry, O(n + m).', 'Складываем столбиком справа: sum & 1 — цифра, sum >> 1 — перенос, всего O(n + m).'),
  retold: T(
    `You get two binary numbers written as strings of 0s and 1s, maybe of different lengths. Return their sum, also as a binary string. Our example: a = "${A}" and b = "${B}" — the answer is "${(value(A) + value(B)).toString(2)}", that is ${value(A)} + ${value(B)} = ${value(A) + value(B)}.`,
    `Даны два двоичных числа строками из 0 и 1, возможно, разной длины. Нужно вернуть их сумму тоже двоичной строкой. Наш пример: a = "${A}" и b = "${B}" — ответ "${(value(A) + value(B)).toString(2)}", то есть ${value(A)} + ${value(B)} = ${value(A) + value(B)}.`,
  ),
  example: T(
    `a = "${A}", b = "${B}". Column addition from the right; the top row is the carry into each column.`,
    `a = "${A}", b = "${B}". Сложение столбиком справа налево; верхний ряд — перенос в каждый столбец.`,
  ),
  why: {
    en: [
      'A column adds at most three ones: two digits and the carry, so sum is 0, 1, 2 or 3, which is 00, 01, 10 or 11. Its low bit, sum & 1, is the digit of the answer, and the bit above it, sum >> 1, is the carry.',
      'A number that runs out simply adds 0, so a and b may have any lengths and the shorter one needs no padding.',
      'The loop also runs while carry = 1: in our example the last carry turns into the leading 1, and the answer is a digit longer than both numbers.',
    ],
    ru: [
      'В столбце складываются не больше трёх единиц: две цифры и перенос, поэтому sum равно 0, 1, 2 или 3, то есть 00, 01, 10 или 11. Младший бит, sum & 1, — цифра ответа, а бит над ним, sum >> 1, — перенос.',
      'Число, которое кончилось, просто прибавляет 0, поэтому длины a и b могут быть любыми, и короткое не нужно дополнять нулями.',
      'Цикл идёт и пока carry = 1: в нашем примере последний перенос становится старшей единицей, и ответ на цифру длиннее обоих чисел.',
    ],
  },
  complexity: T(
    'Time O(n + m): one pass over the digits of a and b, plus at most one more column for the last carry. Memory O(max(n, m)) for the answer itself; everything else is a few numbers.',
    'Время O(n + m): один проход по цифрам a и b и самое большее ещё один столбец для последнего переноса. Память O(max(n, m)) на сам ответ; остальное — несколько чисел.',
  ),
  code: [
    'function addBinary(a, b):',
    '    i = len(a) - 1; j = len(b) - 1',
    '    carry = 0; out = ""',
    '    while i >= 0 or j >= 0 or carry == 1:',
    '        sum = carry',
    '        if i >= 0: sum = sum + a[i]',
    '        if j >= 0: sum = sum + b[j]',
    '        out = (sum & 1) + out',
    '        carry = sum >> 1',
    '        i = i - 1; j = j - 1',
    '    return out',
  ],
  legend: [
    ['new', T('not added yet', 'ещё не сложили')],
    ['cur', T('the current column; the digit just written', 'текущий столбец; только что записанная цифра')],
    ['fr', T('added; a known carry', 'уже сложено; известный перенос')],
    ['alt', T('the carry just made for the next column', 'только что полученный перенос в следующий столбец')],
    ['done', T('the sum', 'сумма')],
  ],
  frames,
  render(view) {
    const state = (c: number): CellState => (c === view.col ? 'cur' : c < view.added ? 'fr' : 'new');
    const right = colX(0) + CW + 6;
    let s = text(8, 23, 'carry', 'th', 'start');
    view.carries.forEach(([v, st], c) => {
      // The carry into the column being added is part of it, even when no digits are left there.
      if (c < COLS) s += cell(colX(c) + 4, 10, CW - 8, 26, c === view.col ? 'cur' : st, v);
    });
    s += text(8, 61, 'a', 'th', 'start') + digits(A, 46, (c) => state(c)) + text(right, 61, `= ${value(A)}`, 't', 'start');
    s += text(8, 99, 'b', 'th', 'start') + digits(B, 84, (c) => state(c)) + text(right, 99, `= ${value(B)}`, 't', 'start');
    s += edge(colX(COLS - 1), 122, colX(0) + CW, 122);
    s += text(8, 145, 'out', 'th', 'start');
    if (!view.out) s += text(colX(0) + CW, 145, '—', 'ts', 'end');
    s += digits(view.out, 130, (c) => (view.outState === 'done' ? 'done' : view.outState === 'cur' && c === view.col ? 'cur' : 'fr'));
    if (view.out) s += text(right, 145, `= ${value(view.out)}`, 't', 'start');
    return svg(170, s, `"${A}" + "${B}"`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'out')?.[1];
    const want = `"${(value(A) + value(B)).toString(2)}"`;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
