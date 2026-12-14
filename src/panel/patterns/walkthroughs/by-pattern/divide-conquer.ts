// Walkthroughs of the divide-conquer card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
// 105 is on the tree-traversal card too; its one walkthrough is listed here only.
import type { AnyWalkthrough } from '../../core.ts';
import constructBinaryTreeFromInorderAndPostorder from '../construct-binary-tree-from-inorder-and-postorder-traversal.ts';
import constructBinaryTreeFromPreorderAndInorder from '../construct-binary-tree-from-preorder-and-inorder-traversal.ts';
import constructQuadTree from '../construct-quad-tree.ts';
import convertSortedArrayToBST from '../convert-sorted-array-to-binary-search-tree.ts';
import powxN from '../powx-n.ts';
import sortList from '../sort-list.ts';

const walkthroughs: AnyWalkthrough[] = [
  convertSortedArrayToBST,
  constructBinaryTreeFromPreorderAndInorder,
  constructBinaryTreeFromInorderAndPostorder,
  sortList,
  constructQuadTree,
  powxN,
];

export default walkthroughs;
