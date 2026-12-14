// 20. Valid Parentheses, on our own example: the stack holds the closer each open bracket is waiting for,
// so a closer only has to equal the top. Two calls: one where the pairs nested inside vanish before "]" arrives,
// and one that reads to the end with a "(" still waiting, which the last line catches.
import { T, array, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const STRINGS = ['{[()()]}', '(()[]'];
const CLOSER: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
const X0 = 72;
const CW = 26;
const GAP = 3;
const ROW_Y = [14, 86];
const STACK_Y = 168;

type Row = { states: CellState[]; result: boolean | null };
type View = { rows: Row[]; active: number; ch: number | null; expect: [string, CellState][] };

const q = (c: string | undefined): string => `'${c ?? ''}'`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const results: (boolean | null)[] = STRINGS.map(() => null);
  let active = 0;
  let s: string | null = null;
  // Each entry: the closer that is expected and the index of the opener that waits for it.
  let expect: [string, number][] | null = null;
  let ch: number | null = null;
  let closed = new Set<number>();
  const vars = (): [string, string][] => [
    ['s', s === null ? show(s) : `"${s}"`],
    ['expect', expect === null ? show(expect) : show(expect.map(([c]) => q(c)))],
    ['ch', ch === null ? show(ch) : q(s?.[ch])],
  ];
  // mark: 'push' lights the closer just pushed, 'left' the ones never matched; popped is drawn beside the stack.
  const push = (line: number, en: string, ru: string, { mark = '' as '' | 'push' | 'pop' | 'left', popped = null as [string, number] | null } = {}): void => {
    const waiting = new Set((expect ?? []).map(([, k]) => k));
    const rows = STRINGS.map((str, r): Row => {
      if (r !== active) return { states: [...str].map((): CellState => (results[r] === null ? 'new' : 'out')), result: results[r] ?? null };
      const states = [...str].map((_, k): CellState => {
        if (k === ch) return 'cur';
        if (popped && k === popped[1]) return 'alt';
        if (closed.has(k)) return 'done';
        if (waiting.has(k)) return mark === 'left' ? 'alt' : 'fr';
        return 'new';
      });
      return { states, result: results[r] ?? null };
    });
    const stack = (expect ?? []).map(([c], k, all): [string, CellState] => [
      c,
      mark === 'left' ? 'alt' : mark === 'push' && k === all.length - 1 ? 'cur' : 'fr',
    ]);
    if (popped) stack.push([popped[0], 'alt']);
    f.push({ line, vars: vars(), cap: T(en, ru), view: { rows, active, ch: results[active] === null ? ch : null, expect: stack } });
  };

  for (const [r, str] of STRINGS.entries()) {
    active = r;
    s = str;
    ch = null;
    closed = new Set<number>();
    expect = [];
    push(
      1,
      r === 0 ? `First call, s = "${str}": nothing is expected yet` : `Second call, s = "${str}": a fresh, empty stack`,
      r === 0 ? `Первый вызов, s = "${str}": пока ничего не ждём` : `Второй вызов, s = "${str}": снова пустой стек`,
    );
    for (let k = 0; k < str.length; k++) {
      ch = k;
      const c = str[k] ?? '';
      const want = CLOSER[c];
      push(2, `Take ch = '${c}'`, `Берём ch = '${c}'`);
      if (want) {
        push(3, `'${c}' opens a pair`, `'${c}' открывает пару`);
        expect.push([want, k]);
        push(
          4,
          `Push '${want}', the closer this '${c}' waits for: it is now the first one expected`,
          `Кладём '${want}' — закрывающую, которую ждёт эта '${c}': теперь её ждём первой`,
          { mark: 'push' },
        );
        continue;
      }
      push(
        5,
        `'${c}' closes a pair. expect is not empty, so there is something to compare it with`,
        `'${c}' закрывает пару. expect не пуст, значит, есть с чем сравнить`,
      );
      const top = expect.pop() as [string, number];
      const nested = closed.size > 0 && [...closed].some((x) => x > top[1]);
      closed.add(top[1]);
      closed.add(k);
      push(
        7,
        nested
          ? `Pop '${top[0]}': the pairs inside are already gone, so the top is exactly what '${c}' closes. A match`
          : `Pop '${top[0]}': it equals ch, the newest open pair is closed`,
        nested
          ? `Снимаем '${top[0]}': пары внутри уже ушли, поэтому сверху ровно то, что закрывает '${c}'. Совпало`
          : `Снимаем '${top[0]}': совпадает с ch, самая новая открытая пара закрыта`,
        { popped: top },
      );
    }
    ch = null;
    const ok = expect.length === 0;
    results[r] = ok;
    const left = expect.map(([c]) => `'${c}'`).join(', ');
    const never = expect.map(([, k]) => `'${str[k]}' at index ${k}`).join(', ');
    const neverRu = expect.map(([, k]) => `'${str[k]}' на индексе ${k}`).join(', ');
    push(
      9,
      ok ? 'The string is over and nothing is expected: return true' : `The string is over, but ${left} is still expected: the ${never} never closed. Return false`,
      ok ? 'Строка кончилась, ничего не ждём: возвращаем true' : `Строка кончилась, а ${left} всё ещё ждём: ${neverRu} так и не закрылась. Возвращаем false`,
      ok ? {} : { mark: 'left' },
    );
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'valid-parentheses',
  pattern: 'stack',
  titleRu: 'Правильная скобочная последовательность',
  hook: T('Push the expected closer for every opener and match each closer against the top of the stack: O(n).', 'На каждую открывающую кладём в стек ожидаемую закрывающую и сверяем закрывающие с верхом — O(n).'),
  retold: T(
    `You get a string of the brackets ( ) [ ] { }. It is valid when every bracket is closed by one of its own kind and the pairs never cross: what opened last closes first. Our example, two calls: "${STRINGS[0]}" gives true and "${STRINGS[1]}" gives false, the first "(" is never closed.`,
    `Дана строка из скобок ( ) [ ] { }. Она правильная, если каждую скобку закрывает скобка того же вида и пары не перекрещиваются: что открыли последним, то и закрывают первым. Наш пример, два вызова: "${STRINGS[0]}" — true, "${STRINGS[1]}" — false, первую "(" так и не закрыли.`,
  ),
  example: T(
    `"${STRINGS[0]}" and "${STRINGS[1]}". Below the strings is the stack of closers still expected, newest on the right.`,
    `"${STRINGS[0]}" и "${STRINGS[1]}". Под строками — стек закрывающих, которые ещё ждём, самая новая справа.`,
  ),
  why: {
    en: [
      'Pairs cannot cross, so the bracket a closer must match is always the newest one still open: the top of the stack. Pushing the closer it waits for turns the check into one comparison.',
      'A matched pair is popped at once, so whatever was nested inside is gone before the outer closer arrives, and the outer opener is on top again.',
      'Two ways to fail need their own checks: a closer with nothing expected, and an opener still waiting when the string ends. That is why the last line asks whether the stack is empty.',
    ],
    ru: [
      'Пары не перекрещиваются, поэтому закрывающая должна подойти к самой новой ещё открытой скобке — к верху стека. Если класть закрывающую, которую она ждёт, проверка сводится к одному сравнению.',
      'Совпавшую пару сразу снимаем, поэтому всё вложенное уходит раньше, чем придёт внешняя закрывающая, и внешняя открывающая снова оказывается сверху.',
      'Две ошибки ловятся отдельно: закрывающая, когда ничего не ждём, и открывающая, которая всё ещё ждёт, когда строка кончилась. Поэтому последняя строка спрашивает, пуст ли стек.',
    ],
  },
  complexity: T(
    'Time O(n): each bracket is pushed or popped once. Memory O(n): a string of only openers puts all of them on the stack.',
    'Время O(n): каждую скобку кладём или снимаем один раз. Память O(n): если в строке одни открывающие, в стеке окажутся все.',
  ),
  code: [
    'function isValid(s):',
    '    expect = empty stack',
    '    for each ch in s:',
    '        if ch is ( or [ or {:',
    '            push closerOf(ch) onto expect',
    '        else if expect is empty:',
    '            return false',
    '        else if pop from expect is not ch:',
    '            return false',
    '    return expect is empty',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитана')],
    ['cur', T('ch, read now; a closer just pushed', 'ch, читаем сейчас; только что положенная закрывающая')],
    ['fr', T('open, its closer is expected', 'открыта, её закрывающую ждём')],
    ['alt', T('popped to compare; never closed', 'сняли для сравнения; так и не закрыта')],
    ['done', T('closed in a pair', 'закрыта в паре')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = '';
    view.rows.forEach((r, i) => {
      const y = ROW_Y[i] ?? 0;
      const str = STRINGS[i] ?? '';
      const a = array({ values: [...str], states: r.states, y, w: CW, gap: GAP, h: 34, index: false, x0: X0, ptrs: i === view.active ? [[view.ch, 'ch']] : [] });
      s += text(8, y + 17, ru ? `вызов ${i + 1}` : `call ${i + 1}`, 'th', 'start') + a.svg;
      if (r.result !== null) s += text(a.X(str.length - 1) + CW + 10, y + 17, r.result ? 'true' : 'false', 'th', 'start');
    });
    s += text(8, STACK_Y + 15, 'expect', 'th', 'start');
    if (!view.expect.length) s += text(X0, STACK_Y + 15, '—', 'ts', 'start');
    view.expect.forEach(([c, st], k) => (s += cell(X0 + k * (CW + GAP), STACK_Y, CW, 30, st, c)));
    if (view.expect.length) s += text(X0 + view.expect.length * (CW + GAP) + 2, STACK_Y + 15, ru ? '← верх' : '← top', 'ts', 'start');
    return svg(STACK_Y + 36, s, STRINGS.map((x) => `"${x}"`).join(', '));
  },
  check(fs) {
    // Brute force: keep deleting adjacent "()", "[]" and "{}"; a valid string vanishes.
    const brute = (str: string): boolean => {
      let t = str;
      for (;;) {
        const u = t.replace(/\(\)|\[\]|\{\}/g, '');
        if (u === t) return t === '';
        t = u;
      }
    };
    const want = STRINGS.map(brute);
    const got = fs.at(-1)?.view.rows.map((r: Row) => r.result);
    if (show(want) !== show([true, false])) return { ok: false, msg: `the example should give true, then false; brute force ${show(want)}` };
    return show(got) === show(want) ? { ok: true } : { ok: false, msg: `results ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
