// 105. Construct Binary Tree from Preorder and Inorder Traversal without recursion (MAR-285), on the same six nodes as
// the recursive walkthrough: one pass over preorder with a stack, no map of indices. The key step: 4 comes after 3,
// and 3 is the next value of the inorder, so 3's left side is finished; popping 3 and 7, which match the inorder too,
// shows that 4 is the right child of 7. The loop itself is in orders-stack.ts, shared with 106.
import { T } from '../../core.ts';
import { ordersStack } from '../orders-stack.ts';

const PRE = [1, 7, 3, 4, 5, 6];
const IN = [3, 7, 4, 1, 5, 6];

export default ordersStack({
  seqName: 'preorder',
  seq: PRE,
  inorder: IN,
  answer: '[1, 7, 5, 3, 4, none, 6]',
  example: T(
    `rebuild a binary tree from its preorder [${PRE.join(', ')}] and inorder [${IN.join(', ')}] without recursion: one pass over preorder with a stack.`,
    `восстановить двоичное дерево по прямому обходу [${PRE.join(', ')}] и симметричному [${IN.join(', ')}] без рекурсии: один проход по прямому обходу со стеком.`,
  ),
  why: {
    en: [
      'Preorder goes down the left side first: each new value is the left child of the one before, until that one is the next value of the inorder. Inorder starts with the leftmost node, so there the left side ends.',
      'When the top of the stack is the next inorder value, its left side is finished; popping every node that matches the inorder climbs to the last one, and the new value is its right child.',
      'Each node is pushed once and popped at most once, and j only moves forward, so the whole build is one pass over both traversals.',
    ],
    ru: [
      'Прямой обход сначала спускается по левой стороне: каждое новое значение — левый ребёнок предыдущего, пока предыдущее не совпадёт со следующим значением симметричного обхода. Симметричный обход начинается с самого левого узла, там левая сторона и кончается.',
      'Когда верх стека — следующее значение симметричного обхода, его левая сторона закончена; снимая все узлы, что совпадают с симметричным обходом, поднимаемся до последнего, и новое значение — его правый ребёнок.',
      'Каждый узел один раз кладётся в стек и не больше одного раза снимается, а j идёт только вперёд, поэтому всё построение — один проход по обоим обходам.',
    ],
  },
  complexity: T(
    'Time O(n): every node is pushed once and popped at most once. Memory O(n) besides the tree: the stack holds a path of the tree, as long as its height in the worst case, and no map of indices is needed.',
    'Время O(n): каждый узел один раз кладётся в стек и не больше одного раза снимается. Память O(n) сверх самого дерева: в стеке путь по дереву, в худшем случае длиной в его высоту, а словарь индексов не нужен.',
  ),
});
