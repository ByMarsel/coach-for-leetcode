import { T, callStack, svg, node, edge, array, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

const NUMS = [2, 5, 7, 10, 13, 16, 20];
const R = 16;
const ARR_Y = 24;
const ARR_H = 32;
const TREE_Y = 120;
const LEVEL = 42;

// A node is named by its index in nums; left and right stay undefined until the call below returns.
type Built = { depth: number; parent: number | null; left?: number | null; right?: number | null; status: 'cur' | 'wait' | 'done' };
type View = { nodes: Record<number, Built>; lo: number | null; hi: number | null; mid: number | null; top: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: Record<number, Built> = {};
  const calls: { lo: number; hi: number; mid: number | null; node: number | null }[] = [];
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const c = calls.at(-1);
    const copy: Record<number, Built> = {};
    for (const [k, b] of Object.entries(nodes)) copy[Number(k)] = { ...b };
    f.push({
      line,
      vars: [['nums', show(NUMS)], ['lo', show(c?.lo)], ['hi', show(c?.hi)], ['mid', show(c?.mid)], ['node', c?.node === null || c?.node === undefined ? '–' : String(NUMS[c.node])]],
      cap: T(en, ru),
      view: { nodes: copy, lo: c?.lo ?? null, hi: c?.hi ?? null, mid: c?.mid ?? null, top: c?.node ?? null },
      calls: stack.snapshot(),
    });
  };
  const range = (lo: number, hi: number): string => show(NUMS.slice(lo, hi + 1));
  const name = (k: number | null): string => (k === null ? 'none' : String(NUMS[k]));

  const build = (lo: number, hi: number, depth: number): number | null => {
    const me = { lo, hi, mid: null as number | null, node: null as number | null };
    calls.push(me);
    const record = stack.enter('build', `${lo}, ${hi}`);
    if (lo > hi) {
      // The call starts on its check, like every call (MAR-267), then returns.
      push(1, `lo = ${lo} > hi = ${hi}: the range is empty`, `lo = ${lo} > hi = ${hi}: диапазон пуст`);
      record.ret = 'none';
      push(2, 'Return none', 'Возвращаем none');
      calls.pop();
      stack.leave();
      return null;
    }
    push(1, `build(${lo}, ${hi}): the range ${range(lo, hi)} is not empty`, `build(${lo}, ${hi}): диапазон ${range(lo, hi)} не пуст`);
    const mid = Math.floor((lo + hi) / 2);
    me.mid = mid;
    push(
      3,
      `mid = (${lo} + ${hi}) / 2 = ${mid}: the middle value is ${NUMS[mid]}`,
      `mid = (${lo} + ${hi}) / 2 = ${mid}: в середине стоит ${NUMS[mid]}`,
    );
    me.node = mid;
    nodes[mid] = { depth, parent: calls.at(-2)?.node ?? null, status: 'cur' };
    const smaller = mid - lo;
    const larger = hi - mid;
    push(
      4,
      `${NUMS[mid]} becomes a node: ${smaller} smaller values go left, ${larger} larger go right`,
      `${NUMS[mid]} становится узлом: ${smaller} меньших значений уйдут влево, ${larger} больших — вправо`,
    );
    const me2 = nodes[mid];
    if (!me2) return null;
    push(5, `Build the left subtree from ${range(lo, mid - 1)}`, `Строим левое поддерево из ${range(lo, mid - 1)}`);
    me2.status = 'wait';
    const left = build(lo, mid - 1, depth + 1);
    me2.left = left;
    me2.status = 'cur';
    stack.back(`node.left = ${name(left)}`);
    push(5, `Back at ${NUMS[mid]}: node.left = ${name(left)}`, `Снова в ${NUMS[mid]}: node.left = ${name(left)}`);
    push(6, `Now the right subtree from ${range(mid + 1, hi)}`, `Теперь правое поддерево из ${range(mid + 1, hi)}`);
    me2.status = 'wait';
    const right = build(mid + 1, hi, depth + 1);
    me2.right = right;
    me2.status = 'done';
    stack.back(`node.right = ${name(right)}`);
    push(6, `Back at ${NUMS[mid]}: node.right = ${name(right)}`, `Снова в ${NUMS[mid]}: node.right = ${name(right)}`);
    record.ret = `node(${NUMS[mid]})`;
    push(7, `Return the subtree of ${NUMS[mid]}`, `Возвращаем поддерево ${NUMS[mid]}`);
    calls.pop();
    stack.leave();
    return mid;
  };

  build(0, NUMS.length - 1, 0);
  return f;
}

const variant: Variant<View> = {
  id: 'build',
  label: T('Build a tree', 'Построить дерево'),
  example: T(
    `build a binary search tree from the sorted array [${NUMS.join(', ')}] that is balanced by height: at every node the depths of the left and right subtrees differ by at most 1. Answer: root 10, with 5 and 16 below it.`,
    `построить из отсортированного массива [${NUMS.join(', ')}] двоичное дерево поиска, сбалансированное по высоте: у каждого узла глубины левого и правого поддеревьев отличаются не больше чем на 1. Ответ: корень 10, под ним 5 и 16.`,
  ),
  idea: T(
    'The same, but to build a tree: the middle of the sorted array becomes the root and the halves become its subtrees. The halves are the same size, give or take one, so the tree comes out balanced.',
    'То же, но строим дерево: середина отсортированного массива становится корнем, а половины — его поддеревьями. Половины равны, плюс-минус один элемент, поэтому дерево получается сбалансированным.',
  ),
  how: {
    en: [
      'Pass index bounds (lo, hi) instead of copying sub-arrays: the split then costs O(1).',
      'The empty range lo > hi is the base case: it returns none.',
      'Pick the piece that splits the rest: the middle of a sorted array, the first value of a preorder for a tree from two traversals.',
      'Make the node, build the left side from one part and the right side from the other, then return the node.',
    ],
    ru: [
      'Передавай границы индексов (lo, hi), а не копии подмассивов: тогда деление стоит O(1).',
      'Пустой диапазон lo > hi — это база: он возвращает none.',
      'Выбери элемент, который делит остальное: середину отсортированного массива, первое значение прямого обхода для дерева по двум обходам.',
      'Создай узел, построй левую часть из одной половины и правую из другой, потом верни узел.',
    ],
  },
  code: [
    'function build(nums, lo, hi):',
    '    if lo > hi:',
    '        return none',
    '    mid = (lo + hi) / 2  // rounded down',
    '    node = new node(nums[mid])',
    '    node.left = build(nums, lo, mid - 1)',
    '    node.right = build(nums, mid + 1, hi)',
    '    return node',
  ],
  legend: [
    ['new', T('not in the tree yet', 'ещё не в дереве')],
    ['alt', T('range being built', 'текущий диапазон')],
    ['cur', T('middle: the current node', 'середина: текущий узел')],
    ['fr', T('waiting for a subtree', 'ждёт поддерево')],
    ['done', T('subtree built', 'поддерево готово')],
  ],
  frames,
  render(view) {
    const nodeState = (b: Built): CellState => (b.status === 'cur' ? 'cur' : b.status === 'wait' ? 'fr' : 'done');
    const states = NUMS.map((_, k): CellState => {
      const b = view.nodes[k];
      if (b) return nodeState(b);
      if (k === view.mid) return 'cur';
      return view.lo !== null && view.hi !== null && k >= view.lo && k <= view.hi ? 'alt' : 'new';
    });
    const a = array({
      values: NUMS,
      states,
      y: ARR_Y,
      h: ARR_H,
      ptrs: [[view.lo, 'lo'], [view.mid, 'mid'], [view.hi, 'hi']],
    });
    const at = (k: number): [number, number] => [a.X(k) + a.w / 2, TREE_Y + (view.nodes[k]?.depth ?? 0) * LEVEL];
    let s = '';
    for (const [k, b] of Object.entries(view.nodes)) {
      const c = Number(k);
      const p = b.parent === null ? undefined : view.nodes[b.parent];
      if (b.parent === null || !p) continue;
      // The child exists once its call has made it; the parent links to it when that call returns.
      const kind: EdgeKind = p.left === c || p.right === c ? 'tree' : 'new';
      s += edge(...at(b.parent), ...at(c), kind, { r1: R, r2: R });
    }
    for (const [k, b] of Object.entries(view.nodes)) s += node(...at(Number(k)), R, nodeState(b), NUMS[Number(k)]);
    return svg(TREE_Y + 2 * LEVEL + R + 8, a.svg + s);
  },
  check(fs) {
    const nodes = fs.at(-1)?.view.nodes ?? {};
    const root = Object.keys(nodes)
      .map(Number)
      .find((k) => nodes[k]?.depth === 0);
    if (root === undefined) return { ok: false, msg: 'no root' };
    const order: number[] = [];
    let balanced = true;
    const walk = (k: number | null | undefined): number => {
      if (k === null || k === undefined) return 0;
      const hl = walk(nodes[k]?.left);
      order.push(NUMS[k] ?? 0);
      const hr = walk(nodes[k]?.right);
      if (Math.abs(hl - hr) > 1) balanced = false;
      return Math.max(hl, hr) + 1;
    };
    walk(root);
    // A search tree read in order gives its values sorted; every value must be used once.
    const sorted = [...NUMS].sort((x, y) => x - y);
    if (show(order) !== show(sorted)) return { ok: false, msg: `in order ${show(order)}, want ${show(sorted)}` };
    return balanced ? { ok: true } : { ok: false, msg: 'not height-balanced' };
  },
};

export default variant;
