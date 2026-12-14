// Walkthroughs of the intervals card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import insertInterval from '../insert-interval.ts';
import intervalListIntersections from '../interval-list-intersections.ts';
import mergeIntervals from '../merge-intervals.ts';
import minimumArrows from '../minimum-number-of-arrows-to-burst-balloons.ts';
import nonOverlappingIntervals from '../non-overlapping-intervals.ts';
import summaryRanges from '../summary-ranges.ts';

const walkthroughs: AnyWalkthrough[] = [
  summaryRanges,
  mergeIntervals,
  insertInterval,
  nonOverlappingIntervals,
  intervalListIntersections,
  minimumArrows,
];

export default walkthroughs;
