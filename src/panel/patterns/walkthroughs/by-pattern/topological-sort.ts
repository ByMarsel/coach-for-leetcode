// Walkthroughs of the topological-sort card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import courseSchedule from '../course-schedule.ts';
import courseScheduleIi from '../course-schedule-ii.ts';
import findAllPossibleRecipesFromGivenSupplies from '../find-all-possible-recipes-from-given-supplies.ts';
import findEventualSafeStates from '../find-eventual-safe-states.ts';

const walkthroughs: AnyWalkthrough[] = [
  courseSchedule,
  courseScheduleIi,
  findEventualSafeStates,
  findAllPossibleRecipesFromGivenSupplies,
];

export default walkthroughs;
