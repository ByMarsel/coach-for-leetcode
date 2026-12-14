// Walkthroughs of the bits card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import addBinary from '../add-binary.ts';
import bitwiseAndOfNumbersRange from '../bitwise-and-of-numbers-range.ts';
import numberOf1Bits from '../number-of-1-bits.ts';
import reverseBits from '../reverse-bits.ts';
import singleNumberII from '../single-number-ii.ts';
import singleNumber from '../single-number.ts';

const walkthroughs: AnyWalkthrough[] = [
  addBinary,
  reverseBits,
  numberOf1Bits,
  singleNumber,
  singleNumberII,
  bitwiseAndOfNumbersRange,
];

export default walkthroughs;
