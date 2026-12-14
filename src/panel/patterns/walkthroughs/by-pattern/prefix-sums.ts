// Walkthroughs of the prefix-sums card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import contiguousArray from '../contiguous-array.ts';
import findPivotIndex from '../find-pivot-index.ts';
import productOfArrayExceptSelf from '../product-of-array-except-self.ts';
import rangeSumQueryImmutable from '../range-sum-query-immutable.ts';
import subarraySumEqualsK from '../subarray-sum-equals-k.ts';

const walkthroughs: AnyWalkthrough[] = [
  rangeSumQueryImmutable,
  findPivotIndex,
  subarraySumEqualsK,
  productOfArrayExceptSelf,
  contiguousArray,
];

export default walkthroughs;
