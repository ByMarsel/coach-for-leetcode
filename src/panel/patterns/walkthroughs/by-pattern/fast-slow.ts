// Walkthroughs of the fast-slow card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import findTheDuplicateNumber from '../find-the-duplicate-number.ts';
import happyNumber from '../happy-number.ts';
import linkedListCycleII from '../linked-list-cycle-ii.ts';
import linkedListCycle from '../linked-list-cycle.ts';
import middleOfTheLinkedList from '../middle-of-the-linked-list.ts';
import removeNthNodeFromEndOfList from '../remove-nth-node-from-end-of-list.ts';
import rotateList from '../rotate-list.ts';

const walkthroughs: AnyWalkthrough[] = [
  linkedListCycle,
  middleOfTheLinkedList,
  happyNumber,
  linkedListCycleII,
  findTheDuplicateNumber,
  removeNthNodeFromEndOfList,
  rotateList,
];

export default walkthroughs;
