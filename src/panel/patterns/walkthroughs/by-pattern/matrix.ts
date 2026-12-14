// Walkthroughs of the matrix card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import gameOfLife from '../game-of-life.ts';
import rotateImage from '../rotate-image.ts';
import setMatrixZeroes from '../set-matrix-zeroes.ts';
import spiralMatrix from '../spiral-matrix.ts';

const walkthroughs: AnyWalkthrough[] = [
  spiralMatrix,
  rotateImage,
  setMatrixZeroes,
  gameOfLife,
];

export default walkthroughs;
