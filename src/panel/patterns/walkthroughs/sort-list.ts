// 148. Sort List, on our own list 8 → 3 → 5 → 1: merge sort, where a list has no index to split at. slow and fast
// find the middle, and slow.next = none cuts the list in two; merge then relinks the nodes in order. The key steps:
// the cut after 3, and the last merge, where b runs out and 8 joins the result whole, with no comparison.
import { W, T, callStack, cell, edge, show, svg, text } from '../core.ts';
import type { Call, CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const LIST = [8, 3, 5, 1];
const CW = 34;
const CH = 28;
const GAP = 14;
const SEG = 22;
const ROW = 62;
const TOP = 22;

// Every call of sortList gets one piece [lo, hi) of the list; slow cuts it after its first half, rounded up.
type Seg = { lo: number; hi: number; depth: number; parent: string | null };
const key = (lo: number, hi: number): string => `${lo}-${hi}`;
const SEGS = new Map<string, Seg>();
const split = (lo: number, hi: number, depth: number, parent: string | null): void => {
  SEGS.set(key(lo, hi), { lo, hi, depth, parent });
  if (hi - lo <= 1) return;
  const mid = lo + Math.ceil((hi - lo) / 2);
  split(lo, mid, depth + 1, key(lo, hi));
  split(mid, hi, depth + 1, key(lo, hi));
};
split(0, LIST.length, 0, null);
const DEPTH = Math.max(...[...SEGS.values()].map((s) => s.depth));

// On each level the pieces sit apart, so the deeper the level, the wider the row.
const XS: number[][] = [];
for (let d = 0; d <= DEPTH; d++) {
  const parts = [...SEGS.values()].filter((s) => s.depth === d || (s.depth < d && s.hi - s.lo === 1)).sort((a, b) => a.lo - b.lo);
  const width = LIST.length * CW + (LIST.length - parts.length) * GAP + (parts.length - 1) * SEG;
  let x = (W - width) / 2;
  const xs: number[] = [];
  parts.forEach((p, k) => {
    for (let i = p.lo; i < p.hi; i++) {
      xs[i] = x;
      x += CW + (i < p.hi - 1 ? GAP : 0);
    }
    if (k < parts.length - 1) x += SEG;
  });
  XS.push(xs);
}
const xAt = (d: number, i: number): number => XS[d]?.[i] ?? 0;
const yAt = (d: number): number => TOP + d * ROW;
const centre = (s: Seg): number => (xAt(s.depth, s.lo) + xAt(s.depth, s.hi - 1) + CW) / 2;

type Status = 'stack' | 'merging' | 'sorted' | 'used';
// cut: the place in the piece after which slow.next became none.
type Shown = { status: Status; vals: (number | null)[]; taken: boolean[]; last: number | null; cut: number | null };
type View = { segs: Record<string, Shown>; top: string | null; slow: number | null; fast: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const shown: Record<string, Shown> = {};
  const stack: string[] = [];
  const calls = callStack();
  let vars: [string, string][] = [];
  let slow: number | null = null;
  let fast: number | null = null;
  const nodeOf = (list: number[], k: number | null): string => (k === null ? '–' : k < list.length ? String(list[k]) : 'none');
  const setVars = (o: { head?: string; slow?: string; fast?: string; left?: string; right?: string; a?: string; b?: string }): void => {
    vars = [
      ['head', o.head ?? '–'],
      ['slow', o.slow ?? '–'],
      ['fast', o.fast ?? '–'],
      ['left', o.left ?? '–'],
      ['right', o.right ?? '–'],
      ['a', o.a ?? '–'],
      ['b', o.b ?? '–'],
    ];
  };
  const push = (line: number, en: string, ru: string): void => {
    const segs: Record<string, Shown> = {};
    for (const [k, s] of Object.entries(shown)) segs[k] = { ...s, vals: [...s.vals], taken: [...s.taken] };
    f.push({ line, vars, cap: T(en, ru), view: { segs, top: stack.at(-1) ?? null, slow, fast }, calls: calls.snapshot() });
    for (const s of Object.values(shown)) s.last = null;
  };

  const merge = (id: string, l: string, r: string, left: number[], right: number[]): number[] => {
    const me = shown[id];
    const L = shown[l];
    const R = shown[r];
    if (!me || !L || !R) return [];
    const record = calls.enter('merge', `${show(left)}, ${show(right)}`);
    const out: number[] = [];
    let i = 0;
    let j = 0;
    me.status = 'merging';
    me.vals = me.vals.map(() => null);
    me.cut = null;
    // A list that ran out is none, as the pseudocode has it.
    const list = (xs: number[]): string => (xs.length ? show(xs) : 'none');
    const rest = (): { a: string; b: string } => ({ a: list(left.slice(i)), b: list(right.slice(j)) });
    setVars(rest());
    push(
      15,
      `merge(${show(left)}, ${show(right)}): both lists are sorted. tail starts at a spare node in front of the result`,
      `merge(${show(left)}, ${show(right)}): оба списка отсортированы. tail стоит на запасном узле перед результатом`,
    );
    while (i < left.length && j < right.length) {
      const x = left[i] ?? 0;
      const y = right[j] ?? 0;
      const fromA = x <= y;
      const v = fromA ? x : y;
      if (fromA) L.taken[i++] = true;
      else R.taken[j++] = true;
      me.vals[out.length] = v;
      me.last = out.length;
      out.push(v);
      setVars(rest());
      push(
        17,
        fromA ? `${x} ≤ ${y}: tail.next = ${x}, a steps on` : `${y} < ${x}: tail.next = ${y}, b steps on`,
        fromA ? `${x} ≤ ${y}: tail.next = ${x}, a шагает дальше` : `${y} < ${x}: tail.next = ${y}, b шагает дальше`,
      );
    }
    const fromA = i < left.length;
    const tail = fromA ? left.slice(i) : right.slice(j);
    // a and b as they stand when tail.next takes what is left of one of them.
    setVars(rest());
    for (const v of tail) {
      if (i < left.length) L.taken[i++] = true;
      else R.taken[j++] = true;
      me.vals[out.length] = v;
      out.push(v);
    }
    me.last = out.length - 1;
    push(
      18,
      tail.length > 1
        ? `${fromA ? 'b' : 'a'} is empty: tail.next = ${fromA ? 'a' : 'b'}. The rest, ${show(tail)}, is sorted and joins with one link`
        : `${fromA ? 'b' : 'a'} is empty: tail.next = ${fromA ? 'a' : 'b'}. ${tail[0]} is larger than everything before it and joins whole, without a comparison`,
      tail.length > 1
        ? `${fromA ? 'b' : 'a'} пуст: tail.next = ${fromA ? 'a' : 'b'}. Остаток ${show(tail)} отсортирован и цепляется одной ссылкой`
        : `${fromA ? 'b' : 'a'} пуст: tail.next = ${fromA ? 'a' : 'b'}. ${tail[0]} больше всего, что перед ним, и цепляется целиком, без сравнения`,
    );
    me.status = 'sorted';
    L.status = 'used';
    R.status = 'used';
    record.ret = show(out);
    push(19, `Return dummy.next: ${show(out)}`, `Возвращаем dummy.next: ${show(out)}`);
    calls.leave();
    return out;
  };

  const sort = (lo: number, hi: number, caller: Call | null): number[] => {
    const id = key(lo, hi);
    const a = LIST.slice(lo, hi);
    shown[id] = { status: 'stack', vals: [...a], taken: a.map(() => false), last: null, cut: null };
    stack.push(id);
    const record = calls.enter('sortList', show(a));
    slow = null;
    fast = null;
    const n = a.length;
    if (n <= 1) {
      setVars({ head: nodeOf(a, 0) });
      // The call starts on its check, like every call (MAR-267), then returns.
      push(1, `sortList(${show(a)}): head.next is none, one node is already sorted`, `sortList(${show(a)}): head.next — none, один узел уже отсортирован`);
      record.ret = show(a);
      push(2, `Return it: ${show(a)}`, `Возвращаем его: ${show(a)}`);
      const me = shown[id];
      if (me) me.status = 'sorted';
      stack.pop();
      calls.leave();
      return a;
    }
    const head = nodeOf(a, 0);
    const v = (o: { left?: string; right?: string } = {}): void => setVars({ head, slow: nodeOf(a, slow), fast: nodeOf(a, fast), ...o });
    v();
    push(1, `sortList(${show(a)}): ${n} nodes, so split it`, `sortList(${show(a)}): ${n} узла, делим`);
    slow = 0;
    v();
    push(3, `slow = head, ${a[0]}`, `slow = head, ${a[0]}`);
    fast = 1;
    v();
    push(4, `fast = head.next, ${a[1]}: fast runs two nodes for every one of slow`, `fast = head.next, ${a[1]}: fast пробегает два узла, пока slow — один`);
    while (fast < n && fast + 1 < n) {
      slow++;
      v();
      push(6, `fast.next is ${a[fast + 1]}, not none: slow = slow.next, ${a[slow]}`, `fast.next — ${a[fast + 1]}, не none: slow = slow.next, ${a[slow]}`);
      fast += 2;
      v();
      push(7, `fast = fast.next.next, ${nodeOf(a, fast)}`, `fast = fast.next.next, ${nodeOf(a, fast)}`);
    }
    const s = slow;
    push(
      5,
      fast >= n ? `fast is none: slow, ${a[s]}, ends the first half` : `fast.next is none: slow, ${a[s]}, ends the first half`,
      fast >= n ? `fast — none: slow, ${a[s]}, замыкает первую половину` : `fast.next — none: slow, ${a[s]}, замыкает первую половину`,
    );
    const half1 = a.slice(0, s + 1);
    const half2 = a.slice(s + 1);
    v({ right: show(half2) });
    push(8, `right = slow.next, ${a[s + 1]}: the second half starts here`, `right = slow.next, ${a[s + 1]}: здесь начинается вторая половина`);
    const me = shown[id];
    if (me) me.cut = s;
    push(
      9,
      `slow.next = none: the link ${a[s]} → ${a[s + 1]} is gone, and the list falls apart into ${show(half1)} and ${show(half2)}`,
      `slow.next = none: ссылки ${a[s]} → ${a[s + 1]} больше нет, и список распадается на ${show(half1)} и ${show(half2)}`,
    );
    // Each call is made on its own line first (MAR-267), and its return lands back on it.
    push(10, `Sort the first half: sortList(${show(half1)})`, `Сортируем первую половину: sortList(${show(half1)})`);
    const left = sort(lo, lo + s + 1, record);
    slow = null;
    fast = null;
    calls.back(`left = ${show(left)}`);
    setVars({ head, left: show(left), right: show(half2) });
    push(10, `Back in sortList(${show(a)}): left = ${show(left)}`, `Снова в sortList(${show(a)}): left = ${show(left)}`);
    push(11, `Sort the second half: sortList(${show(half2)})`, `Сортируем вторую половину: sortList(${show(half2)})`);
    const right = sort(lo + s + 1, hi, record);
    slow = null;
    fast = null;
    calls.back(`right = ${show(right)}`);
    setVars({ head, left: show(left), right: show(right) });
    push(11, `Back in sortList(${show(a)}): right = ${show(right)}`, `Снова в sortList(${show(a)}): right = ${show(right)}`);
    push(12, `Both halves are sorted: merge(${show(left)}, ${show(right)})`, `Обе половины отсортированы: merge(${show(left)}, ${show(right)})`);
    const out = merge(id, key(lo, lo + s + 1), key(lo + s + 1, hi), left, right);
    calls.back(show(out));
    record.ret = show(out);
    setVars({ head, left: show(left), right: show(right) });
    push(
      12,
      caller ? `Return merge(left, right) = ${show(out)}` : `Return ${show(out)}: the whole list is sorted, and not one node was copied`,
      caller ? `Возвращаем merge(left, right) = ${show(out)}` : `Возвращаем ${show(out)}: весь список отсортирован, и ни один узел не скопирован`,
    );
    stack.pop();
    calls.leave();
    return out;
  };

  sort(0, LIST.length, null);
  return f;
}

function render(view: View): string {
  let s = '';
  for (const [id, sh] of Object.entries(view.segs)) {
    const seg = SEGS.get(id);
    if (!seg?.parent) continue;
    const par = SEGS.get(seg.parent);
    const ps = view.segs[seg.parent];
    if (!par || !ps) continue;
    const kind: EdgeKind = sh.status === 'used' ? 'out' : ps.status === 'merging' ? 'alt' : id === view.top ? 'cur' : 'tree';
    s += edge(centre(par), yAt(par.depth) + CH, centre(seg), yAt(seg.depth) - 14, kind);
  }
  for (const [id, sh] of Object.entries(view.segs)) {
    const seg = SEGS.get(id);
    if (!seg) continue;
    const y = yAt(seg.depth);
    const states = sh.vals.map((v, k): CellState =>
      sh.status === 'used' || sh.taken[k]
        ? 'out'
        : sh.status === 'merging'
          ? v === null
            ? 'new'
            : k === sh.last
              ? 'cur'
              : 'done'
          : sh.status === 'sorted'
            ? 'done'
            : id === view.top
              ? 'cur'
              : 'fr',
    );
    // The next links of the piece: none once cut, and only between nodes already in place while merging.
    for (let k = 0; k + 1 < sh.vals.length; k++) {
      if (sh.cut === k || sh.vals[k] === null || sh.vals[k + 1] === null) continue;
      const x = xAt(seg.depth, seg.lo + k) + CW;
      const kind: EdgeKind = sh.status === 'used' ? 'out' : sh.status === 'merging' || sh.status === 'sorted' ? 'tree' : 'new';
      s += edge(x, y + CH / 2, x + GAP, y + CH / 2, kind, { arrow: true });
    }
    sh.vals.forEach((v, k) => {
      s += cell(xAt(seg.depth, seg.lo + k), y, CW, CH, states[k] ?? 'new', v);
    });
    if (id === view.top) {
      for (const [k, name] of [[view.slow, 'slow'], [view.fast, 'fast']] as const)
        if (k !== null && k < sh.vals.length) s += text(xAt(seg.depth, seg.lo + k) + CW / 2, y - 8, name, 'th sm');
    }
  }
  return svg(yAt(DEPTH) + CH + 8, s, `sort ${show(LIST)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'sort-list',
  pattern: 'divide-conquer',
  titleRu: 'Сортировка связного списка',
  hook: T('Merge sort: find the middle with slow and fast pointers, cut, sort both halves, merge them, O(n log n).', 'Слияние: середина через медленный и быстрый указатели, разрез, сортировка половин, слияние — O(n log n).'),
  retold: T(
    `You get the head of a singly linked list of numbers. Sort it in increasing order and return the new head, ideally in O(n log n) time. Our list: ${LIST.join(' → ')} — the answer is ${[...LIST].sort((x, y) => x - y).join(' → ')}.`,
    `Дана голова односвязного списка чисел. Нужно отсортировать его по возрастанию и вернуть новую голову, лучше всего за O(n log n). Наш список: ${LIST.join(' → ')} — ответ ${[...LIST].sort((x, y) => x - y).join(' → ')}.`,
  ),
  example: T(
    `sort the linked list ${LIST.join(' → ')} with merge sort: find the middle with slow and fast, cut, sort the halves, merge.`,
    `отсортировать связный список ${LIST.join(' → ')} слиянием: найти середину через slow и fast, разрезать, отсортировать половины, слить.`,
  ),
  why: {
    en: [
      'fast moves twice as far as slow, so when fast runs out, slow stands at the end of the first half: the middle is found without an index or a count.',
      'slow.next = none makes the two halves separate lists, so each one is sorted by the same function on its own.',
      'merge takes the smaller head each time and relinks it behind tail; once one list runs out, the rest of the other is already sorted and larger, so it joins with one link.',
    ],
    ru: [
      'fast шагает вдвое дальше slow, поэтому, когда fast кончается, slow стоит в конце первой половины: середина найдена без индексов и подсчёта длины.',
      'slow.next = none превращает половины в два отдельных списка, и каждый сортирует та же функция сама по себе.',
      'merge каждый раз берёт меньшую голову и перевешивает её за tail; когда один список кончился, остаток другого уже отсортирован и больше, его цепляем одной ссылкой.',
    ],
  },
  complexity: T(
    'Time O(n log n): halving gives log n levels, and on each level finding the middles and merging pass every node a constant number of times. Memory O(log n): the call stack; the nodes are relinked, not copied.',
    'Время O(n log n): деление пополам даёт log n уровней, и на каждом поиск середин и слияния проходят каждый узел постоянное число раз. Память O(log n): стек вызовов; узлы перевешиваются, а не копируются.',
  ),
  code: [
    'function sortList(head):',
    '    if head is none or head.next is none:',
    '        return head',
    '    slow = head',
    '    fast = head.next',
    '    while fast is not none and fast.next is not none:',
    '        slow = slow.next',
    '        fast = fast.next.next',
    '    right = slow.next',
    '    slow.next = none  // cut the list after slow',
    '    left = sortList(head)',
    '    right = sortList(right)',
    '    return merge(left, right)',
    '',
    'function merge(a, b):',
    '    tail = dummy  // a spare node in front of the result',
    '    while a and b are not none:',
    '        link the smaller head behind tail, step on',
    '    tail.next = whichever of a and b is left',
    '    return dummy.next',
  ],
  legend: [
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call, or the node just linked', 'текущий вызов или только что прицепленный узел')],
    ['done', T('sorted', 'отсортировано')],
    ['new', T('merged list, not filled yet', 'слитый список, ещё не заполнен')],
    ['out', T('already merged upwards', 'уже слито наверх')],
  ],
  // Bottom-up merge sort, without recursion (MAR-274): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/sort-list.ts') },
  frames,
  render,
  check(fs) {
    const want = [...LIST];
    for (let i = 1; i < want.length; i++)
      for (let k = i; k > 0 && (want[k - 1] ?? 0) > (want[k] ?? 0); k--) [want[k - 1], want[k]] = [want[k] ?? 0, want[k - 1] ?? 0];
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    const drawn = last?.view.segs[key(0, LIST.length)]?.vals;
    if (got !== show(want)) return { ok: false, msg: `returned ${got}, brute force ${show(want)}` };
    return show(drawn) === show(want) ? { ok: true } : { ok: false, msg: `drawn ${show(drawn)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
