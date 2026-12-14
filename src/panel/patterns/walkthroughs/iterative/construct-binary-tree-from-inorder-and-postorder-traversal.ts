// 106. Construct Binary Tree from Inorder and Postorder Traversal without recursion (MAR-285), on the same six nodes as
// the recursive walkthrough: one pass over postorder from its end with a stack, no map of indices. Read from the end,
// postorder goes down the right side first, so the inorder is read from its end too. The key step: 7 comes after 5,
// and 5 is the last inorder value not matched yet, so 5's right side is finished; popping 5 and 2 shows that 7 is
// the left child of 2. The loop itself is in orders-stack.ts, shared with 105.
import { T } from '../../core.ts';
import { ordersStack } from '../orders-stack.ts';

const IN = [9, 8, 4, 7, 2, 5];
const POST = [8, 9, 7, 5, 2, 4];

export default ordersStack({
  seqName: 'postorder',
  seq: POST,
  inorder: IN,
  answer: '[4, 9, 2, none, 8, 7, 5]',
  example: T(
    `rebuild a binary tree from its inorder [${IN.join(', ')}] and postorder [${POST.join(', ')}] without recursion: one pass over postorder from its end, with a stack.`,
    `восстановить двоичное дерево по симметричному обходу [${IN.join(', ')}] и обратному [${POST.join(', ')}] без рекурсии: один проход по обратному обходу с конца, со стеком.`,
  ),
  why: {
    en: [
      'Read from the end, postorder is node, right subtree, left subtree: it goes down the right side first, each new value the right child of the one before, until that one is the next inorder value from the end, the rightmost node left.',
      'When the top of the stack is that inorder value, its right side is finished; popping every node that matches the inorder climbs to the last one, and the new value is its left child.',
      'Each node is pushed once and popped at most once, and j only moves backwards, so the whole build is one pass over both traversals.',
    ],
    ru: [
      'С конца обратный обход читается как узел, правое поддерево, левое: он сначала спускается по правой стороне, каждое новое значение — правый ребёнок предыдущего, пока предыдущее не совпадёт со следующим с конца значением симметричного обхода, самым правым из оставшихся узлов.',
      'Когда верх стека — это значение симметричного обхода, его правая сторона закончена; снимая все узлы, что совпадают с симметричным обходом, поднимаемся до последнего, и новое значение — его левый ребёнок.',
      'Каждый узел один раз кладётся в стек и не больше одного раза снимается, а j идёт только назад, поэтому всё построение — один проход по обоим обходам.',
    ],
  },
  complexity: T(
    'Time O(n): every node is pushed once and popped at most once. Memory O(n) besides the tree: the stack holds a path of the tree, as long as its height in the worst case, and no map of indices is needed.',
    'Время O(n): каждый узел один раз кладётся в стек и не больше одного раза снимается. Память O(n) сверх самого дерева: в стеке путь по дереву, в худшем случае длиной в его высоту, а словарь индексов не нужен.',
  ),
});
