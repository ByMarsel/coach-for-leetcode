// Walkthroughs of the backtracking card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import combinationSum from '../combination-sum.ts';
import combinations from '../combinations.ts';
import generateParentheses from '../generate-parentheses.ts';
import letterCombinations from '../letter-combinations-of-a-phone-number.ts';
import nQueensII from '../n-queens-ii.ts';
import nQueens from '../n-queens.ts';
import permutations from '../permutations.ts';
import subsetsII from '../subsets-ii.ts';
import subsets from '../subsets.ts';
import wordSearch from '../word-search.ts';

const walkthroughs: AnyWalkthrough[] = [
  subsets,
  subsetsII,
  permutations,
  combinationSum,
  wordSearch,
  letterCombinations,
  combinations,
  generateParentheses,
  nQueens,
  nQueensII,
];

export default walkthroughs;
