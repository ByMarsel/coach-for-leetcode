import { T, svg, text, node, edge, pointer } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

type Move = [number, number, EdgeKind];
type View = { slow: number | null; fast: number | null; moved: Move[]; removed: number | null; done: boolean; list: number[] };

const VALS = [8, 3, 5, 1, 9, 4];
const N_BACK = 2;
// Index 0 is the dummy node in front of the head, 1..L are the list, L + 1 stands for none.
const L = VALS.length;
const DUMMY = 0;
const NONE = L + 1;
const R = 14;
const Y = 64;
const X = (i: number): number => 22 + i * 42;
const NONE_X = X(NONE) + 2;
const name = (i: number | null): string => (i === null ? '–' : i === DUMMY ? 'dummy' : i === NONE ? 'none' : String(VALS[i - 1]));
const ordinalEn = (n: number): string => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;

const arcAbove = (x1: number, x2: number, y: number, lift: number, kind: EdgeKind): string =>
  `<path class="ed-${kind}" fill="none" d="M${x1} ${y} C${x1} ${y - lift} ${x2} ${y - lift} ${x2} ${y - 1}" marker-end="url(#arr-${kind})"/>`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next = Array.from({ length: L + 1 }, (_, i) => i + 1);
  let slow: number | null = null;
  let fast: number | null = null;
  let removed: number | null = null;
  const list = (): number[] => {
    const out: number[] = [];
    for (let i = next[DUMMY] ?? NONE; i !== NONE; i = next[i] ?? NONE) out.push(VALS[i - 1] ?? NaN);
    return out;
  };
  const push = (line: number, en: string, ru: string, moved: Move[] = [], done = false): void => {
    f.push({
      line,
      vars: [['slow', name(slow)], ['fast', name(fast)]],
      cap: T(en, ru),
      view: { slow, fast, moved, removed, done, list: list() },
    });
  };

  push(1, `Put a dummy node in front of the head ${name(1)}: then even the head has a node before it`, `Ставим перед головой ${name(1)} фиктивный узел dummy: теперь даже у головы есть узел перед ней`);
  fast = DUMMY;
  push(2, 'fast starts at dummy', 'fast начинает с dummy');
  slow = DUMMY;
  push(3, 'slow starts at dummy too', 'slow тоже начинает с dummy');
  for (let k = 1; k <= N_BACK; k++) {
    push(4, `Step ${k} of ${N_BACK}: fast moves alone`, `Шаг ${k} из ${N_BACK}: fast идёт один`);
    const f0 = fast;
    fast = next[fast] ?? NONE;
    push(5, `fast moves to ${name(fast)}: it is ${k} ${k === 1 ? 'node' : 'nodes'} ahead of slow`, `fast переходит на ${name(fast)}: он впереди slow на ${k} ${k === 1 ? 'узел' : 'узла'}`, [[f0, fast, 'alt']]);
  }
  for (;;) {
    const fn: number = next[fast] ?? NONE;
    if (fn === NONE) {
      push(
        6,
        `fast.next is none: fast is on the last node, so slow is ${N_BACK + 1} from the end, right before the node to remove`,
        `fast.next — none: fast на последнем узле, а slow — ${N_BACK + 1}-й с конца, прямо перед удаляемым`,
      );
      break;
    }
    push(6, `fast.next is ${name(fn)}, not none: keep going`, `fast.next — ${name(fn)}, не none: продолжаем`);
    const s0 = slow;
    slow = next[slow] ?? NONE;
    push(7, `slow moves to ${name(slow)}`, `slow переходит на ${name(slow)}`, [[s0, slow, 'cur']]);
    const f0 = fast;
    fast = next[fast] ?? NONE;
    push(8, `fast moves to ${name(fast)}: the gap stays ${N_BACK}`, `fast переходит на ${name(fast)}: разрыв по-прежнему ${N_BACK}`, [[f0, fast, 'alt']]);
  }
  const target = next[slow] ?? NONE;
  removed = target;
  next[slow] = next[target] ?? NONE;
  push(
    9,
    `Link ${name(slow)} straight to ${name(next[slow] ?? NONE)}: node ${name(target)}, the ${ordinalEn(N_BACK)} from the end, drops out`,
    `Связываем ${name(slow)} сразу с ${name(next[slow] ?? NONE)}: узел ${name(target)}, ${N_BACK}-й с конца, выпадает из списка`,
  );
  push(10, `Return dummy.next, the head ${name(next[DUMMY] ?? NONE)}: the list is ${list().join(' → ')}`, `Возвращаем dummy.next, голову ${name(next[DUMMY] ?? NONE)}: список ${list().join(' → ')}`, [], true);
  return f;
}

const variant: Variant<View> = {
  id: 'gap',
  label: T('n apart', 'На расстоянии n'),
  example: T(
    `remove the ${ordinalEn(N_BACK)} node from the end of the linked list ${VALS.join(' → ')} in one pass, without knowing its length. Answer: 8 → 3 → 5 → 1 → 4.`,
    `удалить ${N_BACK}-й с конца узел связного списка ${VALS.join(' → ')} за один проход, не зная его длины. Ответ: 8 → 3 → 5 → 1 → 4.`,
  ),
  idea: T(
    'The same, but both pointers move at one speed and the fast one starts n nodes ahead. When it reaches the end, the other is n nodes from the end, without counting the length.',
    'То же, но указатели идут с одной скоростью, а быстрый стартует на n узлов раньше. Когда он дошёл до конца, второй стоит в n узлах от конца, и длину считать не нужно.',
  ),
  how: {
    en: [
      'Spot it: a position counted from the end of a linked list, in one pass or without knowing the length.',
      'Put a dummy node in front of the head and start both pointers on it.',
      'Move fast n steps alone. Then move both by one until fast.next is none.',
      'slow is now right before the n-th node from the end: set slow.next = slow.next.next and return dummy.next.',
      'Rotate a list by k the same way: find the k-th node from the end, cut the list before it, and attach the old tail to the old head. Take k modulo the length first.',
    ],
    ru: [
      'Как узнать: позиция в связном списке считается от конца, а пройти нужно один раз или длина неизвестна.',
      'Поставь перед головой фиктивный узел dummy и начни с него оба указателя.',
      'Сдвинь fast на n шагов в одиночку. Потом двигай оба по одному, пока fast.next не станет none.',
      'Теперь slow стоит прямо перед n-м узлом с конца: сделай slow.next = slow.next.next и верни dummy.next.',
      'Так же поворачивают список на k: найди k-й узел с конца, разрежь список перед ним и прицепи старый хвост к старой голове. Сначала возьми k по модулю длины.',
    ],
  },
  code: [
    'function removeFromEnd(head, n):',
    '    dummy = new node whose next is head',
    '    fast = dummy',
    '    slow = dummy',
    '    repeat n times:',
    '        fast = fast.next',
    '    while fast.next is not none:',
    '        slow = slow.next',
    '        fast = fast.next',
    '    slow.next = slow.next.next',
    '    return dummy.next',
  ],
  legend: [
    ['cur', T('slow', 'slow')],
    ['alt', T('fast', 'fast')],
    ['out', T('removed node', 'удалённый узел')],
    ['done', T('the list returned', 'итоговый список')],
  ],
  frames,
  render(view) {
    let s = text(X(1), Y - R - 12, 'head', 'ts');
    s += text(X(DUMMY), Y - R - 12, 'dummy', 'ts');
    for (let i = 0; i <= L; i++) {
      const j = i + 1;
      if (view.removed !== null && i === view.removed - 1) {
        // slow now skips the removed node; its old link stays, dashed.
        s += arcAbove(X(i), j + 1 === NONE ? NONE_X : X(j + 1), Y - R, 36, view.done ? 'new' : 'cur');
        s += edge(X(i), Y, X(j), Y, 'out', { r1: R, r2: R });
        continue;
      }
      const kind: EdgeKind = view.removed === i ? 'out' : (view.moved.find(([a, b]) => a === i && b === j)?.[2] ?? 'new');
      s += j === NONE ? edge(X(i), Y, NONE_X - 18, Y, kind, { r1: R, arrow: true }) : edge(X(i), Y, X(j), Y, kind, { r1: R, r2: R, arrow: true });
    }
    for (let i = 0; i <= L; i++) {
      const state: CellState =
        i === view.removed
          ? 'out'
          : view.done
            ? i === DUMMY
              ? 'new'
              : 'done'
            : i === view.slow
              ? 'cur'
              : i === view.fast
                ? 'alt'
                : 'new';
      s += node(X(i), Y, R, state, i === DUMMY ? 'D' : VALS[i - 1]);
    }
    s += `<g class="st-new nil"><rect x="${NONE_X - 18}" y="${Y - 9}" width="36" height="18" rx="5"/><text x="${NONE_X}" y="${Y}" text-anchor="middle" dominant-baseline="central">none</text></g>`;
    if (!view.done) {
      const names = new Map<number, string[]>();
      if (view.slow !== null) names.set(view.slow, ['slow']);
      if (view.fast !== null) names.set(view.fast, [...(names.get(view.fast) ?? []), 'fast']);
      for (const [i, list] of names) s += pointer(X(i), Y + R + 5, list.join(', '));
    }
    return svg(Y + R + 34, s);
  },
  check(fs) {
    const want = [...VALS];
    want.splice(VALS.length - N_BACK, 1);
    const last = fs.at(-1);
    const got = last?.view.list ?? [];
    return last?.line === 10 && got.join() === want.join() ? { ok: true } : { ok: false, msg: `list ${got.join(' → ')}, brute force ${want.join(' → ')}` };
  },
};

export default variant;
