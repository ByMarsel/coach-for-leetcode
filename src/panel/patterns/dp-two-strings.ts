import { T, svg, cell, edge, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

// The three neighbours a cell can come from: replace (diagonal), delete (above), insert (left).
type From = 'rep' | 'del' | 'ins';
type Read = [From, EdgeKind];
type View = { dp: (number | null)[][]; cur: [number, number] | null; reads: Read[]; path: [number, number][] };
type Look = { cur?: boolean; reads?: Read[]; path?: [number, number][] };

const A = 'sun';
const B = 'snow';
const M = A.length + 1;
const N = B.length + 1;
const CW = 42;
const CH = 28;
const GAP = 18;
const HEAD = 24;
// Between the letters and the table; no arrows run there.
const HG = 10;
const GX = (360 - (HEAD + HG + N * CW + (N - 1) * GAP)) / 2 + HEAD + HG;
const GY = 4 + HEAD + HG;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CH + GAP);
const STEP: Record<From, [number, number]> = { rep: [-1, -1], del: [-1, 0], ins: [0, -1] };
const q = (s: string, lang: 'en' | 'ru'): string => (lang === 'en' ? `"${s}"` : `«${s}»`);
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let dp: (number | null)[][] | null = null;
  let i: number | null = null;
  let j: number | null = null;
  let rep: number | null = null;
  let del: number | null = null;
  let ins: number | null = null;
  const fmt = (t: (number | null)[][] | null): string =>
    t ? `[${t.map((line) => `[${line.map((v) => (v === null ? '–' : v)).join(', ')}]`).join(', ')}]` : show(null);
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['dp', fmt(dp)], ['i', show(i)], ['j', show(j)], ['rep', show(rep)], ['del', show(del)], ['ins', show(ins)]],
      cap: T(en, ru),
      view: {
        dp: (dp ?? []).map((line) => [...line]),
        cur: look.cur && i !== null && j !== null ? [i, j] : null,
        reads: look.reads ?? [],
        path: look.path ?? [],
      },
    });
  };
  const get = (r: number, c: number): number => dp?.[r]?.[c] ?? 0;
  const set = (r: number, c: number, v: number): void => {
    const line = dp?.[r];
    if (line) line[c] = v;
  };
  const pair = (r: number, c: number, lang: 'en' | 'ru'): string => `${q(A.slice(0, r), lang)} → ${q(B.slice(0, c), lang)}`;
  let detailed = false;

  dp = Array.from({ length: M }, () => Array.from({ length: N }, (): number | null => null));
  push(
    1,
    `dp[i][j]: the fewest edits that turn the first i letters of ${A} into the first j letters of ${B}`,
    `dp[i][j]: наименьшее число правок, чтобы первые i букв ${A} превратить в первые j букв ${B}`,
  );
  for (let r = 0; r < M; r++) {
    i = r;
    push(
      2,
      r === 0 ? `Row 0: the empty prefix of ${A}` : `Row ${r}: the prefix ${q(A.slice(0, r), 'en')}, row ${r - 1} above is done`,
      r === 0 ? `Строка 0: пустой префикс ${A}` : `Строка ${r}: префикс ${q(A.slice(0, r), 'ru')}, строка ${r - 1} над ней готова`,
    );
    for (let c = 0; c < N; c++) {
      j = c;
      if (r === 0 || c === 0) {
        if (r === 0 && c === 0) {
          push(3, 'Cell (0, 0): both prefixes are empty', 'Клетка (0, 0): оба префикса пустые', { cur: true });
          push(4, 'i == 0: an edge cell, one prefix is empty', 'i == 0: крайняя клетка, один префикс пустой', { cur: true });
        }
        set(r, c, r + c);
        push(
          5,
          r === 0 && c === 0
            ? 'Nothing to change: dp[0][0] = 0'
            : r === 0
              ? `${pair(r, c, 'en')}: insert all ${c}, dp[0][${c}] = ${c}`
              : `${pair(r, c, 'en')}: delete all ${r}, dp[${r}][0] = ${r}`,
          r === 0 && c === 0
            ? 'Менять нечего: dp[0][0] = 0'
            : r === 0
              ? `${pair(r, c, 'ru')}: вставить все ${c}, dp[0][${c}] = ${c}`
              : `${pair(r, c, 'ru')}: удалить все ${r}, dp[${r}][0] = ${r}`,
          { cur: true },
        );
        continue;
      }
      const x = A[r - 1];
      const y = B[c - 1];
      if (x === y) {
        push(
          6,
          `${pair(r, c, 'en')}: both end in ${x}, keep it and solve the shorter prefixes`,
          `${pair(r, c, 'ru')}: обе кончаются на ${x}, оставляем её и решаем для префиксов короче`,
          { cur: true, reads: [['rep', 'alt']] },
        );
        set(r, c, get(r - 1, c - 1));
        push(7, `dp[${r}][${c}] = dp[${r - 1}][${c - 1}] = ${get(r, c)}`, `dp[${r}][${c}] = dp[${r - 1}][${c - 1}] = ${get(r, c)}`, {
          cur: true,
          reads: [['rep', 'alt']],
        });
        continue;
      }
      push(
        8,
        `${pair(r, c, 'en')}: the last letters ${x} and ${y} differ, so one edit is needed`,
        `${pair(r, c, 'ru')}: последние буквы ${x} и ${y} разные, нужна одна правка`,
        { cur: true },
      );
      rep = get(r - 1, c - 1);
      del = get(r - 1, c);
      ins = get(r, c - 1);
      if (!detailed) {
        detailed = true;
        push(
          9,
          `Replace ${x} with ${y}: rep = dp[${r - 1}][${c - 1}] = ${rep} edits before it`,
          `Заменить ${x} на ${y}: rep = dp[${r - 1}][${c - 1}] = ${rep} правок до неё`,
          { cur: true, reads: [['rep', 'alt']] },
        );
        push(
          10,
          `Delete ${x}: del = dp[${r - 1}][${c}] = ${del} edits for the rest`,
          `Удалить ${x}: del = dp[${r - 1}][${c}] = ${del} правок для остального`,
          { cur: true, reads: [['del', 'alt']] },
        );
        push(
          11,
          `Insert ${y}: ins = dp[${r}][${c - 1}] = ${ins} edits before it`,
          `Вставить ${y}: ins = dp[${r}][${c - 1}] = ${ins} правок до неё`,
          { cur: true, reads: [['ins', 'alt']] },
        );
      }
      const low = Math.min(rep, del, ins);
      set(r, c, 1 + low);
      const opts: [From, number][] = [['rep', rep], ['del', del], ['ins', ins]];
      const won = opts.filter(([, v]) => v === low).map(([k]) => k);
      const nameEn: Record<From, string> = { rep: `replace ${x}`, del: `delete ${x}`, ins: `insert ${y}` };
      const nameRu: Record<From, string> = { rep: `заменить ${x}`, del: `удалить ${x}`, ins: `вставить ${y}` };
      const formula = `dp[${r}][${c}] = 1 + min(${rep}, ${del}, ${ins}) = ${get(r, c)}`;
      push(
        12,
        `${formula}: ${won.map((k) => nameEn[k]).join(' or ')}`,
        `${formula}: ${won.map((k) => nameRu[k]).join(' или ')}`,
        { cur: true, reads: opts.map(([k, v]): Read => [k, v === low ? 'alt' : 'out']) },
      );
    }
  }
  // The pseudocode returns only the count; the edits are traced back for the picture.
  const path: [number, number][] = [];
  const editsEn: string[] = [];
  const editsRu: string[] = [];
  for (let r = M - 1, c = N - 1; r > 0 || c > 0; ) {
    path.push([r, c]);
    const here = get(r, c);
    if (r > 0 && c > 0 && A[r - 1] === B[c - 1] && here === get(r - 1, c - 1)) {
      r--;
      c--;
    } else if (r > 0 && here === get(r - 1, c) + 1) {
      editsEn.unshift(`delete ${A[r - 1]}`);
      editsRu.unshift(`удалить ${A[r - 1]}`);
      r--;
    } else if (c > 0 && here === get(r, c - 1) + 1) {
      editsEn.unshift(`insert ${B[c - 1]}`);
      editsRu.unshift(`вставить ${B[c - 1]}`);
      c--;
    } else {
      editsEn.unshift(`replace ${A[r - 1]} with ${B[c - 1]}`);
      editsRu.unshift(`заменить ${A[r - 1]} на ${B[c - 1]}`);
      r--;
      c--;
    }
  }
  path.push([0, 0]);
  i = M - 1;
  j = N - 1;
  const answer = get(M - 1, N - 1);
  push(
    13,
    `Answer: dp[${M - 1}][${N - 1}] = ${answer} ${answer === 1 ? 'edit' : 'edits'}. Walking back: ${editsEn.join(', ')}`,
    `Ответ: dp[${M - 1}][${N - 1}] = ${answer} ${ruPlural(answer, 'правка', 'правки', 'правок')}. Обратный путь: ${editsRu.join(', ')}`,
    { path },
  );
  return f;
}

const variant: Variant<View> = {
  id: 'two-strings',
  label: T('Two strings', 'Две строки'),
  example: T(
    `what is the fewest edits that turn ${A} into ${B}? An edit inserts, deletes or replaces one letter. Spell checkers find similar words this way. Answer: 3.`,
    `за какое наименьшее число правок можно превратить ${A} в ${B}? Правка — вставить, удалить или заменить одну букву. Так проверка орфографии ищет похожие слова. Ответ: 3.`,
  ),
  idea: T(
    'The same, but for two strings: a table cell is the answer for the start of one string and the start of the other. That is how you count the edits needed to turn one string into another.',
    'То же, но для двух строк: клетка таблицы — это ответ для начала одной строки и начала другой. Так считают, сколько правок нужно, чтобы превратить одну строку в другую.',
  ),
  how: {
    en: [
      'Make a table with one row per prefix of the first string and one column per prefix of the second, the empty prefix included.',
      'Fill the edges: turning a prefix into an empty string, or the reverse, takes as many edits as it has letters.',
      'For every other cell, compare the last letters and read the diagonal, the cell above and the cell to the left.',
      'The answer is in the bottom-right cell. Walk the arrows back to recover the edits themselves.',
      'Longest Common Subsequence and Interleaving String use the same prefix table, only the rule for a cell changes.',
    ],
    ru: [
      'Заведи таблицу: строка на каждый префикс первой строки, столбец на каждый префикс второй, пустой префикс тоже считается.',
      'Заполни края: чтобы превратить префикс в пустую строку или наоборот, нужно столько правок, сколько в нём букв.',
      'Для остальных клеток сравни последние буквы и посмотри на диагональ, клетку сверху и клетку слева.',
      'Ответ — в правой нижней клетке. Пройди по стрелкам назад, чтобы восстановить сами правки.',
      'Наибольшая общая подпоследовательность (LCS) и Interleaving String решаются той же таблицей префиксов, меняется только правило для клетки.',
    ],
  },
  code: [
    'function editDistance(a, b):',
    '    dp = table of len(a) + 1 by len(b) + 1',
    '    for i from 0 to len(a):',
    '        for j from 0 to len(b):',
    '            if i == 0 or j == 0:',
    '                dp[i][j] = i + j',
    '            else if a[i - 1] == b[j - 1]:',
    '                dp[i][j] = dp[i - 1][j - 1]',
    '            else:',
    '                rep = dp[i - 1][j - 1]',
    '                del = dp[i - 1][j]',
    '                ins = dp[i][j - 1]',
    '                dp[i][j] = 1 + min(rep, del, ins)',
    '    return dp[len(a)][len(b)]',
  ],
  legend: [
    ['fr', T('filled', 'заполнено')],
    ['cur', T('this step, letters compared', 'этот шаг, сравниваемые буквы')],
    ['alt', T('comes from here', 'берём отсюда')],
    ['done', T('answer and its path', 'ответ и его путь')],
  ],
  frames,
  render(view) {
    const { cur } = view;
    const onPath = (r: number, c: number): boolean => view.path.some(([pr, pc]) => pr === r && pc === c);
    const reads = new Map(view.reads.map(([k, kind]) => [STEP[k].join(), kind] as const));
    const readAt = (r: number, c: number): EdgeKind | undefined => (cur ? reads.get(`${r - cur[0]},${c - cur[1]}`) : undefined);
    let s = '';
    // The letters on the edges; the pair being compared is highlighted.
    const cmp = cur !== null && cur[0] > 0 && cur[1] > 0;
    for (let c = 1; c < N; c++) s += cell(X(c) + (CW - HEAD) / 2, 4, HEAD, HEAD, cmp && cur?.[1] === c ? 'cur' : 'new', B[c - 1]);
    for (let r = 1; r < M; r++) s += cell(GX - HG - HEAD, Y(r) + (CH - HEAD) / 2, HEAD, HEAD, cmp && cur?.[0] === r ? 'cur' : 'new', A[r - 1]);
    for (let r = 0; r < M; r++)
      for (let c = 0; c < N; c++) {
        const v = view.dp[r]?.[c] ?? null;
        const state: CellState =
          cur && cur[0] === r && cur[1] === c
            ? 'cur'
            : onPath(r, c)
              ? 'done'
              : readAt(r, c) === 'alt'
                ? 'alt'
                : v === null
                  ? 'new'
                  : 'fr';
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
    return svg(Y(M) - GAP + 6, s);
  },
  check(fs) {
    // Breadth-first search over real edits, one letter at a time, using only the letters of both words.
    const letters = [...new Set(A + B)];
    const seen = new Set([A]);
    let layer = [A];
    let brute = 0;
    while (!seen.has(B)) {
      brute++;
      const next: string[] = [];
      for (const w of layer)
        for (let k = 0; k <= w.length; k++) {
          const options = [w.slice(0, k) + w.slice(k + 1), ...letters.flatMap((ch) => [w.slice(0, k) + ch + w.slice(k), w.slice(0, k) + ch + w.slice(k + 1)])];
          for (const o of options)
            if (o.length <= Math.max(A.length, B.length) + 1 && !seen.has(o)) {
              seen.add(o);
              next.push(o);
            }
        }
      layer = next;
    }
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'dp')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no dp in the last step' };
    const table: number[][] = JSON.parse(shown);
    const got = table.at(-1)?.at(-1);
    if (got !== brute) return { ok: false, msg: `dp ${got}, brute force ${brute}` };
    const ends = last.view.path.some(([r, c]) => r === M - 1 && c === N - 1) && last.view.path.some(([r, c]) => r === 0 && c === 0);
    if (!ends) return { ok: false, msg: 'the drawn path does not join the corners' };
    return { ok: true };
  },
};

export default variant;
