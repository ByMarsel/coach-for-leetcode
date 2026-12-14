// Walkthroughs of the linked-list card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import addTwoNumbers from '../add-two-numbers.ts';
import lruCache from '../lru-cache.ts';
import mergeTwoSortedLists from '../merge-two-sorted-lists.ts';
import partitionList from '../partition-list.ts';
import removeDuplicatesFromSortedListII from '../remove-duplicates-from-sorted-list-ii.ts';
import reverseLinkedListII from '../reverse-linked-list-ii.ts';
import reverseLinkedList from '../reverse-linked-list.ts';
import reverseNodesInKGroup from '../reverse-nodes-in-k-group.ts';

const walkthroughs: AnyWalkthrough[] = [
  reverseLinkedList,
  mergeTwoSortedLists,
  addTwoNumbers,
  reverseLinkedListII,
  removeDuplicatesFromSortedListII,
  partitionList,
  lruCache,
  reverseNodesInKGroup,
];

export default walkthroughs;
