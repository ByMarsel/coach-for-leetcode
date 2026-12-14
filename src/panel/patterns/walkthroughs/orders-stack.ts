// The solution without recursion shared by 105 and 106 (MAR-285): one pass over the traversal that gives the roots,
// with a stack. Read from its start (105, preorder) or its end (106, postorder), that traversal goes down one side
// first: each new value is that side's child of the one before, until the top of the stack is the next value of the
// inorder, read from the same end. Then that node's side is finished: the stack is popped while its top matches the
// inorder, and the new value is the other child of the last node popped. Only the iterative files of 105 and 106
// import this, so it loads with them, never with the page.
import { T, array, edge, node, row, show, svg, text } from '../core.ts';
import type { AltRun, CellState, EdgeKind, Frame, Steps, Text } from '../core.ts';
import { levelOrder, nodeState, readBack } from './orders-drawing.ts';
import type { Built } from './orders-drawing.ts';

export type StackOrdersView = {
  // Keyed by the index in inorder. status: cur just made, wait on the stack, done taken off it. A node not hung yet
  // has no parent and no edge; it already stands where it will hang.
  nodes: Record<number, Built>;
  hung: number[];
  // Inorder indices on the stack, the bottom first.
  stack: number[];
  // Indices of the roots' traversal already made into nodes, and the one i is on.
  used: number[];
  i: number | null;
  j: number | null;
  parent: number | null;
};

export type OrdersStackSpec = {
  seqName: 'preorder' | 'postorder';
  seq: readonly number[];
  inorder: readonly number[];
  // The tree level by level, as the walkthrough retells it.
  answer: string;
  example: Text;
  why: Steps;
  complexity: Text;
};

const R = 16;
const X0 = 100;
const CW = 36;
const GAP = 6;
const H = 30;
const SEQ_Y = 30;
const IN_Y = SEQ_Y + H + 60;
const TREE_Y = IN_Y + H + 64;
const LEVEL = 46;

// The depth of each inorder index in the tree, built the plain recursive way: for the drawing only, so a new node
// stands where it will hang before the loop finds its parent.
const depthsOf = (inorder: readonly number[], roots: readonly number[], rightFirst: boolean): number[] => {
  const out = inorder.map(() => 0);
  let next = 0;
  const go = (lo: number, hi: number, d: number): void => {
    if (lo > hi) return;
    const m = inorder.indexOf(roots[next++] ?? NaN);
    out[m] = d;
    if (rightFirst) {
      go(m + 1, hi, d + 1);
      go(lo, m - 1, d + 1);
    } else {
      go(lo, m - 1, d + 1);
      go(m + 1, hi, d + 1);
    }
  };
  go(0, inorder.length - 1, 0);
  return out;
};

export function ordersStack(spec: OrdersStackSpec): AltRun<StackOrdersView> {
  const { seqName, seq, inorder } = spec;
  const n = seq.length;
  // 105 reads from the front and goes down the left side; 106 reads from the end and goes down the right side.
  const fromEnd = seqName === 'postorder';
  const down = fromEnd ? 'right' : 'left';
  const up = fromEnd ? 'left' : 'right';
  const ru = {
    downSide: fromEnd ? 'правая' : 'левая',
    downAlong: fromEnd ? 'правой' : 'левой',
    downChild: fromEnd ? 'правый' : 'левый',
    upSide: fromEnd ? 'левая' : 'правая',
    upChild: fromEnd ? 'левый' : 'правый',
    seq: fromEnd ? 'обратный обход' : 'прямой обход',
    seqOf: fromEnd ? 'обратного обхода' : 'прямого обхода',
  };
  const depths = depthsOf(inorder, fromEnd ? [...seq].reverse() : seq, fromEnd);
  const pos = (v: number): number => inorder.indexOf(v);

  const code = [
    `function buildTree(${fromEnd ? 'inorder, postorder' : 'preorder, inorder'}):`,
    `    root = new node(${fromEnd ? 'postorder[len(postorder) - 1]' : 'preorder[0]'})`,
    '    stack = [root]',
    fromEnd ? '    j = len(inorder) - 1  // inorder from the end too' : '    j = 0  // first inorder value not matched yet',
    fromEnd ? '    for i from len(postorder) - 2 down to 0:' : '    for i from 1 to len(preorder) - 1:',
    `        node = new node(${seqName}[i])`,
    '        parent = stack.top',
    '        if parent.val != inorder[j]:',
    `            parent.${down} = node  // down the ${down} side`,
    '        else:',
    '            while stack and stack.top.val == inorder[j]:',
    '                parent = stack.pop()',
    `                j = j ${fromEnd ? '-' : '+'} 1`,
    `            parent.${up} = node`,
    '        stack.push(node)',
    '    return root',
  ];

  function frames(): Frame<StackOrdersView>[] {
    const f: Frame<StackOrdersView>[] = [];
    const nodes: Record<number, Built> = {};
    const hung: number[] = [];
    const stack: number[] = [];
    const used: number[] = [];
    let i: number | null = null;
    let j: number | null = null;
    let made: number | null = null;
    let parent: number | null = null;
    // The variables keep their last values into the next turn; the drawing lights parent only within its turn.
    let lit = false;
    const push = (line: number, en: string, ru: string): void => {
      const copy: Record<number, Built> = {};
      for (const [k, b] of Object.entries(nodes)) copy[Number(k)] = { ...b };
      const vs: [string, string][] = [
        [seqName, show(seq)],
        ['inorder', show(inorder)],
      ];
      f.push({
        line,
        vars: [
          ...(fromEnd ? vs.reverse() : vs),
          ['i', show(i)],
          ['j', show(j)],
          ['node', made === null ? '–' : String(inorder[made])],
          ['parent', parent === null ? '–' : String(inorder[parent])],
          ['stack', show(stack.map((k) => inorder[k]))],
        ],
        cap: T(en, ru),
        view: { nodes: copy, hung: [...hung], stack: [...stack], used: [...used], i, j, parent: lit ? parent : null },
      });
    };
    const val = (k: number | null | undefined): string => (k === null || k === undefined ? 'none' : String(inorder[k]));
    const make = (at: number): number => {
      const k = pos(seq[at] ?? NaN);
      nodes[k] = { depth: depths[k] ?? 0, parent: null, status: 'cur' };
      used.push(at);
      return k;
    };

    const first = fromEnd ? n - 1 : 0;
    const root = make(first);
    made = root;
    push(
      1,
      `root = ${val(root)}: ${seqName} ${fromEnd ? 'ends' : 'starts'} with the root of the whole tree`,
      `root = ${val(root)}: ${ru.seq} ${fromEnd ? 'заканчивается' : 'начинается'} корнем всего дерева`,
    );
    hung.push(root);
    stack.push(root);
    (nodes[root] as Built).status = 'wait';
    push(
      2,
      `stack = [${val(root)}]: the stack keeps the nodes whose ${down} side is not finished yet`,
      `stack = [${val(root)}]: в стеке — узлы, у которых ${ru.downSide} сторона ещё не закончена`,
    );
    j = fromEnd ? n - 1 : 0;
    push(
      3,
      `j = ${j}: inorder[${j}] = ${val(j)} is the ${fromEnd ? 'rightmost' : 'leftmost'} node, where going down the ${down} side ends`,
      `j = ${j}: inorder[${j}] = ${val(j)} — самый ${ru.downChild} узел, на нём кончится спуск по ${ru.downAlong} стороне`,
    );
    const order = fromEnd ? Array.from({ length: n - 1 }, (_, k) => n - 2 - k) : Array.from({ length: n - 1 }, (_, k) => k + 1);
    for (const at of order) {
      i = at;
      lit = false;
      push(4, `i = ${at}: the next value of ${seqName}, ${seq[at]}`, `i = ${at}: следующее значение ${ru.seqOf}, ${seq[at]}`);
      const me = make(at);
      made = me;
      push(5, `node = ${val(me)}: a new node; it still has to find where it hangs`, `node = ${val(me)}: новый узел; осталось найти, куда его повесить`);
      parent = stack.at(-1) ?? null;
      lit = true;
      push(6, `parent = stack.top = ${val(parent)}`, `parent = stack.top = ${val(parent)}`);
      const p = parent as number;
      const hang = (side: 'left' | 'right'): void => {
        const pb = nodes[p] as Built;
        pb[side] = me;
        (nodes[me] as Built).parent = p;
        hung.push(me);
      };
      if (p !== j) {
        push(
          7,
          `${val(p)} ≠ inorder[${j}] = ${val(j)}: ${val(p)}'s ${down} side is not finished, so ${val(me)} is its ${down} child`,
          `${val(p)} ≠ inorder[${j}] = ${val(j)}: ${ru.downSide} сторона ${val(p)} не закончена, значит, ${val(me)} — его ${ru.downChild} ребёнок`,
        );
        hang(down);
        push(8, `${val(p)}.${down} = ${val(me)}: going on down the ${down} side`, `${val(p)}.${down} = ${val(me)}: спускаемся дальше по ${ru.downAlong} стороне`);
      } else {
        push(
          7,
          `${val(p)} = inorder[${j}]: ${val(p)}'s ${down} side is finished, so ${val(me)} is the ${up} child of ${val(p)} or of a node above it`,
          `${val(p)} = inorder[${j}]: ${ru.downSide} сторона ${val(p)} закончена, значит, ${val(me)} — ${ru.upChild} ребёнок ${val(p)} или узла выше`,
        );
        for (;;) {
          const t = stack.at(-1);
          if (t === undefined || t !== j) {
            push(
              10,
              t === undefined
                ? `The stack is empty: stop. ${val(parent)} is the last node whose ${down} side is finished`
                : `stack.top = ${val(t)} ≠ inorder[${j}] = ${val(j)}: stop. ${val(parent)} is the last node whose ${down} side is finished`,
              t === undefined
                ? `Стек пуст: стоп. ${val(parent)} — последний узел, у которого ${ru.downSide} сторона закончена`
                : `stack.top = ${val(t)} ≠ inorder[${j}] = ${val(j)}: стоп. ${val(parent)} — последний узел, у которого ${ru.downSide} сторона закончена`,
            );
            break;
          }
          push(
            10,
            `stack.top = ${val(t)} = inorder[${j}]: ${val(t)}'s ${down} side is finished`,
            `stack.top = ${val(t)} = inorder[${j}]: ${ru.downSide} сторона ${val(t)} закончена`,
          );
          stack.pop();
          (nodes[t] as Built).status = 'done';
          parent = t;
          push(11, `parent = ${val(t)}, taken off the stack`, `parent = ${val(t)}, снят со стека`);
          j += fromEnd ? -1 : 1;
          push(
            12,
            j >= 0 && j < n ? `j = ${j}: the next inorder value to match is ${val(j)}` : `j = ${j}: every inorder value is matched`,
            j >= 0 && j < n ? `j = ${j}: следующее значение симметричного обхода — ${val(j)}` : `j = ${j}: все значения симметричного обхода сопоставлены`,
          );
        }
        const q = parent as number;
        const pb = nodes[q] as Built;
        pb[up] = me;
        (nodes[me] as Built).parent = q;
        hung.push(me);
        push(13, `${val(q)}.${up} = ${val(me)}: ${val(me)} starts ${val(q)}'s ${up} side`, `${val(q)}.${up} = ${val(me)}: с ${val(me)} начинается ${ru.upSide} сторона ${val(q)}`);
      }
      stack.push(me);
      (nodes[me] as Built).status = 'wait';
      push(14, `Push ${val(me)}: its own ${down} side is still to come`, `Кладём ${val(me)} в стек: его ${ru.downSide} сторона ещё впереди`);
    }
    i = null;
    lit = false;
    push(4, `i has gone through ${seqName}: every value is a node`, `i прошёл весь ${ru.seq}: каждое значение стало узлом`);
    push(
      15,
      `Return root, ${val(root)}: level by level ${levelOrder(nodes, inorder)}, the same tree as the recursion builds. Each node went on the stack once and came off at most once`,
      `Возвращаем root, ${val(root)}: по уровням ${levelOrder(nodes, inorder)} — то же дерево, что строит рекурсия. Каждый узел один раз лёг в стек и не больше одного раза снят`,
    );
    return f;
  }

  function render(view: StackOrdersView, lang: 'en' | 'ru'): string {
    const seqStates = seq.map((_, k): CellState => (k === view.i ? 'cur' : view.used.includes(k) ? 'done' : 'new'));
    const top = array({ values: seq, states: seqStates, y: SEQ_Y, h: H, w: CW, gap: GAP, x0: X0, ptrs: [[view.i, 'i']] });
    const state = (k: number): CellState => {
      const b = view.nodes[k];
      if (!b) return 'new';
      return k === view.parent ? 'alt' : nodeState(b);
    };
    const mid = array({ values: inorder, states: inorder.map((_, k) => state(k)), y: IN_Y, h: H, w: CW, gap: GAP, x0: X0, ptrs: [[view.j, 'j']] });
    let s = top.svg + mid.svg;
    s += text(8, SEQ_Y + H / 2, seqName, 'th', 'start');
    s += text(8, IN_Y + H / 2, 'inorder', 'th', 'start');
    const at = (k: number): [number, number] => [mid.X(k) + CW / 2, TREE_Y + (view.nodes[k]?.depth ?? 0) * LEVEL];
    for (const [k, b] of Object.entries(view.nodes)) {
      if (b.parent === null) continue;
      const kind: EdgeKind = 'tree';
      s += edge(...at(b.parent), ...at(Number(k)), kind, { r1: R, r2: R });
    }
    for (const k of Object.keys(view.nodes).map(Number)) s += node(...at(k), R, state(k), inorder[k]);
    const levels = Math.max(...depthsOf(inorder, fromEnd ? [...seq].reverse() : seq, fromEnd)) + 1;
    const sy = TREE_Y + (levels - 1) * LEVEL + R + 22;
    s += row(lang === 'ru' ? 'стек' : 'stack', view.stack.map((k) => [inorder[k], 'fr'] as [unknown, CellState]), sy, { sub: lang === 'ru' ? 'верх справа' : 'top: right', x0: X0 });
    return svg(sy + 38, s, `tree from ${seqName} ${show(seq)} and inorder ${show(inorder)} without recursion`);
  }

  return {
    example: spec.example,
    why: spec.why,
    complexity: spec.complexity,
    code,
    legend: [
      ['new', T('not read yet', 'ещё не прочитано')],
      ['cur', T('the new node', 'новый узел')],
      ['alt', T('parent: where the new node hangs', 'parent: куда вешается новый узел')],
      ['fr', T(`on the stack: its ${down} side is not finished`, `в стеке: ${ru.downSide} сторона не закончена`)],
      ['done', T('used, its place is settled', 'использовано, место найдено')],
    ],
    frames,
    render,
    answer: (fs) => {
      const nodes = fs.at(-1)?.view.nodes ?? {};
      const root = Object.keys(nodes)
        .map(Number)
        .find((k) => nodes[k]?.parent === null);
      return `node(${root === undefined ? 'none' : inorder[root]})`;
    },
    check(fs) {
      const last = fs.at(-1);
      const nodes = last?.view.nodes ?? {};
      // The tree is right exactly when it gives both traversals back, and every node hangs in it.
      const ino = readBack(nodes, inorder, 'in');
      const other = readBack(nodes, inorder, fromEnd ? 'post' : 'pre');
      if (show(ino) !== show(inorder) || show(other) !== show(seq)) return { ok: false, msg: `read back ${show(ino)} and ${show(other)}` };
      if (last?.view.hung.length !== n) return { ok: false, msg: `${last?.view.hung.length} of ${n} nodes hung` };
      return levelOrder(nodes, inorder) === spec.answer ? { ok: true } : { ok: false, msg: `level order ${levelOrder(nodes, inorder)}, retold ${spec.answer}` };
    },
  };
}
