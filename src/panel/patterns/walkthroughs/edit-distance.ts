// 72. Edit Distance, on our own pair "pans" → "span": the same letters, shifted by one. Replacing letter by letter would
// take four edits; the table finds two (insert s in front, delete s at the end), with p, a and n kept for free on the diagonal.
import { T, cell, edge, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const A = 'pans';
const B = 'span';
const M = A.length + 1;
const N = B.length + 1;

// Brute force: breadth-first search over real one-letter edits, using only the letters of both words.
export const bruteForce = (a: string, b: string): number => {
  const letters = [...new Set(a + b)];
  const seen = new Set([a]);
  let layer = [a];
  let steps = 0;
  while (!seen.has(b)) {
    steps++;
    const next: string[] = [];
    for (const w of layer)
      for (let k = 0; k <= w.length; k++)
        for (const o of [w.slice(0, k) + w.slice(k + 1), ...letters.flatMap((ch) => [w.slice(0, k) + ch + w.slice(k), w.slice(0, k) + ch + w.slice(k + 1)])])
          if (o.length <= Math.max(a.length, b.length) + 1 && !seen.has(o)) {
            seen.add(o);
            next.push(o);
          }
    layer = next;
  }
  return steps;
};

// The neighbours a cell reads: replace or keep (diagonal), delete a's letter (above), insert b's letter (left).
type From = 'rep' | 'del' | 'ins';
type Read = [From, EdgeKind];
type View = { dp: (number | null)[][]; cur: [number, number] | null; reads: Read[]; path: [number, number][]; edges: boolean };
type Look = { cur?: boolean; reads?: Read[]; path?: [number, number][]; edges?: boolean };

const STEP: Record<From, [number, number]> = { rep: [-1, -1], del: [-1, 0], ins: [0, -1] };
const q = (s: string, lang: 'en' | 'ru'): string => (lang === 'en' ? `"${s}"` : `«${s}»`);
const ruEdits = (n: number): string => (n === 1 ? 'правка' : n >= 2 && n <= 4 ? 'правки' : 'правок');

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
        edges: look.edges ?? false,
      },
    });
  };
  const get = (r: number, c: number): number => dp?.[r]?.[c] ?? 0;
  const set = (r: number, c: number, v: number): void => {
    const line = dp?.[r];
    if (line) line[c] = v;
  };
  const pair = (r: number, c: number, lang: 'en' | 'ru'): string => `${q(A.slice(0, r), lang)} → ${q(B.slice(0, c), lang)}`;

  dp = Array.from({ length: M }, () => Array.from({ length: N }, (): number | null => null));
  push(
    1,
    `dp[i][j]: the fewest edits that turn the first i letters of ${A} into the first j letters of ${B}`,
    `dp[i][j]: наименьшее число правок, чтобы первые i букв ${A} превратить в первые j букв ${B}`,
  );
  for (let r = 0; r < M; r++) set(r, 0, r);
  i = M - 1;
  push(2, `Column 0: a prefix of ${A} becomes empty by deleting all its letters, dp[i][0] = i`, `Столбец 0: префикс ${A} становится пустым, если удалить все его буквы, dp[i][0] = i`, {
    edges: true,
  });
  for (let c = 0; c < N; c++) set(0, c, c);
  i = null;
  j = N - 1;
  push(3, `Row 0: the empty prefix becomes a prefix of ${B} by inserting its letters, dp[0][j] = j`, `Строка 0: пустой префикс становится префиксом ${B}, если вставить его буквы, dp[0][j] = j`, {
    edges: true,
  });
  j = null;

  for (let r = 1; r < M; r++) {
    i = r;
    j = null;
    push(4, `Row ${r}: the prefix ${q(A.slice(0, r), 'en')}, its last letter ${A[r - 1]}`, `Строка ${r}: префикс ${q(A.slice(0, r), 'ru')}, последняя буква ${A[r - 1]}`);
    for (let c = 1; c < N; c++) {
      j = c;
      const x = A[r - 1] ?? '';
      const y = B[c - 1] ?? '';
      if (x === y) {
        const diag = get(r - 1, c - 1);
        push(
          6,
          `${pair(r, c, 'en')}: both end in ${x}. Keep it for free and fix only the shorter prefixes`,
          `${pair(r, c, 'ru')}: обе кончаются на ${x}. Оставляем её бесплатно и правим только префиксы короче`,
          { cur: true, reads: [['rep', 'alt']] },
        );
        set(r, c, diag);
        // The s matched at the end of "pans" and the start of "span" saves nothing: everything before it must go.
        const note = diag >= 3;
        push(
          7,
          `dp[${r}][${c}] = dp[${r - 1}][${c - 1}] = ${diag}` + (note ? `: the s matches, but all ${diag} letters of ${q(A.slice(0, r - 1), 'en')} before it still have to go` : ''),
          `dp[${r}][${c}] = dp[${r - 1}][${c - 1}] = ${diag}` + (note ? `: s совпала, но все ${diag} буквы ${q(A.slice(0, r - 1), 'ru')} перед ней всё равно надо убрать` : ''),
          { cur: true, reads: [['rep', 'alt']] },
        );
        continue;
      }
      push(
        8,
        `${pair(r, c, 'en')}: the last letters ${x} and ${y} differ, one edit is needed on top of the cheapest neighbour`,
        `${pair(r, c, 'ru')}: последние буквы ${x} и ${y} разные, нужна одна правка сверх самого дешёвого соседа`,
        { cur: true, reads: [['rep', 'alt'], ['del', 'alt'], ['ins', 'alt']] },
      );
      const rep = get(r - 1, c - 1);
      const del = get(r - 1, c);
      const ins = get(r, c - 1);
      const low = Math.min(rep, del, ins);
      set(r, c, 1 + low);
      const opts: [From, number][] = [['rep', rep], ['del', del], ['ins', ins]];
      const won = opts.filter(([, v]) => v === low).map(([k]) => k);
      const nameEn: Record<From, string> = { rep: `replace ${x} with ${y}`, del: `delete ${x}`, ins: `insert ${y}` };
      const nameRu: Record<From, string> = { rep: `заменить ${x} на ${y}`, del: `удалить ${x}`, ins: `вставить ${y}` };
      const formula = `dp[${r}][${c}] = 1 + min(replace ${rep}, delete ${del}, insert ${ins}) = ${get(r, c)}`;
      const formulaRu = `dp[${r}][${c}] = 1 + min(замена ${rep}, удаление ${del}, вставка ${ins}) = ${get(r, c)}`;
      push(
        9,
        `${formula}: ${won.map((k) => nameEn[k]).join(' or ')}` + (won.includes('rep') ? '' : `, a replace would cost ${1 + rep}`),
        `${formulaRu}: ${won.map((k) => nameRu[k]).join(' или ')}` + (won.includes('rep') ? '' : `, замена стоила бы ${1 + rep}`),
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
    } else if (r > 0 && c > 0 && here === get(r - 1, c - 1) + 1) {
      editsEn.unshift(`replace ${A[r - 1]} with ${B[c - 1]}`);
      editsRu.unshift(`заменить ${A[r - 1]} на ${B[c - 1]}`);
      r--;
      c--;
    } else if (r > 0 && here === get(r - 1, c) + 1) {
      editsEn.unshift(`delete ${A[r - 1]}`);
      editsRu.unshift(`удалить ${A[r - 1]}`);
      r--;
    } else {
      editsEn.unshift(`insert ${B[c - 1]}`);
      editsRu.unshift(`вставить ${B[c - 1]}`);
      c--;
    }
  }
  path.push([0, 0]);
  i = M - 1;
  j = N - 1;
  const answer = get(M - 1, N - 1);
  push(
    12,
    `Answer: dp[${M - 1}][${N - 1}] = ${answer} edits. Walking back: ${editsEn.join(', ')}; p, a and n stay. Replacing letter by letter would take ${A.length}`,
    `Ответ: dp[${M - 1}][${N - 1}] = ${answer} ${ruEdits(answer)}. Обратный путь: ${editsRu.join(', ')}; p, a и n остаются. Замена буква за буквой заняла бы ${A.length}`,
    { path },
  );
  return f;
}

// The drawing, as on the card's two-strings run: b's letters on top, a's down the left, arrows from the cells read.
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
  for (let c = 1; c < N; c++) s += cell(X(c) + (CW - HEAD) / 2, 4, HEAD, HEAD, cur?.[1] === c ? 'cur' : 'new', B[c - 1]);
  for (let r = 1; r < M; r++) s += cell(GX - HG - HEAD, Y(r) + (CH - HEAD) / 2, HEAD, HEAD, cur?.[0] === r ? 'cur' : 'new', A[r - 1]);
  for (let r = 0; r < M; r++)
    for (let c = 0; c < N; c++) {
      const v = view.dp[r]?.[c] ?? null;
      const edgeJustFilled = view.edges && v !== null && (r === 0 || c === 0);
      const state: CellState =
        cur && cur[0] === r && cur[1] === c
          ? 'cur'
          : onPath(r, c)
            ? 'done'
            : readAt(r, c) === 'alt' || edgeJustFilled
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
  return svg(Y(M) - GAP + 6, s, `"${A}" → "${B}"`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'edit-distance',
  pattern: 'dp',
  titleRu: 'Редакционное расстояние',
  hook: T('Each cell is the cost for two prefixes, from its diagonal, upper and left cells: O(n × m).', 'Клетка таблицы — цена для двух префиксов, из диагональной, верхней и левой, O(n × m).'),
  retold: T(
    `You get two words. In one edit you may insert a letter, delete a letter or replace one letter with another. Find the fewest edits that turn the first word into the second. Our example: "${A}" → "${B}" takes ${bruteForce(A, B)}: insert s in front, delete s at the end.`,
    `Даны два слова. За одну правку можно вставить букву, удалить букву или заменить одну букву другой. Нужно найти наименьшее число правок, чтобы превратить первое слово во второе. Наш пример: «${A}» → «${B}» — ${bruteForce(A, B)} ${ruEdits(bruteForce(A, B))}: вставить s в начало и удалить s в конце.`,
  ),
  example: T(
    `a = "${A}", b = "${B}": the same letters, shifted by one place. Watch the last cell choose a delete over a replace.`,
    `a = «${A}», b = «${B}»: те же буквы, сдвинутые на одно место. Смотрите, как последняя клетка выбирает удаление, а не замену.`,
  ),
  why: {
    en: [
      'Look at the last letters of the two prefixes. If they are equal, keeping them costs nothing, so the cell copies the diagonal.',
      'If they differ, the last edit is one of three: replace a’s letter with b’s (diagonal), delete a’s letter (above) or insert b’s letter (left). The cell is one more than the cheapest of them.',
      'The edges are exact: an empty prefix needs as many edits as the other prefix has letters. Every other cell is built from cells already filled, so the bottom-right cell is the true minimum.',
    ],
    ru: [
      'Смотрим на последние буквы двух префиксов. Если они равны, оставить их ничего не стоит, и клетка копирует диагональ.',
      'Если разные, последняя правка — одна из трёх: заменить букву a на букву b (диагональ), удалить букву a (сверху) или вставить букву b (слева). Клетка на один больше самого дешёвого из них.',
      'Края точные: пустому префиксу нужно столько правок, сколько букв в другом префиксе. Остальные клетки строятся из уже заполненных, поэтому правая нижняя клетка — настоящий минимум.',
    ],
  },
  complexity: T(
    'Time O(n × m) for words of lengths n and m: one cell per pair of prefixes, each from three neighbours. Memory O(n × m) for the table; the row above and the current row are enough, O(m).',
    'Время O(n × m) для слов длины n и m: по клетке на каждую пару префиксов, каждая по трём соседям. Память O(n × m) на таблицу; хватит строки сверху и текущей, O(m).',
  ),
  code: [
    'function minEdits(a, b):',
    '    dp = table of len(a) + 1 by len(b) + 1',
    '    for i from 0 to len(a): dp[i][0] = i  // delete all',
    '    for j from 0 to len(b): dp[0][j] = j  // insert all',
    '    for i from 1 to len(a):',
    '        for j from 1 to len(b):',
    '            if a[i - 1] == b[j - 1]:',
    '                dp[i][j] = dp[i - 1][j - 1]',
    '            else:',
    '                dp[i][j] = 1 + min(dp[i - 1][j - 1],',
    '                                   dp[i - 1][j],',
    '                                   dp[i][j - 1])',
    '    return dp[len(a)][len(b)]',
  ],
  legend: [
    ['fr', T('filled', 'заполнено')],
    ['cur', T('this step, letters compared', 'этот шаг, сравниваемые буквы')],
    ['alt', T('comes from here', 'берём отсюда')],
    ['done', T('answer and its path', 'ответ и его путь')],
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
    const ends = last.view.path.some(([r, c]) => r === M - 1 && c === N - 1) && last.view.path.some(([r, c]) => r === 0 && c === 0);
    if (!ends) return { ok: false, msg: 'the drawn path does not join the corners' };
    return { ok: true };
  },
};

export default walkthrough;
