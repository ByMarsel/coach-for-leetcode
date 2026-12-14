// 1143. Longest Common Subsequence, on our own pair "plum" and "lump": a table over the prefixes of both words.
// Equal last letters extend the diagonal by one; different ones take the better of dropping either letter. The p both
// words share is a trap: it is first in one and last in the other, and the max at the last cell leaves it out.
import { T, cell, edge, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const A = 'plum';
const B = 'lump';
const M = A.length + 1;
const N = B.length + 1;

// Brute force: every subsequence of a, kept if it is also a subsequence of b.
const isSub = (s: string, t: string): boolean => {
  let k = 0;
  for (const ch of t) if (ch === s[k]) k++;
  return k === s.length;
};
export const bruteForce = (a: string, b: string): number => {
  let best = 0;
  for (let mask = 0; mask < 2 ** a.length; mask++) {
    const sub = [...a].filter((_, k) => (mask >> k) & 1).join('');
    if (sub.length > best && isSub(sub, b)) best = sub.length;
  }
  return best;
};

// The cells a cell can read: the diagonal (both last letters kept), above (drop a's last), left (drop b's last).
type From = 'diag' | 'up' | 'left';
type Read = [From, EdgeKind];
type View = {
  dp: (number | null)[][];
  cur: [number, number] | null;
  reads: Read[];
  path: [number, number][];
  // At the end: the letters of the answer, by index in a and in b.
  keptA: number[];
  keptB: number[];
};
type Look = { cur?: boolean; reads?: Read[]; path?: [number, number][]; keptA?: number[]; keptB?: number[] };

const STEP: Record<From, [number, number]> = { diag: [-1, -1], up: [-1, 0], left: [0, -1] };
const q = (s: string, lang: 'en' | 'ru'): string => (lang === 'en' ? `"${s}"` : `«${s}»`);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let dp: (number | null)[][] | null = null;
  let i: number | null = null;
  let j: number | null = null;
  const fmt = (t: (number | null)[][] | null): string =>
    t ? `[${t.map((line) => `[${line.map((v) => (v === null ? '–' : v)).join(', ')}]`).join(', ')}]` : show(null);
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['dp', fmt(dp)], ['i', show(i)], ['j', show(j)]],
      cap: T(en, ru),
      view: {
        dp: (dp ?? []).map((r) => [...r]),
        cur: look.cur && i !== null && j !== null ? [i, j] : null,
        reads: look.reads ?? [],
        path: look.path ?? [],
        keptA: look.keptA ?? [],
        keptB: look.keptB ?? [],
      },
    });
  };
  const get = (r: number, c: number): number => dp?.[r]?.[c] ?? 0;
  const set = (r: number, c: number, v: number): void => {
    const line = dp?.[r];
    if (line) line[c] = v;
  };
  const pair = (r: number, c: number, lang: 'en' | 'ru'): string => `${q(A.slice(0, r), lang)} ${lang === 'en' ? 'and' : 'и'} ${q(B.slice(0, c), lang)}`;

  dp = Array.from({ length: M }, () => Array.from({ length: N }, (): number | null => null));
  push(
    1,
    `dp[i][j]: the longest common subsequence of the first i letters of ${A} and the first j letters of ${B}`,
    `dp[i][j]: длина наибольшей общей подпоследовательности первых i букв ${A} и первых j букв ${B}`,
  );
  for (let r = 0; r < M; r++) set(r, 0, 0);
  for (let c = 0; c < N; c++) set(0, c, 0);
  push(2, 'An empty prefix shares nothing with anything: row 0 and column 0 are 0', 'У пустого префикса нет общих букв ни с чем: строка 0 и столбец 0 — нули');

  for (let r = 1; r < M; r++) {
    i = r;
    j = null;
    push(
      3,
      `Row ${r}: the prefix ${q(A.slice(0, r), 'en')}, its last letter ${A[r - 1]}`,
      `Строка ${r}: префикс ${q(A.slice(0, r), 'ru')}, последняя буква ${A[r - 1]}`,
    );
    for (let c = 1; c < N; c++) {
      j = c;
      const x = A[r - 1] ?? '';
      const y = B[c - 1] ?? '';
      if (x === y) {
        const lonelyP = r === 1 && c === N - 1;
        push(
          5,
          `${pair(r, c, 'en')}: a[${r - 1}] = b[${c - 1}] = ${x}, so the common subsequence of the shorter prefixes can end with ${x}` +
            (lonelyP ? `. This p is the last letter of ${B}: nothing of ${B} is left after it` : ''),
          `${pair(r, c, 'ru')}: a[${r - 1}] = b[${c - 1}] = ${x}, значит, общую подпоследовательность префиксов короче можно закончить на ${x}` +
            (lonelyP ? `. Эта p — последняя буква ${B}: после неё в ${B} ничего нет` : ''),
          { cur: true, reads: [['diag', 'alt']] },
        );
        set(r, c, get(r - 1, c - 1) + 1);
        push(6, `dp[${r}][${c}] = dp[${r - 1}][${c - 1}] + 1 = ${get(r - 1, c - 1)} + 1 = ${get(r, c)}`, `dp[${r}][${c}] = dp[${r - 1}][${c - 1}] + 1 = ${get(r - 1, c - 1)} + 1 = ${get(r, c)}`, {
          cur: true,
          reads: [['diag', 'alt']],
        });
        continue;
      }
      push(
        7,
        `${pair(r, c, 'en')}: the last letters ${x} and ${y} differ, so the answer drops at least one of them`,
        `${pair(r, c, 'ru')}: последние буквы ${x} и ${y} разные, значит, хотя бы одна из них в ответ не входит`,
        { cur: true, reads: [['up', 'alt'], ['left', 'alt']] },
      );
      const up = get(r - 1, c);
      const left = get(r, c - 1);
      set(r, c, Math.max(up, left));
      const formula = `dp[${r}][${c}] = max(${up}, ${left}) = ${get(r, c)}`;
      const en =
        up === left ? `${formula}: dropping either letter gives as much` : up > left ? `${formula}: better to drop ${x}` : `${formula}: better to drop ${y}`;
      const ru =
        up === left ? `${formula}: без любой из двух букв выходит одинаково` : up > left ? `${formula}: выгоднее отбросить ${x}` : `${formula}: выгоднее отбросить ${y}`;
      // At the last cell the p matched in row 1 loses to l, u, m.
      const last = r === M - 1 && c === N - 1;
      push(
        8,
        last ? `${en}. Keeping p gives only ${up}: the p–p pair cannot sit in order with l, u, m` : en,
        last ? `${ru}. С p выходит только ${up}: пара p–p не встаёт по порядку с l, u, m` : ru,
        { cur: true, reads: [['up', up >= left ? 'alt' : 'out'], ['left', left >= up ? 'alt' : 'out']] },
      );
    }
  }

  // The pseudocode returns only the length; the letters are traced back for the picture.
  const path: [number, number][] = [];
  const keptA: number[] = [];
  const keptB: number[] = [];
  for (let r = M - 1, c = N - 1; r > 0 && c > 0; ) {
    path.push([r, c]);
    if (A[r - 1] === B[c - 1]) {
      keptA.unshift(r - 1);
      keptB.unshift(c - 1);
      r--;
      c--;
    } else if (get(r - 1, c) >= get(r, c - 1)) r--;
    else c--;
  }
  const word = keptA.map((k) => A[k]).join('');
  i = M - 1;
  j = N - 1;
  const answer = get(M - 1, N - 1);
  push(
    9,
    `Answer: dp[${M - 1}][${N - 1}] = ${answer}. Walking back through the matches gives ${q(word, 'en')}`,
    `Ответ: dp[${M - 1}][${N - 1}] = ${answer}. Обратный путь по совпадениям даёт ${q(word, 'ru')}`,
    { path, keptA, keptB },
  );
  return f;
}

// The drawing: b's letters on top, a's down the left, the prefix table between them, arrows into the cell from what it reads.
const CW = 42;
const CH = 28;
const GAP = 18;
const HEAD = 24;
const HG = 10;
const GX = (360 - (HEAD + HG + N * CW + (N - 1) * GAP)) / 2 + HEAD + HG;
const GY = 4 + HEAD + HG;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CH + GAP);

function render(view: View): string {
  const { cur } = view;
  const onPath = (r: number, c: number): boolean => view.path.some(([pr, pc]) => pr === r && pc === c);
  const reads = new Map(view.reads.map(([k, kind]) => [STEP[k].join(), kind] as const));
  const readAt = (r: number, c: number): EdgeKind | undefined => (cur ? reads.get(`${r - cur[0]},${c - cur[1]}`) : undefined);
  let s = '';
  for (let c = 1; c < N; c++) {
    const st: CellState = view.keptB.includes(c - 1) ? 'done' : cur?.[1] === c ? 'cur' : 'new';
    s += cell(X(c) + (CW - HEAD) / 2, 4, HEAD, HEAD, st, B[c - 1]);
  }
  for (let r = 1; r < M; r++) {
    const st: CellState = view.keptA.includes(r - 1) ? 'done' : cur?.[0] === r ? 'cur' : 'new';
    s += cell(GX - HG - HEAD, Y(r) + (CH - HEAD) / 2, HEAD, HEAD, st, A[r - 1]);
  }
  for (let r = 0; r < M; r++)
    for (let c = 0; c < N; c++) {
      const v = view.dp[r]?.[c] ?? null;
      const state: CellState =
        cur && cur[0] === r && cur[1] === c ? 'cur' : onPath(r, c) ? 'done' : readAt(r, c) === 'alt' ? 'alt' : v === null ? 'new' : 'fr';
      s += cell(X(c), Y(r), CW, CH, state, v);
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
  return svg(Y(M) - GAP + 6, s, `"${A}" and "${B}"`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'longest-common-subsequence',
  pattern: 'dp',
  titleRu: 'Наибольшая общая подпоследовательность',
  hook: T('A table over prefix pairs: equal letters extend the diagonal, else take the max of two cells: O(n × m).', 'Таблица по парам префиксов: равные буквы продлевают диагональ, иначе берём максимум соседей, — O(n × m).'),
  retold: T(
    `You get two words. A subsequence is what is left of a word after crossing out some of its letters, the order kept. Find the length of the longest subsequence the two words share. Our example: "${A}" and "${B}" share "lum", so the answer is ${bruteForce(A, B)}.`,
    `Даны два слова. Подпоследовательность — то, что остаётся от слова, если вычеркнуть часть букв и не менять порядок остальных. Нужно найти длину самой длинной подпоследовательности, общей для обоих слов. Наш пример: у «${A}» и «${B}» общая «lum», ответ ${bruteForce(A, B)}.`,
  ),
  example: T(
    `a = "${A}", b = "${B}". Both have a p, but at opposite ends: watch the last cell drop it.`,
    `a = «${A}», b = «${B}». В обоих есть p, но на разных концах: смотрите, как последняя клетка её отбрасывает.`,
  ),
  why: {
    en: [
      'If the last letters of two prefixes are equal, some longest common subsequence ends with that letter: whatever the answer used instead can be swapped for it. So the cell is the diagonal plus one.',
      'If they differ, at least one of the two letters is not at the end of the answer, so the answer is in the cell above or the one to the left: the larger of the two.',
      'Every cell reads only cells with shorter prefixes, which row-by-row order has already filled. A shared letter in the wrong place, like p here, never adds to the count.',
    ],
    ru: [
      'Если последние буквы двух префиксов равны, какая-то наибольшая общая подпоследовательность кончается этой буквой: что бы ответ ни взял вместо неё, это можно заменить на неё. Значит, клетка — диагональ плюс один.',
      'Если они разные, хотя бы одна из двух букв не стоит в конце ответа, поэтому ответ — в клетке сверху или слева: большее из двух.',
      'Каждая клетка читает только клетки с префиксами короче, а они при обходе по строкам уже заполнены. Общая буква не на своём месте, как p здесь, к счёту ничего не добавляет.',
    ],
  },
  complexity: T(
    'Time O(n × m) for words of lengths n and m: one cell per pair of prefixes, each filled from three neighbours. Memory O(n × m) for the table; keeping only the row above brings it down to O(m).',
    'Время O(n × m) для слов длины n и m: по клетке на каждую пару префиксов, каждая считается по трём соседям. Память O(n × m) на таблицу; если хранить только строку сверху, будет O(m).',
  ),
  code: [
    'function lcs(a, b):',
    '    dp = table of len(a) + 1 by len(b) + 1',
    '    set row 0 and column 0 to 0  // an empty prefix',
    '    for i from 1 to len(a):',
    '        for j from 1 to len(b):',
    '            if a[i - 1] == b[j - 1]:',
    '                dp[i][j] = dp[i - 1][j - 1] + 1',
    '            else:',
    '                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])',
    '    return dp[len(a)][len(b)]',
  ],
  legend: [
    ['fr', T('filled', 'заполнено')],
    ['cur', T('this step, letters compared', 'этот шаг, сравниваемые буквы')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('answer and its letters', 'ответ и его буквы')],
  ],
  frames,
  render,
  check(fs) {
    const brute = bruteForce(A, B);
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'dp')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no dp in the last step' };
    const got = (JSON.parse(shown) as number[][]).at(-1)?.at(-1);
    if (got !== brute) return { ok: false, msg: `dp ${got}, brute force ${brute}` };
    const fromA = last.view.keptA.map((k) => A[k]).join('');
    const fromB = last.view.keptB.map((k) => B[k]).join('');
    if (fromA !== fromB || fromA.length !== brute) return { ok: false, msg: `drawn letters ${fromA} / ${fromB}` };
    return { ok: true };
  },
};

export default walkthrough;
