import { T, svg, text, node, edge, pointer, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

const A = [2, 5, 8];
const B = [3, 4, 9];
// Node ids: a's nodes 0..2, b's nodes 3..5, then the dummy.
const VALS = [...A, ...B];
const DUMMY = VALS.length;
const inA = (id: number): boolean => id < A.length;
const R = 14;
const YA = 50;
const YB = 120;
const DY = (YA + YB) / 2;
const DW = 22;
const NONE_X = 340;
// Each node sits in the column of its place in the merged list, so the merged chain runs left to right.
const RANK = VALS.map((v, i) => VALS.filter((u, j) => u < v || (u === v && j < i)).length);
const NX = (id: number): number => (id === DUMMY ? 30 : 78 + (RANK[id] ?? 0) * 42);
const NY = (id: number): number => (id === DUMMY ? DY : inA(id) ? YA : YB);

type Ptr = { id: number | null; row: 'a' | 'b'; name: string };
type View = { next: (number | null)[]; wired: boolean[]; hot: number | null; tail: number; take: number | null; ptrs: Ptr[]; end: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next: (number | null)[] = VALS.map((_, i) => (i === A.length - 1 || i === VALS.length - 1 ? null : i + 1));
  next.push(null);
  const wired = next.map(() => false);
  let a: number | null = 0;
  let b: number | null = A.length;
  let tail: number | null = null;
  const name = (id: number | null): string => (id === null ? 'none' : id === DUMMY ? 'dummy' : String(VALS[id]));
  const push = (line: number, en: string, ru: string, { hot = null as number | null, take = null as number | null, end = false } = {}): void => {
    f.push({
      line,
      vars: [['tail', tail === null ? show(tail) : name(tail)], ['a', name(a)], ['b', name(b)]],
      cap: T(en, ru),
      view: {
        next: [...next],
        wired: [...wired],
        hot,
        tail: tail ?? DUMMY,
        take,
        ptrs: end ? [] : [{ id: a, row: 'a', name: 'a' }, { id: b, row: 'b', name: 'b' }, ...(tail === null ? [] : [{ id: tail, row: 'b' as const, name: 'tail' }])],
        end,
      },
    });
  };

  push(1, 'Make a dummy node: the merged list will hang off it, so even the first node is just "append after tail"', 'Создаём фиктивный узел: слитый список будет висеть на нём, и даже первый узел — просто «добавить после tail»');
  tail = DUMMY;
  push(2, 'tail = dummy: the merged list is empty, its last node is the dummy', 'tail = dummy: слитый список пуст, его последний узел — dummy');
  for (;;) {
    if (a === null || b === null) {
      push(3, `${a === null ? 'a' : 'b'} is none: that list is used up, stop comparing`, `${a === null ? 'a' : 'b'} стал none: этот список кончился, сравнивать больше не с чем`);
      break;
    }
    push(3, `a is ${name(a)}, b is ${name(b)}: both lists still have nodes`, `a — ${name(a)}, b — ${name(b)}: в обоих списках ещё есть узлы`);
    const va = VALS[a] ?? 0;
    const vb = VALS[b] ?? 0;
    const t: number = tail ?? DUMMY;
    if (va <= vb) {
      push(4, `${va} ≤ ${vb}: a's node is smaller`, `${va} ≤ ${vb}: узел из a меньше`, { take: a });
      next[t] = a;
      wired[t] = true;
      push(5, `tail.next = a: hang ${va} after ${name(t)}`, `tail.next = a: цепляем ${va} после ${name(t)}`, { hot: t, take: a });
      a = next[a] ?? null;
      push(6, `a moves on to ${name(a)}`, `a переходит дальше: на ${name(a)}`, { hot: t, take: next[t] ?? null });
    } else {
      push(4, `Is ${va} ≤ ${vb}? No`, `${va} ≤ ${vb}? Нет`);
      push(7, `So b's node ${vb} is smaller`, `Значит, меньше узел ${vb} из b`, { take: b });
      next[t] = b;
      wired[t] = true;
      push(8, `tail.next = b: hang ${vb} after ${name(t)}`, `tail.next = b: цепляем ${vb} после ${name(t)}`, { hot: t, take: b });
      b = next[b] ?? null;
      push(9, `b moves on to ${name(b)}`, `b переходит дальше: на ${name(b)}`, { hot: t, take: next[t] ?? null });
    }
    tail = next[t] ?? DUMMY;
    push(10, `tail = tail.next: the merged list now ends at ${name(tail)}`, `tail = tail.next: теперь слитый список кончается на ${name(tail)}`);
  }
  const rest = a ?? b;
  const t: number = tail ?? DUMMY;
  next[t] = rest;
  wired[t] = true;
  const left: string[] = [];
  for (let i = rest; i !== null; i = next[i] ?? null) left.push(name(i));
  push(
    11,
    `Attach what is left of ${a === null ? 'b' : 'a'} in one move: ${left.join(' → ')} is already sorted`,
    `Пришиваем остаток ${a === null ? 'b' : 'a'} одним действием: ${left.join(' → ')} уже отсортирован`,
    { hot: t },
  );
  const merged: string[] = [];
  for (let i = next[DUMMY] ?? null; i !== null; i = next[i] ?? null) merged.push(name(i));
  push(12, `Return dummy.next, skipping the dummy: ${merged.join(' → ')}`, `Возвращаем dummy.next, пропуская сам dummy: ${merged.join(' → ')}`, { end: true });
  return f;
}

const variant: Variant<View> = {
  id: 'dummy',
  label: T('Dummy head', 'Фиктивная голова'),
  example: T(
    `merge the sorted linked lists ${A.join(' → ')} and ${B.join(' → ')} into one sorted list by rewiring their nodes. Answer: 2 → 3 → 4 → 5 → 8 → 9.`,
    `слить отсортированные связные списки ${A.join(' → ')} и ${B.join(' → ')} в один отсортированный, перецепляя их узлы. Ответ: 2 → 3 → 4 → 5 → 8 → 9.`,
  ),
  idea: T(
    'The same, but put an empty placeholder node before the head. Then the first node is like any other and needs no special case.',
    'То же, но перед началом списка ставим пустой узел-заглушку. Тогда первый узел ничем не отличается от остальных, и для него не нужен отдельный случай.',
  ),
  how: {
    en: [
      'Reach for a dummy whenever the head itself may change: merging, removing nodes from the front, splitting into parts.',
      'Keep tail on the last node of the answer and only ever append after it: tail.next = node, then tail = tail.next.',
      'Move the pointer of the list you took from. When one list runs out, attach the rest of the other in one step.',
      'Return dummy.next. To partition a list or drop duplicate runs, build one or two answers with their own dummies and join them at the end.',
    ],
    ru: [
      'Бери фиктивный узел всякий раз, когда может поменяться сама голова: при слиянии, удалении узлов из начала, делении на части.',
      'Держи tail на последнем узле ответа и добавляй только после него: tail.next = node, потом tail = tail.next.',
      'Сдвигай указатель того списка, из которого взял узел. Когда один список кончился, пришей остаток другого за один шаг.',
      'Верни dummy.next. Чтобы разделить список или выкинуть повторы, собери один или два ответа, каждый со своим фиктивным узлом, и соедини их в конце.',
    ],
  },
  code: [
    'function merge(a, b):',
    '    dummy = new node',
    '    tail = dummy',
    '    while a and b are not none:',
    '        if a.val <= b.val:',
    '            tail.next = a',
    '            a = a.next',
    '        else:',
    '            tail.next = b',
    '            b = b.next',
    '        tail = tail.next',
    '    tail.next = a if a is not none else b',
    '    return dummy.next',
  ],
  legend: [
    ['new', T('waiting in a or b', 'ждёт в a или b')],
    ['fr', T('front of a or b', 'первый в a или b')],
    ['alt', T('smaller, taken next', 'меньший, берём')],
    ['cur', T('tail', 'tail')],
    ['done', T('merged', 'в слитом списке')],
  ],
  frames,
  render(view) {
    let s = '';
    const box = (x: number, y: number, w: number, st: CellState, label: string): string =>
      `<g class="st-${st} nil"><rect x="${x - w}" y="${y - 10}" width="${w * 2}" height="20" rx="5"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${label}</text></g>`;
    view.next.forEach((j, i) => {
      const kind: EdgeKind = view.hot === i ? 'cur' : view.wired[i] ? 'tree' : 'new';
      const r1 = i === DUMMY ? DW : R;
      if (j === null) {
        if (i !== DUMMY) s += edge(NX(i), NY(i), NONE_X - 18, NY(i), kind, { r1, arrow: true });
        return;
      }
      s += edge(NX(i), NY(i), NX(j), NY(j), kind, { r1, r2: R, arrow: true });
    });
    s += box(NONE_X, YA, 18, 'new', 'none') + box(NONE_X, YB, 18, 'new', 'none');
    const fronts = new Set(view.ptrs.filter((p) => p.name !== 'tail').map((p) => p.id));
    const merged = new Set<number>();
    // Nodes from the dummy up to tail are merged; whatever hangs after tail is not yet.
    if (view.tail !== DUMMY)
      for (let i = view.next[DUMMY] ?? null; i !== null && i !== view.tail && !merged.has(i); i = view.next[i] ?? null) merged.add(i);
    s += box(NX(DUMMY), DY, DW, view.end ? 'out' : view.tail === DUMMY ? 'cur' : 'new', 'dummy');
    VALS.forEach((v, i) => {
      const st: CellState = view.end
        ? 'done'
        : i === view.tail
          ? 'cur'
          : i === view.take
            ? 'alt'
            : fronts.has(i)
              ? 'fr'
              : merged.has(i)
                ? 'done'
                : 'new';
      s += node(NX(i), NY(i), R, st, v);
    });
    // Pointers on row a sit above it, pointers on row b and on the dummy sit below.
    const spots = new Map<string, { x: number; up: boolean; y: number; names: string[] }>();
    for (const p of view.ptrs) {
      const id = p.id;
      const up = id === null ? p.row === 'a' : id !== DUMMY && inA(id);
      const x = id === null ? NONE_X : NX(id);
      const y = id === null ? (up ? YA - 10 : YB + 10) : id === DUMMY ? DY + 10 : up ? NY(id) - R : NY(id) + R;
      const key = `${x},${y}`;
      const spot = spots.get(key) ?? { x, up, y, names: [] };
      spot.names.push(p.name);
      spots.set(key, spot);
    }
    for (const { x, up, y, names } of spots.values()) {
      const label = names.join(', ');
      if (up) s += `<path class="ptr" d="M${x} ${y - 5} l-6 -9 h12z"/>${text(x, y - 25, label, 'th sm')}`;
      else s += pointer(x, y + 5, label);
    }
    return svg(YB + 50, s);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got: number[] = [];
    for (let i = last.view.next[DUMMY] ?? null; i !== null && got.length <= VALS.length; i = last.view.next[i] ?? null) got.push(VALS[i] ?? NaN);
    const want = [...A, ...B].sort((x, y) => x - y);
    return last.line === 12 && show(got) === show(want) ? { ok: true } : { ok: false, msg: `merged ${show(got)}, brute force ${show(want)}` };
  },
};

export default variant;
