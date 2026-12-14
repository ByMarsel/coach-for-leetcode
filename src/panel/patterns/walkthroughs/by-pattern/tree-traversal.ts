// Walkthroughs of the tree-traversal card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
// 105 is on this card too, but its one walkthrough belongs to the divide-conquer card.
import type { AnyWalkthrough } from '../../core.ts';
import binarySearchTreeIterator from '../binary-search-tree-iterator.ts';
import binaryTreeInorderTraversal from '../binary-tree-inorder-traversal.ts';
import binaryTreePostorderTraversal from '../binary-tree-postorder-traversal.ts';
import binaryTreePreorderTraversal from '../binary-tree-preorder-traversal.ts';
import flattenBinaryTreeToLinkedList from '../flatten-binary-tree-to-linked-list.ts';
import kthSmallestElementInABST from '../kth-smallest-element-in-a-bst.ts';
import minimumAbsoluteDifferenceInBST from '../minimum-absolute-difference-in-bst.ts';
import validateBinarySearchTree from '../validate-binary-search-tree.ts';

const walkthroughs: AnyWalkthrough[] = [
  binaryTreeInorderTraversal,
  binaryTreePreorderTraversal,
  binaryTreePostorderTraversal,
  minimumAbsoluteDifferenceInBST,
  validateBinarySearchTree,
  kthSmallestElementInABST,
  flattenBinaryTreeToLinkedList,
  binarySearchTreeIterator,
];

export default walkthroughs;
