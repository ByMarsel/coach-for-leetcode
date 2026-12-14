// Problem walkthroughs by LeetCode slug: one file per problem, each on the card it practises (see problems.ts).
// Each card keeps its own list in by-pattern/<card>.ts, so walkthroughs of different cards never touch the same
// file: a new walkthrough only needs its file and a line in its card's list. This file changes only with a new card.
import type { AnyWalkthrough } from '../core.ts';
import hashMap from './by-pattern/hash-map.ts';
import twoPointers from './by-pattern/two-pointers.ts';
import slidingWindow from './by-pattern/sliding-window.ts';
import prefixSums from './by-pattern/prefix-sums.ts';
import binarySearch from './by-pattern/binary-search.ts';
import intervals from './by-pattern/intervals.ts';
import stack from './by-pattern/stack.ts';
import monotonicStack from './by-pattern/monotonic-stack.ts';
import heap from './by-pattern/heap.ts';
import matrix from './by-pattern/matrix.ts';
import linkedList from './by-pattern/linked-list.ts';
import fastSlow from './by-pattern/fast-slow.ts';
import dfs from './by-pattern/dfs.ts';
import bfs from './by-pattern/bfs.ts';
import treeTraversal from './by-pattern/tree-traversal.ts';
import trie from './by-pattern/trie.ts';
import topologicalSort from './by-pattern/topological-sort.ts';
import unionFind from './by-pattern/union-find.ts';
import backtracking from './by-pattern/backtracking.ts';
import dp from './by-pattern/dp.ts';
import greedy from './by-pattern/greedy.ts';
import divideConquer from './by-pattern/divide-conquer.ts';
import digits from './by-pattern/digits.ts';
import bits from './by-pattern/bits.ts';
import divisors from './by-pattern/divisors.ts';
import fastPower from './by-pattern/fast-power.ts';

// In the order of the cards (PATTERNS); within a card, in the order of its problems.
export const WALKTHROUGHS: AnyWalkthrough[] = [
  ...hashMap,
  ...twoPointers,
  ...slidingWindow,
  ...prefixSums,
  ...binarySearch,
  ...intervals,
  ...stack,
  ...monotonicStack,
  ...heap,
  ...matrix,
  ...linkedList,
  ...fastSlow,
  ...dfs,
  ...bfs,
  ...treeTraversal,
  ...trie,
  ...topologicalSort,
  ...unionFind,
  ...backtracking,
  ...dp,
  ...greedy,
  ...divideConquer,
  ...digits,
  ...bits,
  ...divisors,
  ...fastPower,
];

export const walkthroughBySlug = (slug: string): AnyWalkthrough | undefined => WALKTHROUGHS.find((w) => w.slug === slug);
