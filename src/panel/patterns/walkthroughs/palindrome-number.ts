// 9. Palindrome Number, on our own example: the last digits of x are turned around into rev until rev catches up
// with what is left of x, so only half the number is read. 12321 has an odd length: its middle 3 ends up in rev, and rev / 10 drops it.
import { T, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const X = 12321;
const LEN = String(X).length;
const digitsOf = (n: number): number[] => (n === 0 ? [] : [...String(n)].map(Number));
const isPalindrome = (n: number): boolean => n >= 0 && String(n) === [...String(n)].reverse().join('');

// x: what is left of the number; rev: its last digits turned around; inRev: how many digits rev holds;
// dropped: how many digits x has lost; at: the step's place.
type View = { x: number; rev: number; inRev: number; dropped: number; at: 'start' | 'move' | 'compare' | 'end'; result: boolean | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let x: number | null = X;
  let rev: number | null = null;
  let inRev = 0;
  let dropped = 0;
  let result: boolean | null = null;
  const vars = (): [string, string][] => [['x', show(x)], ['rev', show(rev)]];
  const push = (line: number, at: View['at'], en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { x: x ?? 0, rev: rev ?? 0, inRev, dropped, at, result } });
  };

  push(
    1,
    'start',
    `x = ${X} is not negative and does not end in 0: a minus sign or a last 0 that cannot be first would rule it out at once`,
    `x = ${X} не отрицательное и не кончается на 0: минус или 0 в конце, которому не стать первой цифрой, сразу дали бы false`,
  );
  rev = 0;
  push(2, 'start', 'rev = 0: no digit is turned around yet', 'rev = 0: ни одну цифру ещё не развернули');
  for (;;) {
    if (!(x > rev)) {
      push(
        3,
        'compare',
        `x = ${x} ≤ rev = ${rev}: rev has reached the middle, half the digits are enough`,
        `x = ${x} ≤ rev = ${rev}: rev дошло до середины, половины цифр хватает`,
      );
      break;
    }
    push(3, 'start', `x = ${x} > rev = ${rev}: the middle is not reached yet`, `x = ${x} > rev = ${rev}: до середины ещё не дошли`);
    const d = x % 10;
    const before = rev;
    rev = rev * 10 + d;
    inRev++;
    push(
      4,
      'move',
      `The last digit of x, ${d}, goes to the right of rev: ${before} × 10 + ${d} = ${rev}`,
      `Последняя цифра x, ${d}, встаёт справа в rev: ${before} × 10 + ${d} = ${rev}`,
    );
    x = Math.floor(x / 10);
    dropped++;
    push(5, 'move', `Drop that digit from x: x = ${x}`, `Убираем эту цифру из x: x = ${x}`);
  }
  const even = x === rev;
  result = even || x === Math.floor(rev / 10);
  push(
    6,
    'end',
    even
      ? `x = rev = ${x}: the two halves match, ${X} is a palindrome`
      : `${x} ≠ ${rev}, but the length is odd and rev holds the middle digit ${rev % 10}: rev / 10 = ${Math.floor(rev / 10)} = x, so ${X} is a palindrome`,
    even
      ? `x = rev = ${x}: половины совпали, ${X} — палиндром`
      : `${x} ≠ ${rev}, но длина нечётная, и в rev попала средняя цифра ${rev % 10}: rev / 10 = ${Math.floor(rev / 10)} = x, значит, ${X} — палиндром`,
  );
  return f;
}

const X0 = 80;
const CW = 30;
const GAP = 6;

const walkthrough: Walkthrough<View> = {
  slug: 'palindrome-number',
  pattern: 'digits',
  titleRu: 'Число-палиндром',
  hook: T(
    'Turn the last half of the digits around with % 10 and / 10 and compare it with the first half, O(log n).',
    'Разворачиваем вторую половину цифр через % 10 и / 10 и сравниваем с первой, O(log n).',
  ),
  retold: T(
    `You get an integer x. Say whether it reads the same from left to right and from right to left; the follow-up asks to do it without turning x into a string. Our example: x = ${X} — the answer is ${isPalindrome(X)}.`,
    `Дано целое число x. Нужно сказать, читается ли оно одинаково слева направо и справа налево; дополнительно просят обойтись без перевода x в строку. Наш пример: x = ${X} — ответ ${isPalindrome(X)}.`,
  ),
  example: T(
    `x = ${X}. The last digits move from x to rev one by one until rev catches up with x.`,
    `x = ${X}. Последние цифры по одной переходят из x в rev, пока rev не догонит x.`,
  ),
  why: {
    en: [
      'x % 10 is the last digit of x and x / 10 drops it, so rev = rev × 10 + x % 10 builds the end of x turned around, with no string.',
      'The loop stops once x ≤ rev: then rev holds at least half of the digits. A palindrome has its first half equal to its last half turned around, so x = rev. With an odd length the middle digit lands in rev, and rev / 10 drops it.',
      'Turning around only half also keeps rev small: the whole number turned around could overflow 32 bits. A negative number or one ending in 0 (but not 0 itself) is never a palindrome and is ruled out first: without that check 10 would pass, since rev takes 0, then 1, x ends at 0, and 0 = 1 / 10.',
    ],
    ru: [
      'x % 10 — последняя цифра x, а x / 10 её отбрасывает, поэтому rev = rev × 10 + x % 10 собирает конец x в обратном порядке, без строк.',
      'Цикл останавливается, как только x ≤ rev: тогда в rev не меньше половины цифр. У палиндрома первая половина равна развёрнутой второй, значит, x = rev. При нечётной длине средняя цифра попадает в rev, и rev / 10 её убирает.',
      'Разворот только половины ещё и держит rev маленьким: всё число задом наперёд могло бы не влезть в 32 бита. Отрицательное число или число с 0 на конце (кроме самого 0) палиндромом не бывает, его отсекаем первым делом: без этой проверки прошло бы 10 — rev берёт 0, потом 1, x кончается на 0, и 0 = 1 / 10.',
    ],
  },
  complexity: T(
    'Time O(log n): one step per digit, and only half the digits are read. Memory O(1): two numbers.',
    'Время O(log n): шаг на цифру, и читается только половина цифр. Память O(1): два числа.',
  ),
  code: [
    'function isPalindrome(x):',
    '    if x < 0 or (x % 10 == 0 and x != 0): return false',
    '    rev = 0',
    '    while x > rev:',
    '        rev = rev * 10 + x % 10',
    '        x = floor(x / 10)',
    '    return x == rev or x == floor(rev / 10)',
  ],
  legend: [
    ['fr', T('a digit still in x', 'цифра, которая ещё в x')],
    ['cur', T('the digit being moved', 'цифра, которую переносим')],
    ['out', T('a digit moved to rev', 'цифра, которая ушла в rev')],
    ['alt', T('the middle digit, dropped by rev / 10', 'средняя цифра, её убирает rev / 10')],
    ['done', T('halves that match', 'совпавшие половины')],
  ],
  frames,
  render(view, lang) {
    const value = (v: number, y: number): string => text(X0 + LEN * (CW + GAP) + 4, y + 15, `= ${v}`, 't', 'start');
    const left = digitsOf(view.x);
    const matched = view.result === true;
    // x keeps its place: the digits already moved stay as faded cells on the right.
    // The digit just copied into rev is still the last one of x until x / 10 drops it.
    const copied = view.inRev > view.dropped;
    const xCells: [unknown, CellState][] = [
      ...left.map((v, k): [unknown, CellState] => [v, copied && k === left.length - 1 ? 'cur' : matched ? 'done' : 'fr']),
      ...[...String(X)].slice(LEN - view.dropped).map((v): [unknown, CellState] => [v, 'out']),
    ];
    let s = row('x', xCells, 8, { x0: X0, w: CW, gap: GAP });
    s += value(view.x, 8);
    const revDigits = view.inRev ? [...String(X)].slice(LEN - view.inRev).reverse().map(Number) : [];
    // With an odd length the last digit in rev is the middle one.
    const middle = matched && view.rev !== view.x;
    s += row(
      'rev',
      revDigits.map((v, k): [unknown, CellState] => {
        const lastOne = k === revDigits.length - 1;
        if (lastOne && copied) return [v, 'cur'];
        if (matched) return [v, lastOne && middle ? 'alt' : 'done'];
        return [v, 'fr'];
      }),
      58,
      { x0: X0, w: CW, gap: GAP, sub: lang === 'ru' ? 'с конца' : 'reversed' },
    );
    if (revDigits.length) s += value(view.rev, 58);
    if (view.result !== null) s += text(180, 122, `${view.result}`, 'th');
    return svg(136, s, `x = ${X}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.result;
    const want = isPalindrome(X);
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
