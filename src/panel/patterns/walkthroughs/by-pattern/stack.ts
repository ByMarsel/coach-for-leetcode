// Walkthroughs of the stack card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import basicCalculator from '../basic-calculator.ts';
import evaluateReversePolishNotation from '../evaluate-reverse-polish-notation.ts';
import minStack from '../min-stack.ts';
import simplifyPath from '../simplify-path.ts';
import validParentheses from '../valid-parentheses.ts';

const walkthroughs: AnyWalkthrough[] = [
  validParentheses,
  simplifyPath,
  minStack,
  evaluateReversePolishNotation,
  basicCalculator,
];

export default walkthroughs;
