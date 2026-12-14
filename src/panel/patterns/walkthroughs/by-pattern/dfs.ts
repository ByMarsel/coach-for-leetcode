// Walkthroughs of the dfs card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import binaryTreeMaximumPathSum from '../binary-tree-maximum-path-sum.ts';
import cloneGraph from '../clone-graph.ts';
import countCompleteTreeNodes from '../count-complete-tree-nodes.ts';
import evaluateDivision from '../evaluate-division.ts';
import invertBinaryTree from '../invert-binary-tree.ts';
import lowestCommonAncestorOfABinaryTree from '../lowest-common-ancestor-of-a-binary-tree.ts';
import maxAreaOfIsland from '../max-area-of-island.ts';
import maximumDepthOfBinaryTree from '../maximum-depth-of-binary-tree.ts';
import numberOfIslands from '../number-of-islands.ts';
import pacificAtlanticWaterFlow from '../pacific-atlantic-water-flow.ts';
import pathSum from '../path-sum.ts';
import sameTree from '../same-tree.ts';
import sumRootToLeafNumbers from '../sum-root-to-leaf-numbers.ts';
import surroundedRegions from '../surrounded-regions.ts';
import symmetricTree from '../symmetric-tree.ts';

const walkthroughs: AnyWalkthrough[] = [
  maximumDepthOfBinaryTree,
  sameTree,
  invertBinaryTree,
  symmetricTree,
  pathSum,
  numberOfIslands,
  maxAreaOfIsland,
  cloneGraph,
  pacificAtlanticWaterFlow,
  sumRootToLeafNumbers,
  countCompleteTreeNodes,
  lowestCommonAncestorOfABinaryTree,
  surroundedRegions,
  evaluateDivision,
  binaryTreeMaximumPathSum,
];

export default walkthroughs;
