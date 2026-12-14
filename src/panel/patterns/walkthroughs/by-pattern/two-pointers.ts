// Walkthroughs of the two-pointers card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import threeSum from '../3sum.ts';
import containerWithMostWater from '../container-with-most-water.ts';
import isSubsequence from '../is-subsequence.ts';
import longestPalindromicSubstring from '../longest-palindromic-substring.ts';
import mergeSortedArray from '../merge-sorted-array.ts';
import moveZeroes from '../move-zeroes.ts';
import removeDuplicatesII from '../remove-duplicates-from-sorted-array-ii.ts';
import removeDuplicatesFromSortedArray from '../remove-duplicates-from-sorted-array.ts';
import removeElement from '../remove-element.ts';
import reverseWords from '../reverse-words-in-a-string.ts';
import rotateArray from '../rotate-array.ts';
import trappingRainWater from '../trapping-rain-water.ts';
import twoSumSorted from '../two-sum-ii-input-array-is-sorted.ts';
import validPalindrome from '../valid-palindrome.ts';

const walkthroughs: AnyWalkthrough[] = [
  validPalindrome,
  removeDuplicatesFromSortedArray,
  moveZeroes,
  mergeSortedArray,
  removeElement,
  isSubsequence,
  twoSumSorted,
  threeSum,
  containerWithMostWater,
  removeDuplicatesII,
  rotateArray,
  reverseWords,
  longestPalindromicSubstring,
  trappingRainWater,
];

export default walkthroughs;
