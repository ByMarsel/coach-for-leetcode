// Walkthroughs of the hash-map card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import containsDuplicateII from '../contains-duplicate-ii.ts';
import containsDuplicate from '../contains-duplicate.ts';
import copyListWithRandomPointer from '../copy-list-with-random-pointer.ts';
import groupAnagrams from '../group-anagrams.ts';
import isomorphicStrings from '../isomorphic-strings.ts';
import longestConsecutiveSequence from '../longest-consecutive-sequence.ts';
import majorityElement from '../majority-element.ts';
import maxPointsOnALine from '../max-points-on-a-line.ts';
import ransomNote from '../ransom-note.ts';
import twoSum from '../two-sum.ts';
import validAnagram from '../valid-anagram.ts';
import validSudoku from '../valid-sudoku.ts';
import wordPattern from '../word-pattern.ts';

const walkthroughs: AnyWalkthrough[] = [
  twoSum,
  containsDuplicate,
  validAnagram,
  majorityElement,
  ransomNote,
  isomorphicStrings,
  wordPattern,
  containsDuplicateII,
  groupAnagrams,
  longestConsecutiveSequence,
  validSudoku,
  copyListWithRandomPointer,
  maxPointsOnALine,
];

export default walkthroughs;
