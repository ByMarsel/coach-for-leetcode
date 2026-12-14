// Walkthroughs of the heap card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import findKPairsWithSmallestSums from '../find-k-pairs-with-smallest-sums.ts';
import findMedianFromDataStream from '../find-median-from-data-stream.ts';
import ipo from '../ipo.ts';
import kClosestPointsToOrigin from '../k-closest-points-to-origin.ts';
import kthLargestInAStream from '../kth-largest-element-in-a-stream.ts';
import kthLargestInAnArray from '../kth-largest-element-in-an-array.ts';
import mergeKSortedLists from '../merge-k-sorted-lists.ts';
import topKFrequentElements from '../top-k-frequent-elements.ts';

const walkthroughs: AnyWalkthrough[] = [
  kthLargestInAStream,
  kthLargestInAnArray,
  topKFrequentElements,
  kClosestPointsToOrigin,
  findKPairsWithSmallestSums,
  mergeKSortedLists,
  findMedianFromDataStream,
  ipo,
];

export default walkthroughs;
