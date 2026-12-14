// 224. Basic Calculator, on our own example: keep the running result and the sign of the next number;
// at "(" save both on the stack and start fresh, at ")" multiply the inner result by the saved sign and add the
// saved result. Two minuses before nested brackets: the inner 5 turns into −5, then −2 turns into +2.
import { T, array, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const S = '12-(3-(4+1))+2';
const CW = 22;
const GAP = 2;
const VAR_Y = 92;
const STACK_Y = 140;
const RET_Y = 196;

type Saved = [number, 'result' | 'sign', CellState];
type View = {
  states: CellState[];
  ch: number | null;
  result: number;
  sign: number;
  num: number;
  // Which of result, sign and num this step changed.
  changed: string[];
  stack: Saved[];
  answer: number | null;
};

const num = (n: number): string => (n < 0 ? `−${-n}` : String(n));
const times = (a: number, b: number): string => `${num(a)} × ${b < 0 ? `(${num(b)})` : num(b)}`;
const plus = (a: number, b: number): string => (b < 0 ? `${num(a)} − ${num(-b)}` : `${num(a)} + ${num(b)}`);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let result: number | null = null;
  let sign: number | null = null;
  let n: number | null = null;
  let stack: number[] | null = null;
  let ch: number | null = null;
  // The index of each "(" still open, to light its pair at ")".
  const opens: number[] = [];
  const vars = (): [string, string][] => [
    ['s', `"${S}"`],
    ['ch', ch === null ? show(ch) : `'${S[ch]}'`],
    ['num', show(n)],
    ['sign', show(sign)],
    ['result', show(result)],
    ['stack', show(stack)],
  ];
  type Marks = { changed?: string[]; pushed?: number; popped?: Saved | null; open?: number | null; answer?: number | null };
  const push = (line: number, en: string, ru: string, { changed = [], pushed = 0, popped = null, open = null, answer = null }: Marks = {}): void => {
    const all = stack ?? [];
    const saved = all.map((v, k): Saved => [v, k % 2 === 0 ? 'result' : 'sign', k >= all.length - pushed ? 'cur' : 'fr']);
    if (popped) saved.push(popped);
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states: [...S].map((_, k): CellState => {
          if (answer !== null) return 'out';
          if (k === ch) return 'cur';
          if (k === open) return 'alt';
          return ch !== null && k < ch ? 'out' : 'new';
        }),
        ch: answer !== null ? null : ch,
        result: result ?? 0,
        sign: sign ?? 1,
        num: n ?? 0,
        changed,
        stack: saved,
        answer,
      },
    });
  };

  result = 0;
  sign = 1;
  n = 0;
  stack = [];
  push(1, 'Start: result 0, the next number counts with sign +1, no digits read, nothing saved', 'Начало: result 0, следующее число пойдёт со знаком +1, цифр нет, ничего не сохранено');
  for (let k = 0; k < S.length; k++) {
    ch = k;
    const c = S[k] ?? '';
    if (c >= '0' && c <= '9') {
      push(3, `Take '${c}': a digit`, `Берём '${c}': цифра`);
      const before = n;
      n = n * 10 + Number(c);
      push(
        4,
        before === 0 ? `num = ${n}` : `Another digit of the same number: num = ${before} × 10 + ${c} = ${n}`,
        before === 0 ? `num = ${n}` : `Ещё одна цифра того же числа: num = ${before} × 10 + ${c} = ${n}`,
        { changed: ['num'] },
      );
      continue;
    }
    if (c === '+' || c === '-') {
      push(5, `Take '${c}': the number before it is complete`, `Берём '${c}': число перед ним закончилось`);
      const before = result;
      const read = n;
      result = result + sign * read;
      n = 0;
      const how = `${plus(before, sign * read)} = ${num(result)}`;
      push(
        6,
        read === 0 ? `num is 0 (a ")" came before it): result stays ${num(result)}` : `Add it with its sign: result = ${how}, num = 0`,
        read === 0 ? `num = 0 (перед этим была ")"): result остаётся ${num(result)}` : `Добавляем его со знаком: result = ${how}, num = 0`,
        { changed: read === 0 ? [] : ['result', 'num'] },
      );
      sign = c === '+' ? 1 : -1;
      push(7, `The next number counts with sign = ${num(sign)}`, `Следующее число пойдёт со знаком sign = ${num(sign)}`, { changed: ['sign'] });
      continue;
    }
    if (c === '(') {
      push(8, `Take '(': a group starts`, `Берём '(': начинается группа`);
      stack.push(result, sign);
      opens.push(k);
      push(
        9,
        `Save result ${num(result)} and the sign ${num(sign)} in front of the bracket: they wait until it closes`,
        `Сохраняем result ${num(result)} и знак ${num(sign)} перед скобкой: они ждут, пока она закроется`,
        { pushed: 2 },
      );
      result = 0;
      sign = 1;
      push(10, 'Inside the bracket start fresh: result = 0, sign = 1', 'Внутри скобки начинаем заново: result = 0, sign = 1', { changed: ['result', 'sign'] });
      continue;
    }
    const open = opens.pop() ?? null;
    push(11, `Take ')': the group from index ${open} closes`, `Берём ')': закрывается группа с индекса ${open}`, { open });
    const before = result;
    const read = n;
    result = result + sign * read;
    n = 0;
    push(
      12,
      read === 0 ? `num is 0: the group's result is ${num(result)}` : `Finish the group: result = ${plus(before, sign * read)} = ${num(result)}, num = 0`,
      read === 0 ? `num = 0: результат группы ${num(result)}` : `Заканчиваем группу: result = ${plus(before, sign * read)} = ${num(result)}, num = 0`,
      { changed: read === 0 ? [] : ['result', 'num'], open },
    );
    const s = stack.pop() ?? 1;
    const inner = result;
    result = result * s;
    push(
      13,
      inner < 0 && s < 0
        ? `Pop the sign ${num(s)}: result = ${times(inner, s)} = ${num(result)}. A minus before a negative group makes it positive`
        : `Pop the sign ${num(s)} in front of the bracket: result = ${times(inner, s)} = ${num(result)}. The minus flips the whole group`,
      inner < 0 && s < 0
        ? `Снимаем знак ${num(s)}: result = ${times(inner, s)} = ${num(result)}. Минус перед отрицательной группой даёт плюс`
        : `Снимаем знак ${num(s)} перед скобкой: result = ${times(inner, s)} = ${num(result)}. Минус меняет знак всей группы`,
      { changed: ['result'], popped: [s, 'sign', 'alt'], open },
    );
    const r = stack.pop() ?? 0;
    const group = result;
    result = r + result;
    push(
      14,
      `Pop the result before the bracket, ${num(r)}: result = ${plus(r, group)} = ${num(result)}`,
      `Снимаем result до скобки, ${num(r)}: result = ${plus(r, group)} = ${num(result)}`,
      { changed: ['result'], popped: [r, 'result', 'alt'], open },
    );
  }
  ch = null;
  const answer = result + sign * n;
  push(
    15,
    `The string is over: add the last number, ${plus(result, sign * n)} = ${num(answer)}. Return ${num(answer)}`,
    `Строка кончилась: добавляем последнее число, ${plus(result, sign * n)} = ${num(answer)}. Возвращаем ${num(answer)}`,
    { answer },
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'basic-calculator',
  pattern: 'stack',
  titleRu: 'Базовый калькулятор',
  hook: T('Keep a running signed sum; at "(" push result and sign on a stack, pop them at ")": O(n).', 'Копим сумму со знаками; на «(» кладём result и знак в стек, на «)» достаём их — O(n).'),
  retold: T(
    `You get a correct expression as a string: non-negative integers, + and −, brackets and spaces; a minus may also stand before a number or a bracket on its own. Work out its value without any built-in eval. Our example: "${S}" — the answer is 16.`,
    `Дано правильное выражение строкой: неотрицательные целые числа, + и −, скобки и пробелы; минус может стоять и сам по себе перед числом или скобкой. Нужно вычислить его, не пользуясь встроенным eval. Наш пример: "${S}" — ответ 16.`,
  ),
  example: T(
    `"${S}". Under the string are result, the sign of the next number and num, the number being read; under them the stack, where each "(" saves the result and the sign in front of it.`,
    `"${S}". Под строкой — result, знак следующего числа и num — число, которое читаем; под ними стек, куда каждая "(" сохраняет result и знак перед ней.`,
  ),
  why: {
    en: [
      'With only + and −, the value is a sum of numbers, each with its sign. A number is added once it ends, at the next sign, at ")" or at the end of the string.',
      'A bracket is a sum of its own, so at "(" the outer result and the sign in front are saved and the inside starts from 0. At ")" the inner sum is multiplied by that sign and added back: the latest "(" is the first to close, so the saved pair is on top.',
      'A minus at the very start or right after "(" needs no special case: it adds num = 0 and sets the sign to −1.',
    ],
    ru: [
      'Когда есть только + и −, значение — это сумма чисел, каждое со своим знаком. Число прибавляем, как только оно кончилось: на следующем знаке, на ")" или в конце строки.',
      'Скобка — отдельная сумма, поэтому на "(" сохраняем внешний result и знак перед скобкой, а внутри считаем с 0. На ")" умножаем внутреннюю сумму на этот знак и прибавляем обратно: последняя "(" закрывается первой, поэтому нужная пара сверху.',
      'Минус в самом начале или сразу после "(" не требует особого случая: он прибавляет num = 0 и ставит знак −1.',
    ],
  },
  complexity: T(
    'Time O(n): each character is read once. Memory O(n): two numbers on the stack for every bracket open at once, at most n.',
    'Время O(n): каждый символ читаем один раз. Память O(n): по два числа в стеке на каждую одновременно открытую скобку, не больше n.',
  ),
  code: [
    'function calculate(s):',
    '    result = 0, sign = 1, num = 0, stack = empty stack',
    '    for each ch in s:',
    '        if ch is a digit:',
    '            num = num * 10 + digit(ch)',
    '        else if ch is "+" or ch is "-":',
    '            result = result + sign * num, num = 0',
    '            sign = 1 if ch is "+" else -1',
    '        else if ch is "(":',
    '            push result, then sign onto stack',
    '            result = 0, sign = 1',
    '        else if ch is ")":',
    '            result = result + sign * num, num = 0',
    '            result = result * pop from stack',
    '            result = result + pop from stack',
    '    return result + sign * num',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитан')],
    ['cur', T('ch, read now; what this step changed', 'ch, читаем сейчас; что изменил этот шаг')],
    ['out', T('read', 'уже прочитан')],
    ['fr', T('saved on the stack', 'сохранено в стеке')],
    ['alt', T('the "(" being closed; popped at ")"', '"(", которая закрывается; снято на ")"')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: [...S], states: view.states, y: 14, w: CW, gap: GAP, h: 34, index: false, ptrs: [[view.ch, 'ch']] });
    let s = a.svg;
    const box = (x: number, name: string, v: number): string =>
      text(x, VAR_Y + 15, name, 'th', 'start') + cell(x + name.length * 8 + 10, VAR_Y, 38, 30, view.changed.includes(name) ? 'cur' : 'fr', num(v));
    s += box(8, 'result', view.result) + box(132, 'sign', view.sign) + box(242, 'num', view.num);
    s += text(8, STACK_Y + 15, 'stack', 'th', 'start');
    if (!view.stack.length) s += text(70, STACK_Y + 15, '—', 'ts', 'start');
    view.stack.forEach(([v, kind, st], k) => {
      const x = 70 + k * 40;
      s += cell(x, STACK_Y, 36, 30, st, num(v)) + text(x + 18, STACK_Y + 42, kind === 'result' ? 'result' : ru ? 'знак' : 'sign', 'ts');
    });
    if (view.answer !== null) s += text(8, RET_Y + 15, 'return', 'th', 'start') + cell(70, RET_Y, 38, 30, 'done', num(view.answer));
    return svg(RET_Y + 36, s, `"${S}"`);
  },
  check(fs) {
    // Brute force: a recursive-descent parser that reads a term (a number, a bracket or a minus before one)
    // and folds + and − left to right.
    let i = 0;
    const expr = (): number => {
      let v = term();
      while (i < S.length && (S[i] === '+' || S[i] === '-')) {
        const op = S[i++];
        const t = term();
        v = op === '+' ? v + t : v - t;
      }
      return v;
    };
    const term = (): number => {
      if (S[i] === '-') {
        i++;
        return -term();
      }
      if (S[i] === '(') {
        i++;
        const v = expr();
        i++;
        return v;
      }
      let v = 0;
      while (i < S.length && (S[i] ?? '') >= '0' && (S[i] ?? '') <= '9') v = v * 10 + Number(S[i++]);
      return v;
    };
    const want = expr();
    const got = fs.at(-1)?.view.answer;
    if (want !== 16 || i !== S.length) return { ok: false, msg: `the retelling says 16, brute force ${want}` };
    return got === want ? { ok: true } : { ok: false, msg: `answer ${show(got)}, brute force ${want}` };
  },
};

export default walkthrough;
