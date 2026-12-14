// 66. Plus One, on our own example: the 1 is added at the last digit, two 9s turn into 0 and pass the carry on,
// and the 2 takes it as 3 and stops the loop, so the first digit is never looked at.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const DIGITS = [1, 2, 9, 9];
const want = (): number[] => [...String(Number(DIGITS.join('')) + 1)].map(Number);

// digits: the array as it is now; i: the digit looked at; changed: digits already rewritten; stopped: where the carry stopped.
type View = { digits: number[]; i: number | null; changed: number[]; stopped: number | null; final: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const digits = [...DIGITS];
  let i: number | null = null;
  const changed: number[] = [];
  let stopped: number | null = null;
  let final = false;
  const vars = (): [string, string][] => [['i', show(i)], ['digits', show(digits)]];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { digits: [...digits], i, changed: [...changed], stopped, final } });
  };

  for (i = digits.length - 1; i >= 0; i--) {
    const d = digits[i] ?? 0;
    push(
      1,
      i === digits.length - 1 ? `Adding 1 starts at the last digit, i = ${i}` : `The carry moves one digit to the left, i = ${i}`,
      i === digits.length - 1 ? `Единицу прибавляем к последней цифре, i = ${i}` : `Перенос идёт на цифру левее, i = ${i}`,
    );
    if (d < 9) {
      push(2, `digits[${i}] = ${d} < 9: it takes the 1 without a carry`, `digits[${i}] = ${d} < 9: единица помещается без переноса`);
      digits[i] = d + 1;
      changed.push(i);
      stopped = i;
      push(3, `${d} + 1 = ${d + 1}`, `${d} + 1 = ${d + 1}`);
      final = true;
      push(
        4,
        `Nothing is carried further, so the digits on the left stay as they are: return [${digits.join(', ')}]`,
        `Дальше переносить нечего, цифры левее остаются как были: возвращаем [${digits.join(', ')}]`,
      );
      return f;
    }
    push(2, `digits[${i}] = 9: 9 + 1 = 10 does not fit in one digit`, `digits[${i}] = 9: 9 + 1 = 10 не помещается в одну цифру`);
    digits[i] = 0;
    changed.push(i);
    push(5, 'The 0 of 10 stays here, and its 1 is carried to the left', '0 от 10 остаётся здесь, а его 1 переносится влево');
  }
  i = null;
  final = true;
  push(6, 'Every digit was 9: the carry becomes a new first digit', 'Все цифры были 9: перенос становится новой первой цифрой');
  return f;
}

const CW = 40;
const GAP = 10;
const X0 = (360 - DIGITS.length * CW - (DIGITS.length - 1) * GAP) / 2;

const walkthrough: Walkthrough<View> = {
  slug: 'plus-one',
  pattern: 'digits',
  titleRu: 'Плюс один',
  hook: T(
    'Add 1 from the last digit: each 9 becomes 0 and carries, the first digit under 9 ends it, O(n).',
    'Прибавляем 1 с конца: каждая 9 даёт 0 и перенос, первая цифра меньше 9 всё заканчивает, O(n).',
  ),
  retold: T(
    `You get a large non-negative integer as an array of its digits, the most significant first and with no leading zeros. Add 1 to it and return the result as an array of digits in the same way. Our example: digits = [${DIGITS.join(', ')}] — the answer is [${want().join(', ')}].`,
    `Дано большое неотрицательное число в виде массива цифр, старшая — первой, без ведущих нулей. Нужно прибавить к нему 1 и вернуть результат таким же массивом цифр. Наш пример: digits = [${DIGITS.join(', ')}] — ответ [${want().join(', ')}].`,
  ),
  example: T(
    `digits = [${DIGITS.join(', ')}]. The 1 is added at the right end and the carry walks to the left.`,
    `digits = [${DIGITS.join(', ')}]. Единицу прибавляем справа, перенос идёт влево.`,
  ),
  why: {
    en: [
      'It is column addition with the second number equal to 1: the carry into the last digit is 1, and into every other digit it is 1 only if the digit on its right was 9.',
      'A digit under 9 takes the 1 and gives no carry, so everything to its left is unchanged and the function can return at once: in our example the first digit 1 is never read.',
      'Only an array of 9s carries past the first digit, as [9, 9, 9] does: then every digit is 0 and the answer is a 1 followed by them, one digit longer.',
    ],
    ru: [
      'Это сложение в столбик, где второе число — 1: в последнюю цифру переносится 1, а в каждую другую — 1, только если цифра справа была 9.',
      'Цифра меньше 9 принимает единицу без переноса, поэтому всё левее неё не меняется, и функция сразу возвращает ответ: в нашем примере первую цифру 1 даже не читаем.',
      'За первую цифру перенос уходит, только если все цифры — 9, как в [9, 9, 9]: тогда все они становятся 0, а ответ — единица и за ней они, на цифру длиннее.',
    ],
  },
  complexity: T(
    'Time O(n): in the worst case, all 9s, every digit is rewritten once. Memory O(1) besides the answer: the digits change in place, and only the all-9s case makes a new array.',
    'Время O(n): в худшем случае, когда все цифры 9, каждая переписывается один раз. Память O(1) кроме ответа: цифры меняются на месте, новый массив нужен только когда все цифры 9.',
  ),
  code: [
    'function plusOne(digits):',
    '    for i from len(digits) - 1 down to 0:',
    '        if digits[i] < 9:',
    '            digits[i] = digits[i] + 1',
    '            return digits',
    '        digits[i] = 0',
    '    return [1] + digits',
  ],
  legend: [
    ['fr', T('a digit not looked at', 'цифра, до которой не дошли')],
    ['cur', T('the digit that gets the 1', 'цифра, к которой прибавляем 1')],
    ['alt', T('a 9 turned into 0, carrying 1', '9, ставшая 0, с переносом 1')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    view.digits.forEach((d, k) => {
      const x = X0 + k * (CW + GAP);
      const st: CellState = view.final
        ? 'done'
        : k === view.i
          ? 'cur'
          : view.changed.includes(k)
            ? 'alt'
            : 'fr';
      s += cell(x, 34, CW, 36, st, d);
      // The 1 coming into the digit looked at: the one added, or the carry from the right.
      if (k === view.i && !view.final) s += text(x + CW / 2, 24, '+1', 'ts');
    });
    const y = 96;
    if (view.final) s += text(180, y, lang === 'ru' ? `ответ: ${view.digits.join('')}` : `answer: ${view.digits.join('')}`, 'th');
    else if (view.i !== null) s += text(180, y, `i = ${view.i}`, 'th');
    return svg(y + 14, s, `[${DIGITS.join(', ')}] + 1`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'digits')?.[1];
    const w = show(want());
    return got === w ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${w}` };
  },
};

export default walkthrough;
