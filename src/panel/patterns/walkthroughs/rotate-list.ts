// 61. Rotate List, on our own example with k larger than the length: count the nodes, take k mod length, then the
// card's fast and slow k apart find the last k nodes. The tail is hooked to the old head, so for a moment the list
// is a ring, and cutting it after slow gives the turned list. The drawing always follows the list from head.
import { T, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, chainOrder, circle, circleAt, hop, link, noneBox, tags, walk } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';
import { stepsEn, stepsRu } from './loop-drawing.ts';

const VALS = [3, 8, 1, 6, 4];
const K = 7;
const L = VALS.length;
const R = 14;
const Y = 54;
const SLOT = (k: number): number => 36 + k * 58;
const NONE_X = SLOT(L);

type Move = [number, number, EdgeKind];
type View = {
  next: (number | null)[];
  order: number[];
  head: number;
  node: number | null;
  slow: number | null;
  fast: number | null;
  moved: Move[];
  hot: number | null;
  end: boolean;
};

const want = (): number[] => {
  const k = K % L;
  return [...VALS.slice(L - k), ...VALS.slice(0, L - k)];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next: (number | null)[] = VALS.map((_, i) => (i + 1 < L ? i + 1 : null));
  let order = VALS.map((_, i) => i);
  let head = 0;
  let k = K;
  let length: number | null = null;
  let node: number | null = null;
  let slow: number | null = null;
  let fast: number | null = null;
  // node is '–' until its line runs; after that null is none.
  let nodeSet = false;
  const name = (i: number | null): string => (i === null ? 'none' : String(VALS[i]));
  const push = (line: number, en: string, ru: string, moved: Move[] = [], hot: number | null = null, end = false): void => {
    order = chainOrder(next, head, order);
    f.push({
      line,
      vars: [
        ['head', name(head)],
        ['k', String(k)],
        ['length', length === null ? '–' : String(length)],
        ['node', nodeSet ? name(node) : '–'],
        ['fast', fast === null ? '–' : name(fast)],
        ['slow', slow === null ? '–' : name(slow)],
      ],
      cap: T(en, ru),
      view: { next: [...next], order: [...order], head, node: nodeSet ? node : null, slow, fast, moved, hot, end },
    });
  };

  push(1, `head is ${name(head)}, not none: the list is not empty`, `head — ${name(head)}, не none: список не пуст`);
  length = 0;
  push(3, 'length = 0: first count the nodes', 'length = 0: сначала посчитаем узлы');
  node = head;
  nodeSet = true;
  push(4, `node = head, ${name(node)}`, `node = head, ${name(node)}`);
  for (;;) {
    if (node === null) {
      push(5, `node is none: the list has ${length} nodes`, `node — none: в списке ${length} узлов`);
      break;
    }
    push(5, `node is ${name(node)}, not none`, `node — ${name(node)}, не none`);
    length += 1;
    push(6, `length = ${length}`, `length = ${length}`);
    const n0: number = node;
    node = next[n0] ?? null;
    push(7, `node = ${name(node)}`, `node = ${name(node)}`, node === null ? [] : [[n0, node, 'tree']]);
  }
  const k0 = k;
  k = k0 % length;
  push(
    8,
    `k = ${k0} mod ${length} = ${k}: turning the list ${length} times brings every node back to its place, so ${k0} turns are the same as ${k}`,
    `k = ${k0} mod ${length} = ${k}: ${length} поворотов возвращают каждый узел на место, поэтому ${k0} поворотов — то же, что ${k}`,
  );
  fast = head;
  push(9, `fast = head, ${name(fast)}`, `fast = head, ${name(fast)}`);
  slow = head;
  push(10, `slow = head, ${name(slow)}`, `slow = head, ${name(slow)}`);
  for (let s = 1; s <= k; s++) {
    push(11, `Step ${s} of k = ${k}: fast moves alone`, `Шаг ${s} из k = ${k}: fast идёт один`);
    const f0: number = fast ?? 0;
    fast = next[f0] ?? null;
    push(12, `fast moves to ${name(fast)}: ${stepsEn(s)} ahead of slow`, `fast переходит на ${name(fast)}: на ${stepsRu(s)} впереди slow`, fast === null ? [] : [[f0, fast, 'alt']]);
  }
  for (;;) {
    const fn = next[fast ?? 0] ?? null;
    if (fn === null) {
      push(
        13,
        `fast.next is none: fast is on the tail ${name(fast)}, and slow, ${stepsEn(k)} behind, is on ${name(slow)}. The ${k} nodes after slow go to the front`,
        `fast.next — none: fast на хвосте ${name(fast)}, а slow, на ${stepsRu(k)} позади, на ${name(slow)}. Все узлы после slow, их ${k}, уйдут в начало`,
      );
      break;
    }
    push(13, `fast.next is ${name(fn)}, not none: go on`, `fast.next — ${name(fn)}, не none: продолжаем`);
    const s0: number = slow ?? 0;
    slow = next[s0] ?? null;
    push(14, `slow moves to ${name(slow)}`, `slow переходит на ${name(slow)}`, slow === null ? [] : [[s0, slow, 'cur']]);
    const f0: number = fast ?? 0;
    fast = fn;
    push(15, `fast moves to ${name(fast)}: the gap stays ${k}`, `fast переходит на ${name(fast)}: разрыв по-прежнему ${k}`, [[f0, fn, 'alt']]);
  }
  const tail: number = fast ?? 0;
  next[tail] = head;
  push(
    16,
    `fast.next = head: the tail ${name(tail)} now points to the old head ${name(head)}, and for a moment the list is a ring`,
    `fast.next = head: хвост ${name(tail)} теперь указывает на старую голову ${name(head)}, и на миг список становится кольцом`,
    [],
    tail,
  );
  const s: number = slow ?? 0;
  head = next[s] ?? 0;
  push(
    17,
    `head = slow.next, ${name(head)}: the ring is drawn from the new head, and the link ${name(s)} → ${name(head)} is the one to cut`,
    `head = slow.next, ${name(head)}: кольцо нарисовано от новой головы, а ссылку ${name(s)} → ${name(head)} осталось разрезать`,
    [],
    s,
  );
  next[s] = null;
  push(
    18,
    `slow.next = none: the ring is cut after ${name(s)}, which is the new tail`,
    `slow.next = none: кольцо разрезано после ${name(s)}, теперь это хвост`,
    [],
    s,
  );
  push(
    19,
    `Return head: ${walk(next, head, VALS).join(' → ')}, the list turned ${k0} times to the right`,
    `Возвращаем head: ${walk(next, head, VALS).join(' → ')} — список, повёрнутый вправо ${k0} раз`,
    [],
    null,
    true,
  );
  return f;
}

function render(view: View): string {
  let s = '';
  const slot = new Map(view.order.map((id, k) => [id, k]));
  const spot = (i: number): Spot => circleAt(SLOT(slot.get(i) ?? 0), Y, R);
  view.next.forEach((j, i) => {
    const kind: EdgeKind = view.hot === i ? 'cur' : (view.moved.find(([a, b]) => a === i && b === j)?.[2] ?? 'new');
    if (j === null) {
      s += link(spot(i), boxAt(NONE_X, Y, 18, 9), kind);
      return;
    }
    const a = slot.get(i) ?? 0;
    const b = slot.get(j) ?? 0;
    // The link that closes the ring runs from the right end back to the left: it hops over the row.
    s += b === a + 1 ? link(spot(i), spot(j), kind) : hop(spot(i), spot(j), kind, 26);
  });
  if (view.next.includes(null)) s += noneBox(NONE_X, Y);
  VALS.forEach((v, i) => {
    const st: CellState = view.end ? 'done' : i === view.slow ? 'cur' : i === view.fast ? 'alt' : i === view.node ? 'fr' : 'new';
    s += circle(spot(i), st, v);
  });
  const list: Tag[] = [{ at: spot(view.head), name: 'head' }];
  if (!view.end) {
    if (view.node !== null) list.push({ at: spot(view.node), name: 'node' });
    if (view.slow !== null) list.push({ at: spot(view.slow), name: 'slow' });
    if (view.fast !== null) list.push({ at: spot(view.fast), name: 'fast' });
  }
  s += tags(list);
  return svg(Y + R + 52, s, VALS.join(' → '));
}

const walkthrough: Walkthrough<View> = {
  slug: 'rotate-list',
  pattern: 'fast-slow',
  titleRu: 'Циклический сдвиг списка',
  hook: T('Count the length, take k mod it, run fast k ahead to find the cut, relink three links: O(n).', 'Считаем длину, берём k по модулю, fast уходит на k вперёд к месту разреза, три связи: O(n).'),
  retold: T(
    `You get the head of a linked list and a number k. Turn the list to the right k times: each turn moves the last node to the front. Return the new head. Our example: ${VALS.join(' → ')}, k = ${K} — the answer is ${want().join(' → ')}.`,
    `Дана голова связного списка и число k. Нужно повернуть список вправо k раз: каждый поворот переносит последний узел в начало. Верни новую голову. Наш пример: ${VALS.join(' → ')}, k = ${K} — ответ ${want().join(' → ')}.`,
  ),
  example: T(
    `turn ${VALS.join(' → ')} to the right k = ${K} times: more turns than nodes.`,
    `повернуть ${VALS.join(' → ')} вправо k = ${K} раз: поворотов больше, чем узлов.`,
  ),
  why: {
    en: [
      'Every length turns bring the list back to where it was, so only k mod length turns matter. k can be far larger than the list, so the length is counted first.',
      'Turning by k moves the last k nodes to the front. fast goes k nodes ahead, and when it is on the tail, slow is right before those k nodes: the node to cut after.',
      'Three links do the turn: the tail to the old head, head to slow.next, slow.next to none. With k mod length = 0 slow ends on the tail, and the same three links give back the list unchanged.',
    ],
    ru: [
      'Каждые length поворотов возвращают список в исходный вид, поэтому важны только k mod length поворотов. k может быть намного больше списка, поэтому сначала считаем длину.',
      'Поворот на k переносит последние k узлов в начало. fast уходит на k узлов вперёд, и когда он на хвосте, slow стоит прямо перед этими k узлами: после него и режем.',
      'Поворот делают три ссылки: хвост на старую голову, head на slow.next, slow.next на none. При k mod length = 0 slow останавливается на хвосте, и те же три ссылки возвращают список без изменений.',
    ],
  },
  complexity: T(
    'Time O(n): one pass to count, then fast walks the list once more; k itself does not matter after the mod. Memory O(1): a few pointers, and the nodes are relinked, not copied.',
    'Время O(n): один проход, чтобы посчитать, и ещё один проход fast по списку; после mod само k не важно. Память O(1): несколько указателей, узлы перецепляются, а не копируются.',
  ),
  code: [
    'function rotateRight(head, k):',
    '    if head is none:',
    '        return none',
    '    length = 0',
    '    node = head',
    '    while node is not none:',
    '        length = length + 1',
    '        node = node.next',
    '    k = k mod length',
    '    fast = head',
    '    slow = head',
    '    repeat k times:',
    '        fast = fast.next',
    '    while fast.next is not none:',
    '        slow = slow.next',
    '        fast = fast.next',
    '    fast.next = head',
    '    head = slow.next',
    '    slow.next = none',
    '    return head',
  ],
  legend: [
    ['fr', T('node, counting', 'node, считаем')],
    ['cur', T('slow', 'slow')],
    ['alt', T('fast', 'fast')],
    ['done', T('the turned list', 'повёрнутый список')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = walk(last.view.next, last.view.head, VALS);
    return last.line === 19 && got.join() === want().join() ? { ok: true } : { ok: false, msg: `list [${got.join(', ')}], brute force [${want().join(', ')}]` };
  },
};

export default walkthrough;
