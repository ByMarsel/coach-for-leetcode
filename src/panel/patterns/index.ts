import type { AnyPattern, PatternGroup } from './core.ts';
import backtracking from './backtracking.ts';
import bfs from './bfs.ts';
import binarySearch from './binary-search.ts';
import bits from './bits.ts';
import dfs from './dfs.ts';
import digits from './digits.ts';
import divisors from './divisors.ts';
import divideConquer from './divide-conquer.ts';
import dp from './dp.ts';
import fastPower from './fast-power.ts';
import fastSlow from './fast-slow.ts';
import greedy from './greedy.ts';
import hashMap from './hash-map.ts';
import heap from './heap.ts';
import intervals from './intervals.ts';
import linkedList from './linked-list.ts';
import matrix from './matrix.ts';
import monotonicStack from './monotonic-stack.ts';
import prefixSums from './prefix-sums.ts';
import slidingWindow from './sliding-window.ts';
import stack from './stack.ts';
import topologicalSort from './topological-sort.ts';
import treeTraversal from './tree-traversal.ts';
import trie from './trie.ts';
import twoPointers from './two-pointers.ts';
import unionFind from './union-find.ts';

export const GROUPS: PatternGroup[] = ['arrays', 'lists', 'graphs', 'choices', 'math'];

const ALL: AnyPattern[] = [
  hashMap,
  twoPointers,
  slidingWindow,
  prefixSums,
  binarySearch,
  intervals,
  stack,
  monotonicStack,
  heap,
  matrix,
  linkedList,
  fastSlow,
  dfs,
  bfs,
  treeTraversal,
  trie,
  topologicalSort,
  unionFind,
  backtracking,
  dp,
  greedy,
  divideConquer,
  digits,
  divisors,
  fastPower,
  bits,
];

// In list order: by group, then by each card's order.
export const PATTERNS: AnyPattern[] = GROUPS.flatMap((g) => ALL.filter((p) => p.group === g).sort((a, b) => a.order - b.order));
