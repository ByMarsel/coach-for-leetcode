// 155. Min Stack, on our own sequence of calls: every entry keeps the minimum of itself and everything below it.
// The minimum 3 is pushed twice, so after one 3 is popped getMin still says 3, and once both are gone it says 5
// at once: the entry on top already knows, nothing is searched.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

type Op = ['push', number] | ['pop'] | ['top'] | ['getMin'];
const OPS: Op[] = [['push', 5], ['push', 3], ['push', 7], ['push', 3], ['getMin'], ['pop'], ['getMin'], ['pop'], ['pop'], ['getMin'], ['top']];
const X0 = 84;
const CW = 34;
const GAP = 6;
const VAL_Y = 44;
const LOW_Y = 80;
const RET_Y = 128;

type Entry = { value: number; low: number };
type View = {
  call: string;
  ret: number | null;
  // Each entry with the state of its value cell and of its low cell.
  stack: [Entry, CellState, CellState][];
  returned: number[];
};

const callText = (op: Op): string => (op[0] === 'push' ? `push(${op[1]})` : `${op[0]}()`);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let stack: Entry[] | null = null;
  let x: number | null = null;
  let low: number | null = null;
  let call = 'MinStack()';
  const returned: number[] = [];
  const vars = (): [string, string][] => [
    ['stack', stack === null ? show(stack) : show(stack.map((e) => `(${e.value}, ${e.low})`))],
    ['x', show(x)],
    ['low', show(low)],
  ];
  type Marks = { readLow?: boolean; pushed?: boolean; popped?: Entry | null; ret?: 'value' | 'low' | null };
  const push = (line: number, en: string, ru: string, { readLow = false, pushed = false, popped = null, ret = null }: Marks = {}): void => {
    const all = stack ?? [];
    const last = all.length - 1;
    const shown = all.map((e, k): [Entry, CellState, CellState] => {
      const isTop = k === last;
      const v: CellState = isTop && pushed ? 'cur' : isTop && ret === 'value' ? 'done' : 'fr';
      const l: CellState = isTop && pushed ? 'cur' : isTop && ret === 'low' ? 'done' : isTop && readLow ? 'cur' : 'fr';
      return [e, v, l];
    });
    if (popped) shown.push([popped, 'alt', 'alt']);
    const top = all[last];
    const r = ret === 'value' ? (top?.value ?? null) : ret === 'low' ? (top?.low ?? null) : null;
    if (r !== null) returned.push(r);
    f.push({ line, vars: vars(), cap: T(en, ru), view: { call, ret: r, stack: shown, returned: [...returned] } });
  };

  push(1, 'MinStack() is created: init runs once', 'Создаём MinStack(): init выполняется один раз');
  stack = [];
  push(2, 'An empty stack of pairs: each value will sit next to the minimum up to it', 'Пустой стек пар: рядом с каждым значением будет лежать минимум до него');
  for (const op of OPS) {
    call = callText(op);
    x = null;
    low = null;
    const top = stack.at(-1);
    if (op[0] === 'push') {
      x = op[1];
      push(3, `Call push(${x})`, `Вызываем push(${x})`);
      low = x;
      push(4, `Start with low = ${x}, the new value itself`, `Начинаем с low = ${x} — самого нового значения`);
      if (!top) {
        push(5, `The stack is empty: nothing is below, so ${x} is the minimum by itself`, `Стек пуст: ниже ничего нет, поэтому ${x} сам себе минимум`);
      } else {
        push(5, `The stack is not empty: the top's low ${top.low} is the minimum of everything below`, `Стек не пуст: low верхнего, ${top.low}, — минимум всего, что ниже`, {
          readLow: true,
        });
        low = Math.min(x, top.low);
        const en =
          x < top.low
            ? `min(${x}, ${top.low}) = ${low}: ${x} is smaller, a new minimum`
            : x === top.low
              ? `min(${x}, ${top.low}) = ${low}: the same value. This second ${x} gets a pair of its own`
              : `min(${x}, ${top.low}) = ${low}: ${x} is bigger, the minimum stays ${low}`;
        const ru =
          x < top.low
            ? `min(${x}, ${top.low}) = ${low}: ${x} меньше, новый минимум`
            : x === top.low
              ? `min(${x}, ${top.low}) = ${low}: столько же. Вторая ${x} получает свою пару`
              : `min(${x}, ${top.low}) = ${low}: ${x} больше, минимум остаётся ${low}`;
        push(6, en, ru, { readLow: true });
      }
      stack.push({ value: x, low });
      push(7, `Push (${x}, ${low}) onto the stack`, `Кладём (${x}, ${low}) в стек`, { pushed: true });
      continue;
    }
    if (op[0] === 'pop') {
      push(8, 'Call pop()', 'Вызываем pop()');
      const gone = stack.pop() as Entry;
      const next = stack.at(-1);
      push(
        9,
        `Remove (${gone.value}, ${gone.low}). The minimum below is ${next?.low}, already written in (${next?.value}, ${next?.low})`,
        `Убираем (${gone.value}, ${gone.low}). Минимум ниже — ${next?.low}, он уже записан в (${next?.value}, ${next?.low})`,
        { popped: gone },
      );
      continue;
    }
    if (op[0] === 'top') {
      push(10, 'Call top()', 'Вызываем top()');
      push(11, `Return the top's value: ${top?.value}`, `Возвращаем значение верхнего: ${top?.value}`, { ret: 'value' });
      continue;
    }
    push(12, 'Call getMin()', 'Вызываем getMin()');
    const values = stack.map((e) => e.value).join(', ');
    const n = returned.length;
    push(
      13,
      n === 0
        ? `Return the top's low: ${top?.low}, the smallest of ${values}`
        : n === 1
          ? `Return ${top?.low}: one 3 is gone, but the other is still below, and the top's low says so`
          : `Return ${top?.low}: both 3s are gone, and the top's low already holds ${top?.low}, nothing is searched`,
      n === 0
        ? `Возвращаем low верхнего: ${top?.low} — наименьшее из ${values}`
        : n === 1
          ? `Возвращаем ${top?.low}: одной 3 нет, но другая ещё ниже, и low верхнего это знает`
          : `Возвращаем ${top?.low}: обе 3 ушли, а в low верхнего уже лежит ${top?.low}, ничего не ищем`,
      { ret: 'low' },
    );
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'min-stack',
  pattern: 'stack',
  titleRu: 'Стек с минимумом',
  hook: T('Each entry keeps the minimum up to it, so getMin reads the top in O(1).', 'Каждая запись хранит минимум до себя, и getMin читает его с верха стека за O(1).'),
  label: T('Value + minimum', 'Значение + минимум'),
  retold: T(
    `Build a stack with push, pop and top that also answers getMin, the smallest value in it, and every call has to take O(1) time. pop, top and getMin are only called on a stack that is not empty. Our example: ${OPS.map(callText).join(', ')}. The four answers are 3, 3, 5 and 5.`,
    `Нужно написать стек с push, pop и top, который ещё отвечает getMin — наименьшее значение в нём, и каждый вызов должен работать за O(1). pop, top и getMin вызывают только у непустого стека. Наш пример: ${OPS.map(callText).join(', ')}. Четыре ответа: 3, 3, 5 и 5.`,
  ),
  example: T(
    `${OPS.map(callText).join(', ')}. Each column is one entry: its value on top, below it low, the minimum of that entry and all entries under it.`,
    `${OPS.map(callText).join(', ')}. Каждый столбец — одна запись: сверху значение, под ним low — минимум этой записи и всех под ней.`,
  ),
  why: {
    en: [
      'The entries under an entry never change while it is on the stack: they can only change after it is popped. So the low written when it was pushed stays right for as long as it stays.',
      'The low of a new entry is the smaller of its value and the low just below it, so getMin is the top\'s low: one lookup.',
      'A pop takes its low away with it, and the entry below already holds the minimum without it. That is why one minimum variable is not enough and a repeated minimum needs no counting.',
    ],
    ru: [
      'Пока запись лежит в стеке, всё под ней не меняется: измениться оно может только после того, как её снимут. Поэтому low, записанный при push, верен, пока запись в стеке.',
      'low новой записи — меньшее из её значения и low под ней, поэтому getMin — это low верхней записи: одно обращение.',
      'pop уносит свой low, а запись ниже уже хранит минимум без неё. Поэтому одной переменной для минимума мало, а повторяющийся минимум не нужно считать.',
    ],
  },
  complexity: T(
    'Time O(1) for every call: each one reads or changes only the top. Memory O(n) for n entries, two numbers each.',
    'Время O(1) на каждый вызов: он читает или меняет только верх. Память O(n) на n записей, по два числа в каждой.',
  ),
  code: [
    'class MinStack:',
    '    function init():',
    '        stack = empty stack of pairs (value, low)',
    '    function push(x):',
    '        low = x',
    '        if stack is not empty:',
    '            low = min(x, stack.last.low)',
    '        push (x, low) onto stack',
    '    function pop():',
    '        remove stack.last',
    '    function top():',
    '        return stack.last.value',
    '    function getMin():',
    '        return stack.last.low',
  ],
  legend: [
    ['fr', T('on the stack', 'в стеке')],
    ['cur', T('just pushed; low read by push', 'только что положили; low, который читает push')],
    ['alt', T('removed by pop', 'убрали через pop')],
    ['done', T('what the call returns', 'что возвращает вызов')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = text(8, 18, ru ? 'вызов' : 'call', 'th', 'start') + text(X0, 18, view.call, 'th', 'start');
    if (view.ret !== null) s += text(X0 + 84, 18, `→ ${view.ret}`, 'th', 'start');
    s += text(8, VAL_Y + 15, 'value', 'th', 'start') + text(8, LOW_Y + 15, 'low', 'th', 'start');
    if (!view.stack.length) s += text(X0, VAL_Y + 15, '—', 'ts', 'start');
    view.stack.forEach(([e, v, l], k) => {
      const x = X0 + k * (CW + GAP);
      s += cell(x, VAL_Y, CW, 30, v, e.value) + cell(x, LOW_Y, CW, 30, l, e.low);
    });
    // The popped entry is drawn to the right of the new top, so the top is marked above its column.
    const live = view.stack.filter(([, v]) => v !== 'alt').length;
    if (live) s += text(X0 + (live - 1) * (CW + GAP) + CW / 2, VAL_Y - 8, ru ? 'верх' : 'top', 'ts');
    s += text(8, RET_Y + 15, ru ? 'ответы' : 'returned', 'th', 'start');
    s += text(X0, RET_Y + 15, view.returned.length ? view.returned.join(', ') : '—', view.returned.length ? 't' : 'ts', 'start');
    return svg(RET_Y + 32, s, OPS.map(callText).join(', '));
  },
  check(fs) {
    // Brute force: a plain array, with the minimum found by scanning all of it on every getMin.
    const a: number[] = [];
    const want: number[] = [];
    for (const op of OPS) {
      if (op[0] === 'push') a.push(op[1]);
      else if (op[0] === 'pop') a.pop();
      else if (op[0] === 'top') want.push(a[a.length - 1] ?? NaN);
      else want.push(Math.min(...a));
    }
    const got = fs.at(-1)?.view.returned;
    if (show(want) !== show([3, 3, 5, 5])) return { ok: false, msg: `the captions expect 3, 3, 5, 5; brute force ${show(want)}` };
    return show(got) === show(want) ? { ok: true } : { ok: false, msg: `returned ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
