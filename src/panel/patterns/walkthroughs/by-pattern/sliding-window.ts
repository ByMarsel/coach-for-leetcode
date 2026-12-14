// Walkthroughs of the sliding-window card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import findTheIndexOfTheFirstOccurrence from '../find-the-index-of-the-first-occurrence-in-a-string.ts';
import longestRepeatingCharacterReplacement from '../longest-repeating-character-replacement.ts';
import longestSubstringWithoutRepeating from '../longest-substring-without-repeating-characters.ts';
import maximumAverageSubarrayI from '../maximum-average-subarray-i.ts';
import minimumSizeSubarraySum from '../minimum-size-subarray-sum.ts';
import minimumWindowSubstring from '../minimum-window-substring.ts';
import permutationInString from '../permutation-in-string.ts';
import substringWithConcatenation from '../substring-with-concatenation-of-all-words.ts';

const walkthroughs: AnyWalkthrough[] = [
  maximumAverageSubarrayI,
  findTheIndexOfTheFirstOccurrence,
  longestSubstringWithoutRepeating,
  minimumSizeSubarraySum,
  longestRepeatingCharacterReplacement,
  permutationInString,
  minimumWindowSubstring,
  substringWithConcatenation,
];

export default walkthroughs;
