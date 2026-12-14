// Walkthroughs of the union-find card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import accountsMerge from '../accounts-merge.ts';
import findIfPathExistsInGraph from '../find-if-path-exists-in-graph.ts';
import numberOfProvinces from '../number-of-provinces.ts';
import redundantConnection from '../redundant-connection.ts';
import satisfiabilityOfEqualityEquations from '../satisfiability-of-equality-equations.ts';

const walkthroughs: AnyWalkthrough[] = [
  findIfPathExistsInGraph,
  numberOfProvinces,
  redundantConnection,
  satisfiabilityOfEqualityEquations,
  accountsMerge,
];

export default walkthroughs;
