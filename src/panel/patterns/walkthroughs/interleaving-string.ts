// 97. Interleaving String, on our own example: can "acab" be woven from "ab" and "ac"? It can (a, c from "ac", then a, b
// from "ab"), but taking c's first a from "ab", as a greedy walk would, dead-ends at once: the table keeps both options.
import { T, array, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const A = 'ab';
const B = 'ac';
const C = 'acab';
const M = A.length + 1;
const N = B.length + 1;

// Brute force: try both choices for every letter of c.
export const bruteForce = (a: string, b: string, c: string): boolean => {
  const go = (i: number, j: number): boolean =>
    i + j === c.length ? i === a.length && j === b.length : (a[i] === c[i + j] && go(i + 1, j)) || (b[j] === c[i + j] && go(i, j + 1));
  return a.length + b.length === c.length && go(0, 0);
};

// The greedy walk the table protects against: take c's next letter from a whenever a has it.
export const greedy = (a: string, b: string, c: string): boolean => {
  let i = 0;
  let j = 0;
  for (const ch of c) {
    if (a[i] === ch) i++;
    else if (b[j] === ch) j++;
    else return false;
  }
  return i === a.length && j === b.length;
};

type From = 'up' | 'left';
type Read = [From, EdgeKind];
type View = {
  dp: boolean[][];
  seen: boolean[][];
  cur: [number, number] | null;
  reads: Read[];
  path: [number, number][];
  // The letter of c the step tries to place, or c's letters coloured by where they came from at the end.
  at: number | null;
  done: boolean;
};
type Look = { cur?: boolean; reads?: Read[]; path?: [number, number][]; done?: boolean };

const STEP: Record<From, [number, number]> = { up: [-1, 0], left: [0, -1] };
const q = (s: string, lang: 'en' | 'ru'): string => (lang === 'en' ? `"${s}"` : `«${s}»`);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const dp: boolean[][] = Array.from({ length: M }, () => Array.from({ length: N }, () => false));
  const seen: boolean[][] = Array.from({ length: M }, () => Array.from({ length: N }, () => false));
  let made = false;
  let i: number | null = null;
  let j: number | null = null;
  const fmt = (): string => (made ? `[${dp.map((r) => `[${r.join(', ')}]`).join(', ')}]` : show(null));
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    const here = look.cur && i !== null && j !== null && i + j > 0 ? i + j - 1 : null;
    f.push({
      line,
      vars: [['dp', fmt()], ['i', show(i)], ['j', show(j)]],
      cap: T(en, ru),
      view: {
        dp: dp.map((r) => [...r]),
        seen: seen.map((r) => [...r]),
        cur: look.cur && i !== null && j !== null ? [i, j] : null,
        reads: look.reads ?? [],
        path: look.path ?? [],
        at: here,
        done: look.done ?? false,
      },
    });
  };
  const put = (t: boolean[][], r: number, c: number): void => {
    const line = t[r];
    if (line) line[c] = true;
  };
  const built = (r: number, c: number, lang: 'en' | 'ru'): string =>
    lang === 'en'
      ? `${q(C.slice(0, r + c), 'en')} from ${q(A.slice(0, r), 'en')} and ${q(B.slice(0, c), 'en')}`
      : `${q(C.slice(0, r + c), 'ru')} из ${q(A.slice(0, r), 'ru')} и ${q(B.slice(0, c), 'ru')}`;

  push(
    1,
    `${A.length} + ${B.length} = ${C.length} = len(c): the lengths fit, every letter of a and b must be used once`,
    `${A.length} + ${B.length} = ${C.length} = len(c): длины сходятся, каждая буква a и b должна пойти в дело ровно один раз`,
  );
  made = true;
  push(
    2,
    'dp[i][j]: can the first i letters of a and the first j letters of b be woven into the first i + j letters of c',
    'dp[i][j]: можно ли из первых i букв a и первых j букв b сплести первые i + j букв c',
  );
  i = 0;
  j = 0;
  put(dp, 0, 0);
  put(seen, 0, 0);
  push(3, 'Nothing used, nothing to build: dp[0][0] = true', 'Ничего не взяли, ничего не построили: dp[0][0] = true', { cur: true });

  for (let r = 0; r < M; r++) {
    i = r;
    j = null;
    push(4, `Row ${r}: ${r} ${r === 1 ? 'letter' : 'letters'} of a used`, `Строка ${r}: из a взято букв: ${r}`);
    for (let c = 0; c < N; c++) {
      if (r === 0 && c === 0) continue;
      j = c;
      put(seen, r, c);
      const k = r + c - 1;
      const want = C[k] ?? '';
      const tries: Read[] = [];
      if (r > 0) {
        const prev = dp[r - 1]?.[c] ?? false;
        const x = A[r - 1] ?? '';
        const ok = prev && x === want;
        tries.push(['up', ok ? 'alt' : 'out']);
        push(
          6,
          !prev
            ? `From above: dp[${r - 1}][${c}] is false, (${r - 1}, ${c}) cannot be built, so there is nothing to add a[${r - 1}] to`
            : ok
              ? `From above: dp[${r - 1}][${c}] is true and a[${r - 1}] = c[${k}] = ${x}`
              : `From above: dp[${r - 1}][${c}] is true, but a[${r - 1}] = ${x} and c[${k}] = ${want} differ`,
          !prev
            ? `Сверху: dp[${r - 1}][${c}] = false, (${r - 1}, ${c}) не построить, и a[${r - 1}] не к чему добавить`
            : ok
              ? `Сверху: dp[${r - 1}][${c}] = true и a[${r - 1}] = c[${k}] = ${x}`
              : `Сверху: dp[${r - 1}][${c}] = true, но a[${r - 1}] = ${x} и c[${k}] = ${want} разные`,
          { cur: true, reads: [...tries] },
        );
        if (ok) {
          put(dp, r, c);
          push(
            8,
            `dp[${r}][${c}] = true: ${built(r, c, 'en')}, the last letter ${x} from a`,
            `dp[${r}][${c}] = true: ${built(r, c, 'ru')}, последняя буква ${x} из a`,
            { cur: true, reads: [...tries] },
          );
        }
      }
      if (c > 0) {
        const prev = dp[r]?.[c - 1] ?? false;
        const y = B[c - 1] ?? '';
        const ok = prev && y === want;
        tries.push(['left', ok ? 'alt' : 'out']);
        const already = dp[r]?.[c] ?? false;
        let en = !prev
          ? `From the left: dp[${r}][${c - 1}] is false, so there is nothing to add b[${c - 1}] to`
          : ok
            ? `From the left: dp[${r}][${c - 1}] is true and b[${c - 1}] = c[${k}] = ${y}`
            : `From the left: dp[${r}][${c - 1}] is true, but b[${c - 1}] = ${y} and c[${k}] = ${want} differ`;
        let ru = !prev
          ? `Слева: dp[${r}][${c - 1}] = false, и b[${c - 1}] не к чему добавить`
          : ok
            ? `Слева: dp[${r}][${c - 1}] = true и b[${c - 1}] = c[${k}] = ${y}`
            : `Слева: dp[${r}][${c - 1}] = true, но b[${c - 1}] = ${y} и c[${k}] = ${want} разные`;
        if (!ok && already) {
          en += `. (${r}, ${c}) is reached only from above`;
          ru += `. В (${r}, ${c}) приходят только сверху`;
        }
        if (!ok && !already) {
          en += `. dp[${r}][${c}] stays false`;
          ru += `. dp[${r}][${c}] остаётся false`;
          // The dead end of the greedy walk: c's first a taken from a leaves b for c's c, and a and b offer b and a.
          if (r === 1 && c === 1) {
            en += `: after taking c's first a from a, the next letter c is in neither a nor b at their fronts. A walk that always takes from a when it can stops here`;
            ru += `: если первую a из c взять из a, то следующая буква c не стоит первой ни в a, ни в b. Жадный проход, который берёт из a, когда может, здесь застревает`;
          }
        }
        push(9, en, ru, { cur: true, reads: [...tries] });
        if (ok) {
          put(dp, r, c);
          push(
            11,
            `dp[${r}][${c}] = true: ${built(r, c, 'en')}, the last letter ${y} from b`,
            `dp[${r}][${c}] = true: ${built(r, c, 'ru')}, последняя буква ${y} из b`,
            { cur: true, reads: [...tries] },
          );
        }
      } else if (!(dp[r]?.[c] ?? false)) {
        // Column 0 has no left neighbour: the step from above was its only chance.
        const last = f.at(-1);
        if (last) last.cap = T(`${last.cap.en}. dp[${r}][0] stays false`, `${last.cap.ru}. dp[${r}][0] остаётся false`);
      }
    }
  }

  // The pseudocode returns only true or false; the weave is traced back for the picture.
  const path: [number, number][] = [];
  const fromEn: string[] = [];
  const fromRu: string[] = [];
  for (let r = M - 1, c = N - 1; r > 0 || c > 0; ) {
    path.push([r, c]);
    const k = r + c - 1;
    if (r > 0 && dp[r - 1]?.[c] && A[r - 1] === C[k]) {
      fromEn.unshift(`${C[k]} from a`);
      fromRu.unshift(`${C[k]} из a`);
      r--;
    } else {
      fromEn.unshift(`${C[k]} from b`);
      fromRu.unshift(`${C[k]} из b`);
      c--;
    }
  }
  path.push([0, 0]);
  i = M - 1;
  j = N - 1;
  const answer = dp[M - 1]?.[N - 1] ?? false;
  push(
    12,
    `Answer: dp[${M - 1}][${N - 1}] = ${answer}. Walking back: ${fromEn.join(', ')}`,
    `Ответ: dp[${M - 1}][${N - 1}] = ${answer}. Обратный путь: ${fromRu.join(', ')}`,
    { path, done: true },
  );
  return f;
}

// The drawing: b's letters on top, a's down the left, the table of true and false, and c below with the letter in play.
const CW = 56;
const CH = 30;
const GAP = 20;
const HEAD = 24;
const HG = 10;
const GX = (360 - (HEAD + HG + N * CW + (N - 1) * GAP)) / 2 + HEAD + HG;
const GY = 4 + HEAD + HG;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CH + GAP);
const CY = Y(M - 1) + CH + 30;

function render(view: View): string {
  const { cur } = view;
  const onPath = (r: number, c: number): boolean => view.path.some(([pr, pc]) => pr === r && pc === c);
  const reads = new Map(view.reads.map(([k, kind]) => [STEP[k].join(), kind] as const));
  const readAt = (r: number, c: number): EdgeKind | undefined => (cur ? reads.get(`${r - cur[0]},${c - cur[1]}`) : undefined);
  let s = '';
  for (let c = 1; c < N; c++) s += cell(X(c) + (CW - HEAD) / 2, 4, HEAD, HEAD, cur?.[1] === c ? 'cur' : 'new', B[c - 1]);
  for (let r = 1; r < M; r++) s += cell(GX - HG - HEAD, Y(r) + (CH - HEAD) / 2, HEAD, HEAD, cur?.[0] === r ? 'cur' : 'new', A[r - 1]);
  for (let r = 0; r < M; r++)
    for (let c = 0; c < N; c++) {
      const seen = view.seen[r]?.[c] ?? false;
      const v = view.dp[r]?.[c] ?? false;
      const state: CellState =
        cur && cur[0] === r && cur[1] === c
          ? 'cur'
          : onPath(r, c)
            ? 'done'
            : readAt(r, c) === 'alt'
              ? 'alt'
              : !seen
                ? 'new'
                : v
                  ? 'fr'
                  : 'out';
      s += cell(X(c), Y(r), CW, CH, state, seen ? String(v) : '');
    }
  if (cur) {
    const [r, c] = cur;
    for (const [k, kind] of view.reads) {
      const [dr, dc] = STEP[k];
      const x1 = dc ? X(c) - GAP + 1 : X(c) + CW / 2;
      const y1 = dr ? Y(r) - GAP + 1 : Y(r) + CH / 2;
      s += edge(x1, y1, dc ? X(c) - 1 : x1, dr ? Y(r) - 1 : y1, kind, { arrow: true });
    }
  }
  const cRow = array({
    values: [...C],
    states: [...C].map((_, k): CellState => (view.done ? 'done' : view.at === k ? 'cur' : view.at !== null && k < view.at ? 'fr' : 'new')),
    y: CY,
    w: 32,
    h: 30,
  });
  s += text(8, CY + 15, 'c', 'th', 'start') + cRow.svg;
  return svg(CY + 30 + 8, s, `"${C}" from "${A}" and "${B}"`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'interleaving-string',
  pattern: 'dp',
  titleRu: 'Чередование строк',
  hook: T('A table of prefix pairs: (i, j) works if the last letter of c came from a or b: O(n × m).', 'Таблица по парам префиксов: (i, j) годится, если последняя буква c взята из a или b, — O(n × m).'),
  retold: T(
    `You get three strings a, b and c. Find out whether c can be woven from a and b: every letter of both used exactly once, each string's letters kept in their order, a's and b's letters mixed in any way. Our example: "${C}" from "${A}" and "${B}" — ${bruteForce(A, B, C)}: a and c from "${B}", then a and b from "${A}".`,
    `Даны три строки a, b и c. Нужно понять, можно ли сплести c из a и b: каждая буква обеих строк взята ровно один раз, порядок букв внутри каждой строки сохранён, а буквы a и b перемешаны как угодно. Наш пример: «${C}» из «${A}» и «${B}» — ${bruteForce(A, B, C)}: a и c из «${B}», потом a и b из «${A}».`,
  ),
  example: T(
    `a = "${A}", b = "${B}", c = "${C}". Both a and b start with a, so c's first letter could come from either; only one choice works.`,
    `a = «${A}», b = «${B}», c = «${C}». И a, и b начинаются с a, поэтому первая буква c может прийти из любой; подходит только один выбор.`,
  ),
  why: {
    en: [
      'The last letter of a weave of i letters of a and j letters of b is a[i - 1] or b[j - 1]. So (i, j) can be built exactly when (i - 1, j) can and a[i - 1] is that letter of c, or (i, j - 1) can and b[j - 1] is.',
      'The table keeps every way at once. Taking c’s first a from a looks fine, but (1, 1) is false: c then needs c, and neither string offers it. The other choice, (0, 1), carries on to the end.',
      'Each cell reads only the cell above and the one to the left, both already filled in row-by-row order, so the bottom-right cell answers for the whole strings.',
    ],
    ru: [
      'Последняя буква сплетения i букв a и j букв b — это a[i - 1] или b[j - 1]. Значит, (i, j) можно построить, ровно когда можно построить (i - 1, j) и a[i - 1] — та самая буква c, или (i, j - 1) и b[j - 1].',
      'Таблица держит все пути сразу. Взять первую a из a кажется нормальным, но (1, 1) — false: дальше c нужна буква c, а её не предлагает ни одна строка. Другой выбор, (0, 1), доходит до конца.',
      'Каждая клетка читает только клетку сверху и клетку слева, а при обходе по строкам они уже заполнены, поэтому правая нижняя клетка отвечает за строки целиком.',
    ],
  },
  complexity: T(
    'Time O(n × m) for a and b of lengths n and m: one cell per pair of prefixes, each checked in constant time. Memory O(n × m) for the table; one row updated in place is enough, O(m).',
    'Время O(n × m) для a и b длины n и m: по клетке на каждую пару префиксов, каждая проверяется за константу. Память O(n × m) на таблицу; хватит одной строки, обновляемой на месте, O(m).',
  ),
  code: [
    'function isInterleave(a, b, c):',
    '    if len(a) + len(b) != len(c): return false',
    '    dp = table of len(a) + 1 by len(b) + 1, all false',
    '    dp[0][0] = true',
    '    for i from 0 to len(a):',
    '        for j from 0 to len(b):',
    '            if i > 0 and dp[i - 1][j]',
    '                    and a[i - 1] == c[i + j - 1]:',
    '                dp[i][j] = true  // the last letter from a',
    '            if j > 0 and dp[i][j - 1]',
    '                    and b[j - 1] == c[i + j - 1]:',
    '                dp[i][j] = true  // the last letter from b',
    '    return dp[len(a)][len(b)]',
  ],
  legend: [
    ['fr', T('true: can be built', 'true: можно построить')],
    ['out', T('false: cannot', 'false: нельзя')],
    ['cur', T('this step, its letters', 'этот шаг, его буквы')],
    ['alt', T('comes from here', 'берём отсюда')],
    ['done', T('the weave behind the answer', 'сплетение за ответом')],
  ],
  frames,
  render,
  check(fs) {
    const want = bruteForce(A, B, C);
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.view.dp[M - 1]?.[N - 1];
    if (got !== want) return { ok: false, msg: `dp ${got}, brute force ${want}` };
    if (want) {
      const ends = last.view.path.some(([r, c]) => r === M - 1 && c === N - 1) && last.view.path.some(([r, c]) => r === 0 && c === 0);
      if (!ends) return { ok: false, msg: 'the drawn weave does not join the corners' };
    }
    return { ok: true };
  },
};

export default walkthrough;
