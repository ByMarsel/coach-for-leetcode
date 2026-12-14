// 148. Sort List without recursion (MAR-274), on the same list 8 → 3 → 5 → 1 as the recursive walkthrough: merge sort
// from the bottom up. Pieces of one node are sorted already; each pass cuts the list into neighbouring pieces of size
// nodes with split, merges each pair with mergeAfter and hangs the result after the last merged piece. size doubles until
// one piece is the whole list. No call stack and no copies: memory O(1). Each pass is a row of its own in the drawing.
import { W, T, callStack, cell, edge, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';

const LIST = [8, 3, 5, 1];
const N = LIST.length;
// The nodes of a row from its first one, following the links: where a link is missing the list ends, and a link past
// the row's end or into an empty slot shows as none, so a broken or unfinished chain never looks whole.
export const chainOf = (row: readonly (number | null | undefined)[], links: readonly boolean[]): (number | string)[] => {
  const out: (number | string)[] = [];
  for (let i = 0; i < row.length; i++) {
    const v = row[i];
    if (v === null || v === undefined) {
      out.push('none');
      break;
    }
    out.push(v);
    if (!links[i]) break;
    if (i + 1 === row.length) out.push('none');
  }
  return out;
};
// The list itself, then one row per pass: size 1, 2, … while size < n.
const ROWS = 1 + Math.ceil(Math.log2(N));

const CW = 34;
const CH = 28;
const GAP = 14;
const SEG = 26;
const ROW = 66;
const TOP = 24;
const LEFT = 64;

// A row holds the pieces its pass made: row 0 pieces of 1 node, row r pieces of 2^r. They sit apart, so the pieces show.
const XS: number[][] = [];
for (let r = 0; r < ROWS; r++) {
  const g = 2 ** r;
  const gap = (i: number): number => (Math.floor(i / g) === Math.floor((i + 1) / g) ? GAP : SEG);
  let width = N * CW;
  for (let i = 0; i + 1 < N; i++) width += gap(i);
  let x = LEFT + (W - LEFT - width) / 2;
  const xs: number[] = [];
  for (let i = 0; i < N; i++) {
    xs.push(x);
    x += CW + gap(i);
  }
  XS.push(xs);
}
const xAt = (r: number, i: number): number => XS[r]?.[i] ?? 0;
const yAt = (r: number): number => TOP + r * ROW;
// Where a pointer to the spare node in front of a row stands: left of its first slot.
const DUMMY = -1;

// A name over a node of the row a pass reads (curr, head, a, b) or under one of the row it writes (prev, tail).
type Tag = { row: number; at: number; name: string; up: boolean };
// vals: undefined is not drawn yet, null is a slot the running merge will fill.
type View = { vals: (number | null | undefined)[][]; states: CellState[][]; links: boolean[][]; tags: Tag[] };

// 1 узел, 2 узла, 5 узлов.
const nodesRu = (k: number): string => (k % 10 === 1 && k % 100 !== 11 ? 'узел' : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 12 || k % 100 > 14) ? 'узла' : 'узлов');

const NAMES = ['head', 'n', 'size', 'prev', 'curr', 'left', 'right', 'rest', 'a', 'b', 'tail'] as const;
type Name = (typeof NAMES)[number];

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls = callStack();
  const vals: (number | null | undefined)[][] = [[...LIST]];
  // links[r][i]: node i of row r points to node i + 1.
  const links: boolean[][] = [LIST.map((_, i) => i < N - 1)];
  let taken: boolean[] = LIST.map(() => false);
  let k = 0;
  let inPass = false;
  // The pieces in the row the pass reads: left starts at lo, and the nodes before cut are already cut off as pieces.
  let lo = -1;
  let cut = -1;
  // Slots of the row being written that were linked on this step.
  let fresh: number[] = [];
  let tags: Tag[] = [];
  let vars: [string, string][] = [];
  const setVars = (o: Partial<Record<Name, string>>): void => {
    vars = NAMES.map((name) => [name, o[name] ?? '–']);
  };
  const push = (line: number, en: string, ru: string): void => {
    const states = vals.map((row, r) =>
      row.map((v, i): CellState => {
        if (!inPass) return vals.length === 1 ? 'new' : r === vals.length - 1 ? 'done' : 'out';
        if (r < k) return 'out';
        if (r === k) return taken[i] ? 'out' : i >= lo && i < cut ? 'fr' : 'new';
        return v === null || v === undefined ? 'new' : fresh.includes(i) ? 'cur' : 'done';
      }),
    );
    f.push({
      line,
      vars,
      cap: T(en, ru),
      view: { vals: vals.map((r) => [...r]), states, links: links.map((r) => [...r]), tags: tags.map((t) => ({ ...t })) },
      calls: calls.snapshot(),
    });
    fresh = [];
  };

  const val = (i: number | null): string => (i === null ? 'none' : String(vals[k]?.[i]));
  // The nodes from i on, as far as their next links go in the row being read.
  const chain = (i: number | null): number[] => {
    const out: number[] = [];
    for (let j = i; j !== null && j < N; j = links[k]?.[j] ? j + 1 : null) out.push(vals[k]?.[j] ?? 0);
    return out;
  };
  const list = (xs: number[]): string => (xs.length ? show(xs) : 'none');

  let size = 1;
  let prevAt = DUMMY;
  let prev = 'dummy';
  let curr: number | null = 0;
  let left = '–';
  let right = '–';
  // What sortList has assigned so far: a variable is – until its line runs, and keeps its value after that.
  let shown: Partial<Record<Name, string>> = { head: String(LIST[0]) };
  const main = (o: Partial<Record<Name, string>> = {}): void => setVars({ ...shown, ...o });
  const set = (o: Partial<Record<Name, string>>): void => {
    shown = { ...shown, ...o };
    main();
  };
  // The tags of sortList's own steps: curr over the row it reads, prev under the row it writes.
  const mainTags = (): void => {
    tags = [];
    if (!inPass) return;
    if (curr !== null) tags.push({ row: k, at: curr, name: 'curr', up: true });
    tags.push({ row: k + 1, at: prevAt, name: 'prev', up: false });
  };

  const split = (head: number | null): number | null => {
    const call = calls.enter('split', `${val(head)}, ${size}`);
    // The call starts on its check (MAR-267): a right piece can be missing, and then there is nothing to cut.
    tags = head === null ? [] : [{ row: k, at: head, name: 'head', up: true }];
    setVars({ head: val(head), size: String(size) });
    push(
      16,
      head === null ? `split(none, ${size}): head is none, there is nothing to cut off` : `split(${val(head)}, ${size}): head is ${val(head)}, not none`,
      head === null ? `split(none, ${size}): head — none, отрезать нечего` : `split(${val(head)}, ${size}): head — ${val(head)}, не none`,
    );
    if (head === null) {
      call.ret = 'none';
      push(17, 'Return none: no piece, and no rest after it', 'Возвращаем none: нет ни куска, ни остатка за ним');
      calls.leave();
      return null;
    }
    const end = Math.min(head + size, N) - 1;
    const piece = chain(head).slice(0, end - head + 1);
    tags = [{ row: k, at: end, name: 'head', up: true }];
    setVars({ head: val(end), size: String(size) });
    push(
      18,
      size === 1
        ? `split(${val(head)}, 1): size − 1 = 0 steps, head stays on ${val(head)}: a piece of one node`
        : end - head === size - 1
          ? `split(${val(head)}, ${size}): head steps ${size - 1} node${size > 2 ? 's' : ''} on, to ${val(end)}: the piece is ${show(piece)}`
          : `split(${val(head)}, ${size}): the list ends at ${val(end)} first, so the piece is shorter: ${show(piece)}`,
      size === 1
        ? `split(${val(head)}, 1): size − 1 = 0 шагов, head остаётся на ${val(head)}: кусок из одного узла`
        : end - head === size - 1
          ? `split(${val(head)}, ${size}): head проходит ${size - 1} ${nodesRu(size - 1)} вперёд, до ${val(end)}: кусок — ${show(piece)}`
          : `split(${val(head)}, ${size}): список кончается раньше, на ${val(end)}, и кусок короче: ${show(piece)}`,
    );
    const rest = end + 1 < N ? end + 1 : null;
    cut = end + 1;
    const wasLinked = links[k]?.[end] === true;
    const row = links[k];
    if (row) row[end] = false;
    setVars({ head: val(end), size: String(size), rest: val(rest) });
    push(
      19,
      rest === null || !wasLinked
        ? `${val(end)} is the last node: rest = none, and ${show(piece)} is a list of its own`
        : `rest = ${val(rest)}, and the link ${val(end)} → ${val(rest)} is cut: ${show(piece)} is a list of its own`,
      rest === null || !wasLinked
        ? `${val(end)} — последний узел: rest = none, и ${show(piece)} — отдельный список`
        : `rest = ${val(rest)}, и ссылка ${val(end)} → ${val(rest)} разрезана: ${show(piece)} — отдельный список`,
    );
    call.ret = val(rest);
    push(20, `Return rest, ${val(rest)}`, `Возвращаем rest, ${val(rest)}`);
    calls.leave();
    return rest;
  };

  // Merges the pieces [lo, mid) and [mid, hi) of the row being read into the same places of the row below, after prev.
  const mergeAfter = (mid: number, hi: number): number => {
    const A = (vals[k] ?? []).slice(lo, mid) as number[];
    const B = (vals[k] ?? []).slice(mid, hi) as number[];
    const call = calls.enter('mergeAfter', `${prev}, ${list(A)}, ${list(B)}`);
    const out = vals[k + 1] ?? [];
    const outLinks = links[k + 1] ?? [];
    for (let o = lo; o < hi; o++) out[o] = null;
    let i = lo;
    let j = mid;
    let o = lo;
    let tailAt = prevAt;
    const tailName = (): string => (tailAt === DUMMY ? 'dummy' : String(out[tailAt]));
    const state = (): void => {
      setVars({ prev, a: list(A.slice(i - lo)), b: list(B.slice(j - mid)), tail: tailName() });
      tags = [{ row: k + 1, at: tailAt, name: 'tail', up: false }];
      if (i < mid) tags.push({ row: k, at: i, name: 'a', up: true });
      if (j < hi) tags.push({ row: k, at: j, name: 'b', up: true });
    };
    const link = (v: number): void => {
      out[o] = v;
      if (tailAt !== DUMMY) outLinks[tailAt] = true;
      fresh.push(o);
      tailAt = o;
      o++;
    };
    state();
    push(
      23,
      `mergeAfter(${prev}, ${list(A)}, ${list(B)}): tail = prev, ${prev}. The merged piece grows behind it`,
      `mergeAfter(${prev}, ${list(A)}, ${list(B)}): tail = prev, ${prev}. Слитый кусок растёт за ним`,
    );
    for (;;) {
      const x = A[i - lo];
      const y = B[j - mid];
      if (x === undefined || y === undefined) {
        push(
          24,
          `${x === undefined ? 'a' : 'b'} is none: the loop stops`,
          `${x === undefined ? 'a' : 'b'} — none: цикл заканчивается`,
        );
        break;
      }
      push(24, `a and b both have nodes: compare their heads, ${x} and ${y}`, `В a и b есть узлы: сравниваем головы, ${x} и ${y}`);
      const fromA = x <= y;
      taken[fromA ? i++ : j++] = true;
      link(fromA ? x : y);
      state();
      push(
        25,
        fromA ? `${x} ≤ ${y}: tail.next = ${x}, a steps on, tail moves to ${x}` : `${y} < ${x}: tail.next = ${y}, b steps on, tail moves to ${y}`,
        fromA ? `${x} ≤ ${y}: tail.next = ${x}, a шагает дальше, tail переходит на ${x}` : `${y} < ${x}: tail.next = ${y}, b шагает дальше, tail переходит на ${y}`,
      );
    }
    const fromA = i < mid;
    const rest = fromA ? A.slice(i - lo) : B.slice(j - mid);
    const keep = tailAt;
    // The rest joins the result, but a and b stay where they are: this line only sets tail.next.
    const from = fromA ? i : j;
    rest.forEach((v, r) => {
      taken[from + r] = true;
      link(v);
    });
    // tail.next takes the whole rest with one link; tail itself walks along it only on the next line.
    const end = tailAt;
    tailAt = keep;
    state();
    push(
      26,
      rest.length > 1
        ? `tail.next = ${fromA ? 'a' : 'b'}: the rest, ${show(rest)}, is sorted and joins with one link`
        : `tail.next = ${fromA ? 'a' : 'b'}: ${rest[0]} is larger than everything before it and joins without a comparison`,
      rest.length > 1
        ? `tail.next = ${fromA ? 'a' : 'b'}: остаток ${show(rest)} отсортирован и цепляется одной ссылкой`
        : `tail.next = ${fromA ? 'a' : 'b'}: ${rest[0]} больше всего, что перед ним, и цепляется без сравнения`,
    );
    tailAt = end;
    state();
    call.ret = tailName();
    push(
      27,
      `tail walks to the end of the merged piece, ${tailName()}, and returns it`,
      `tail доходит до конца слитого куска, ${tailName()}, и возвращает его`,
    );
    calls.leave();
    return end;
  };

  const root = calls.enter('sortList', show(LIST));
  set({ n: String(N) });
  push(1, `sortList(${show(LIST)}): n = ${N}, one walk along the list counts the nodes`, `sortList(${show(LIST)}): n = ${N}, один проход по списку считает узлы`);
  push(
    2,
    `dummy.next = head: a spare node in front of ${LIST[0]}, so the first merged piece has a node to hang after too`,
    `dummy.next = head: запасной узел перед ${LIST[0]}, чтобы и первому слитому куску было за что зацепиться`,
  );
  set({ size: String(size) });
  push(3, 'size = 1: a piece of one node is sorted already', 'size = 1: кусок из одного узла уже отсортирован');
  for (;;) {
    main();
    mainTags();
    push(
      4,
      size < N ? `${size} < ${N}: pieces of ${size} do not cover the list yet, so one more pass` : `${size} < ${N} is false: one piece is the whole list, and it is sorted`,
      size < N ? `${size} < ${N}: куски по ${size} ещё не весь список, нужен ещё проход` : `${size} < ${N} неверно: один кусок — весь список, и он отсортирован`,
    );
    if (size >= N) break;
    inPass = true;
    vals.push(LIST.map(() => undefined));
    links.push(LIST.map(() => false));
    taken = LIST.map(() => false);
    prevAt = DUMMY;
    prev = 'dummy';
    curr = null;
    set({ prev });
    mainTags();
    push(5, 'prev = dummy: the pieces of this pass will hang after it, one after another', 'prev = dummy: куски этого прохода будут цепляться за ним, один за другим');
    curr = 0;
    set({ curr: val(curr) });
    mainTags();
    push(6, `curr = dummy.next, ${val(0)}: the pass starts from the head`, `curr = dummy.next, ${val(0)}: проход начинается с головы`);
    for (;;) {
      main();
      mainTags();
      push(
        7,
        curr !== null ? `curr is ${val(curr)}, not none: there are nodes left to merge` : 'curr is none: every piece of this pass is merged',
        curr !== null ? `curr — ${val(curr)}, не none: ещё есть что сливать` : 'curr — none: все куски этого прохода слиты',
      );
      if (curr === null) break;
      lo = curr;
      cut = lo;
      left = show(chain(lo));
      set({ left });
      mainTags();
      push(8, `left = curr, ${val(lo)}: the left piece starts here`, `left = curr, ${val(lo)}: здесь начинается левый кусок`);
      // Each helper is called on its own line first, so that line stays lit while the caller waits (MAR-275).
      push(
        9,
        `right = split(left, ${size}): cut ${size === 1 ? 'one node' : `${size} nodes`} off for the left piece`,
        `right = split(left, ${size}): отрезаем ${size === 1 ? 'один узел' : `${size} ${nodesRu(size)}`} на левый кусок`,
      );
      const r1 = split(lo);
      const mid = r1 ?? N;
      left = show((vals[k] ?? []).slice(lo, mid));
      right = list(chain(r1));
      calls.back(`right = ${val(r1)}`);
      set({ left, right });
      mainTags();
      push(
        9,
        r1 === null ? 'right = none: no nodes are left for a right piece' : `right = ${val(r1)}: the right piece starts here`,
        r1 === null ? 'right = none: на правый кусок узлов не осталось' : `right = ${val(r1)}: здесь начинается правый кусок`,
      );
      push(10, `curr = split(right, ${size}): cut the right piece off the rest`, `curr = split(right, ${size}): отрезаем правый кусок от остатка`);
      const r2 = split(r1);
      const hi = r2 ?? N;
      right = list((vals[k] ?? []).slice(mid, hi) as number[]);
      curr = r2;
      calls.back(`curr = ${val(r2)}`);
      set({ right, curr: val(curr) });
      mainTags();
      push(
        10,
        r2 === null ? 'curr = none: these two pieces end the list' : `curr = ${val(r2)}: the next two pieces start here`,
        r2 === null ? 'curr = none: эти два куска — конец списка' : `curr = ${val(r2)}: здесь начинаются следующие два куска`,
      );
      push(
        11,
        `prev = mergeAfter(prev, left, right): merge ${left} and ${right} and hang them after ${prev}`,
        `prev = mergeAfter(prev, left, right): сливаем ${left} и ${right} и цепляем за ${prev}`,
      );
      prevAt = mergeAfter(mid, hi);
      prev = String(vals[k + 1]?.[prevAt]);
      calls.back(`prev = ${prev}`);
      set({ prev });
      mainTags();
      push(
        11,
        `prev = ${prev}: the merged piece ends at ${prev}, and the next one will hang after it`,
        `prev = ${prev}: слитый кусок кончается на ${prev}, следующий прицепится за ним`,
      );
    }
    inPass = false;
    k++;
    size *= 2;
    lo = -1;
    cut = -1;
    curr = null;
    set({ size: String(size) });
    mainTags();
    push(12, `size = ${size}: after this pass the sorted pieces are twice as long`, `size = ${size}: после этого прохода отсортированные куски вдвое длиннее`);
  }
  // What dummy.next leads to: the last row's nodes, as far as their links go.
  const answer = chainOf(vals.at(-1) ?? [], links.at(-1) ?? []);
  root.ret = show(answer);
  tags = [];
  push(
    13,
    `Return dummy.next, ${answer[0]}: the list is ${answer.join(' → ')}, with no recursion and not one node copied`,
    `Возвращаем dummy.next, ${answer[0]}: список ${answer.join(' → ')}, без рекурсии и без единой копии узла`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  let s = '';
  view.vals.forEach((row, r) => {
    const y = yAt(r);
    s += text(8, y + CH / 2, r === 0 ? T('list', 'список')[lang] : `size ${2 ** (r - 1)}`, 'ts', 'start');
    const states = view.states[r] ?? [];
    for (let i = 0; i + 1 < row.length; i++) {
      if (!view.links[r]?.[i] || row[i] === undefined || row[i] === null || row[i + 1] === undefined || row[i + 1] === null) continue;
      const x = xAt(r, i) + CW;
      const kind: EdgeKind = states[i] === 'out' || states[i + 1] === 'out' ? 'out' : states[i] === 'new' ? 'new' : 'tree';
      s += edge(x, y + CH / 2, xAt(r, i + 1), y + CH / 2, kind, { arrow: true });
    }
    row.forEach((v, i) => {
      if (v !== undefined) s += cell(xAt(r, i), y, CW, CH, states[i] ?? 'new', v);
    });
  });
  // Names on one node are joined; the spare node in front of a row is named by its own word.
  const at = new Map<string, Tag[]>();
  for (const t of view.tags) at.set(`${t.row}:${t.at}:${t.up}`, [...(at.get(`${t.row}:${t.at}:${t.up}`) ?? []), t]);
  for (const ts of at.values()) {
    const t = ts[0];
    if (!t) continue;
    const name = ts.map((x) => x.name).join(', ');
    const y = t.up ? yAt(t.row) - 8 : yAt(t.row) + CH + 12;
    if (t.at === DUMMY) s += text(xAt(t.row, 0) - 6, y, `${name} → dummy`, 'th sm', 'end');
    else s += text(xAt(t.row, t.at) + CW / 2, y, name, 'th sm');
  }
  return svg(yAt(ROWS - 1) + CH + 22, s, `sort ${show(LIST)} without recursion`);
}

const alt: AltRun<View> = {
  example: T(
    `sort the linked list ${LIST.join(' → ')} bottom-up, without recursion: merge neighbouring pieces of 1 node, then of 2, until one piece is the whole list.`,
    `отсортировать связный список ${LIST.join(' → ')} слиянием снизу вверх, без рекурсии: слить соседние куски по 1 узлу, потом по 2, пока кусок не станет всем списком.`,
  ),
  why: {
    en: [
      'A piece of one node is sorted. Each pass merges neighbouring sorted pieces of size nodes into sorted pieces of twice the size, so after the pass where size reaches n the whole list is one sorted piece.',
      'split cuts a piece off and returns where the rest begins: the pieces become lists of their own, so a merge never runs past its piece. When there are no nodes left for right, it is none and left is linked on as it is.',
      'mergeAfter hangs the merged piece after prev and returns its tail, so the next piece hangs right behind it and the list never falls apart.',
    ],
    ru: [
      'Кусок из одного узла отсортирован. Каждый проход сливает соседние отсортированные куски по size узлов в отсортированные куски вдвое длиннее, и после прохода, где size доходит до n, весь список — один отсортированный кусок.',
      'split отрезает кусок и возвращает начало остатка: куски становятся отдельными списками, и слияние не убежит за свой кусок. Если на right узлов не хватило, он none, и left перецепляется как есть.',
      'mergeAfter цепляет слитый кусок за prev и возвращает его хвост, поэтому следующий кусок встаёт сразу за ним, и список не рвётся.',
    ],
  },
  complexity: T(
    'Time O(n log n): size doubles, so there are log n passes, and each pass walks every node a constant number of times. Memory O(1): no call stack and no copies, only a few pointers.',
    'Время O(n log n): size удваивается, значит проходов log n, и каждый проходит каждый узел постоянное число раз. Память O(1): ни стека вызовов, ни копий — только несколько указателей.',
  ),
  code: [
    'function sortList(head):',
    '    n = length of the list',
    '    dummy.next = head  // a spare node in front of the list',
    '    size = 1',
    '    while size < n:',
    '        prev = dummy',
    '        curr = dummy.next',
    '        while curr is not none:',
    '            left = curr',
    '            right = split(left, size)',
    '            curr = split(right, size)',
    '            prev = mergeAfter(prev, left, right)',
    '        size = size * 2',
    '    return dummy.next',
    '',
    'function split(head, size):',
    '    if head is none:',
    '        return none',
    '    step head size - 1 nodes on, or to the end',
    '    rest = head.next, then cut: head.next = none',
    '    return rest',
    '',
    'function mergeAfter(prev, a, b):',
    '    tail = prev',
    '    while a and b are not none:',
    '        link the smaller head behind tail, step on',
    '    tail.next = whichever of a and b is left',
    '    walk tail to the end of the list and return it',
  ],
  legend: [
    ['fr', T('the two pieces being merged', 'два сливаемых куска')],
    ['cur', T('node just linked', 'только что прицепленный узел')],
    ['done', T('merged, sorted piece', 'слитый отсортированный кусок')],
    ['new', T('waiting for its turn, or a slot not filled yet', 'ждёт своей очереди или ещё не заполнен')],
    ['out', T('already merged into the row below', 'уже слито в строку ниже')],
  ],
  frames,
  render,
  check(fs) {
    const want = [...LIST];
    for (let i = 1; i < want.length; i++)
      for (let j = i; j > 0 && (want[j - 1] ?? 0) > (want[j] ?? 0); j--) [want[j - 1], want[j]] = [want[j] ?? 0, want[j - 1] ?? 0];
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    if (got !== show(want)) return { ok: false, msg: `returned ${got}, brute force ${show(want)}` };
    // The drawn result is one list: from its head, the links reach every node in order and end on the last one.
    const drawn = chainOf(last?.view.vals.at(-1) ?? [], last?.view.links.at(-1) ?? []);
    return show(drawn) === show(want) ? { ok: true } : { ok: false, msg: `drawn from the head ${show(drawn)}, brute force ${show(want)}` };
  },
};

export default alt;
