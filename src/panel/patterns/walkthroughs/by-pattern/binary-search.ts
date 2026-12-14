// Walkthroughs of the binary-search card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import binarySearch from '../binary-search.ts';
import capacityToShipPackages from '../capacity-to-ship-packages-within-d-days.ts';
import findFirstAndLastPosition from '../find-first-and-last-position-of-element-in-sorted-array.ts';
import findMinimumInRotatedSortedArray from '../find-minimum-in-rotated-sorted-array.ts';
import findPeakElement from '../find-peak-element.ts';
import hIndex from '../h-index.ts';
import kokoEatingBananas from '../koko-eating-bananas.ts';
import medianOfTwoSortedArrays from '../median-of-two-sorted-arrays.ts';
import searchA2DMatrix from '../search-a-2d-matrix.ts';
import searchInRotatedSortedArray from '../search-in-rotated-sorted-array.ts';
import searchInsertPosition from '../search-insert-position.ts';
import sqrtx from '../sqrtx.ts';

const walkthroughs: AnyWalkthrough[] = [
  binarySearch,
  searchInsertPosition,
  sqrtx,
  findMinimumInRotatedSortedArray,
  searchInRotatedSortedArray,
  kokoEatingBananas,
  capacityToShipPackages,
  hIndex,
  searchA2DMatrix,
  findPeakElement,
  findFirstAndLastPosition,
  medianOfTwoSortedArrays,
];

export default walkthroughs;
