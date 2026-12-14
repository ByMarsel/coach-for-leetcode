import { T, svg, edge, array, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import fixed from './sliding-window-fixed.ts';

const S = 'abacdecf';

type View = { states: CellState[]; ptrs: [number | null, string][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const win = new Set<string>();
  let left: number | null = null;
  let right: number | null = null;
  let best: number | null = null;
  let bl = 0;
  let bLen = 0;
  const vars = (): [string, string][] => [['window', show(win)], ['left', show(left)], ['best', show(best)], ['right', show(right)]];
  // lo..hi is the window on screen; inc is the character waiting to come in.
  const view = (lo: number, hi: number, inc: number): View => ({
    states: [...S].map((_, i) => (i === inc ? 'cur' : i >= lo && i <= hi ? 'fr' : 'new')),
    ptrs: [[left, 'left'], [right, 'right']],
  });
  const push = (line: number, v: View, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: v });

  push(1, view(0, -1, -1), 'Start with an empty window', 'Начинаем с пустого окна');
  left = 0;
  push(2, view(0, -1, -1), 'The window will start at index 0', 'Окно начнётся с индекса 0');
  best = 0;
  push(3, view(0, -1, -1), 'No window measured yet, so best is 0', 'Ни одного окна ещё не измерили, best = 0');
  for (let r = 0; r < S.length; r++) {
    right = r;
    const c = S.charAt(r);
    push(4, view(left, r - 1, r), `Next character: '${c}'`, `Следующий символ: '${c}'`);
    let first = true;
    for (;;) {
      const has = win.has(c);
      push(
        5,
        view(left, r - 1, r),
        has ? `'${c}' is already in the window` : first ? `'${c}' is not in the window` : `'${c}' has left the window`,
        has ? `'${c}' уже есть в окне` : first ? `'${c}' в окне нет` : `'${c}' больше нет в окне`,
      );
      if (!has) break;
      first = false;
      const d = S.charAt(left);
      win.delete(d);
      push(6, view(left + 1, r - 1, r), `Drop '${d}' from the window`, `Убираем '${d}' из окна`);
      left++;
      push(7, view(left, r - 1, r), `The window now starts at ${left}`, `Теперь окно начинается с ${left}`);
    }
    win.add(c);
    push(8, view(left, r, -1), `Add '${c}': the window is "${S.slice(left, r + 1)}"`, `Добавляем '${c}': окно «${S.slice(left, r + 1)}»`);
    const len = r - left + 1;
    const prev = best;
    best = Math.max(best, len);
    if (best > prev) {
      bl = left;
      bLen = len;
    }
    push(
      9,
      view(left, r, -1),
      best > prev ? `Length ${len} beats ${prev}: best = ${best}` : `Length ${len} does not beat ${prev}`,
      best > prev ? `Длина ${len} больше ${prev}: best = ${best}` : `Длина ${len} не больше ${prev}`,
    );
  }
  f.push({
    line: 10,
    vars: vars(),
    cap: T(`The answer is ${best}: "${S.slice(bl, bl + bLen)}"`, `Ответ ${best}: «${S.slice(bl, bl + bLen)}»`),
    view: { states: [...S].map((_, i) => (i >= bl && i < bl + bLen ? 'done' : 'new')), ptrs: [] },
  });
  return f;
}

const pattern: Pattern<View> = {
  id: 'sliding-window',
  group: 'arrays',
  order: 3,
  name: T('Sliding window', 'Скользящее окно'),
  short: T('The longest or shortest stretch that follows a rule', 'Самый длинный или короткий отрезок с условием'),
  example: T(
    `find the longest stretch of letters in a row in "${S}" where no letter repeats, and return its length. Answer: 5, "bacde".`,
    `найти в строке «${S}» самый длинный кусок из букв подряд, в котором ни одна буква не повторяется, и вернуть его длину. Ответ: 5 — «bacde».`,
  ),
  recognise: T(
    'a contiguous subarray or substring, the longest or shortest one that meets a condition.',
    'непрерывный подмассив или подстрока, самый длинный или самый короткий с условием.',
  ),
  idea: T(
    'Treat a stretch of the data as a window that slides forward: an item comes in at one edge and leaves at the other. The window is never rebuilt from scratch, so the data is walked once instead of trying every stretch.',
    'Смотрим на отрезок данных как на окно, которое едет вперёд: с одного края элемент входит, с другого выходит. Окно не собирают заново на каждом шаге, поэтому данные проходятся один раз, а не перебираются все отрезки.',
  ),
  how: {
    en: [
      'Name the rule a good window follows: no repeats, sum at most k, at most k distinct letters.',
      'Choose what to keep about the window so the rule is quick to check: a set, a map of counts, a running sum.',
      'Grow the window on the right. While it breaks the rule, shrink it from the left.',
      'Update the answer while the window is good: after shrinking for the longest, while shrinking for the shortest.',
    ],
    ru: [
      'Сформулируй правило хорошего окна: без повторов, сумма не больше k, не больше k разных букв.',
      'Реши, что хранить об окне, чтобы правило проверялось быстро: множество, словарь счётчиков, текущую сумму.',
      'Расширяй окно справа. Пока оно нарушает правило, сужай его слева.',
      'Обновляй ответ, пока окно хорошее: для самого длинного после сужения, для самого короткого во время сужения.',
    ],
  },
  code: [
    'function longestWithoutRepeats(s):',
    '    window = empty set',
    '    left = 0',
    '    best = 0',
    '    for right from 0 to len(s) - 1:',
    '        while s[right] in window:',
    '            remove s[left] from window',
    '            left = left + 1',
    '        add s[right] to window',
    '        best = max(best, right - left + 1)',
    '    return best',
  ],
  legend: [['fr', T('window', 'окно')], ['cur', T('next character', 'следующий символ')], ['done', T('best window', 'лучшее окно')]],
  frames,
  render(view) {
    const a = array({ values: [...S], states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg);
  },
  uses: [
    {
      name: T('TCP', 'TCP'),
      text: T(
        'A sender may send several packets without waiting for replies, but no more than the window allows. When a confirmation arrives, the window slides forward and the next packets can go.',
        'Отправитель шлёт несколько пакетов, не дожидаясь ответа, но не больше, чем позволяет окно. Когда приходит подтверждение, окно сдвигается вперёд и можно слать следующие.',
      ),
    },
    {
      name: T('gzip and zip', 'gzip и zip'),
      text: T(
        'Their compression, DEFLATE, looks for repeats in the last 32 KB of the text. The window moves along with the text, and a repeat is replaced by a short reference back into it.',
        'Их сжатие, DEFLATE, ищет повторы в последних 32 КБ текста. Окно едет вместе с текстом, а найденный повтор заменяется короткой ссылкой назад.',
      ),
    },
    {
      name: T('Rate limits', 'Ограничение запросов'),
      text: T(
        'The rule "no more than 100 requests in the last minute" is a one-minute window that moves with the clock. Cloudflare counts its rate limits this way.',
        'Правило «не больше 100 запросов за последнюю минуту» — это окно в одну минуту, которое едет вместе со временем. Так считает лимиты Cloudflare.',
      ),
    },
  ],
  thumb() {
    // A block of three cells (the window) over a row, and an arrow: it moves right.
    const a = array({ values: ['', '', '', '', '', ''], states: ['new', 'new', 'cur', 'cur', 'cur', 'new'], y: 3, h: 14, w: 6.3, gap: 1.6, index: false, x0: 1 });
    const from = a.X(2);
    const to = a.X(4) + a.w;
    return `<svg viewBox="0 0 48 32">${a.svg}${edge(from, 25, to, 25, 'new')}<path class="ptr" d="M${to + 5} 25 l-5 -3.5 v7z"/></svg>`;
  },
  label: T('Variable size', 'Переменный размер'),
  variants: [fixed],
  check(fs) {
    let brute = 0;
    for (let i = 0; i < S.length; i++) for (let j = i; j < S.length; j++) if (new Set(S.slice(i, j + 1)).size === j - i + 1) brute = Math.max(brute, j - i + 1);
    const got = Number(fs.at(-1)?.vars.find(([k]) => k === 'best')?.[1]);
    return got === brute ? { ok: true } : { ok: false, msg: `best ${got}, brute force ${brute}` };
  },
};

export default pattern;
