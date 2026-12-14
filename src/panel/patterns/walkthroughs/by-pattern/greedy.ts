// Walkthroughs of the greedy card, in the order of its problems in problems.ts (the site lists them so).
// A new walkthrough of this card: its own file in walkthroughs/ and one line here, nothing else.
import type { AnyWalkthrough } from '../../core.ts';
import bestTimeToBuyAndSellStockII from '../best-time-to-buy-and-sell-stock-ii.ts';
import candy from '../candy.ts';
import gasStation from '../gas-station.ts';
import integerToRoman from '../integer-to-roman.ts';
import jumpGameII from '../jump-game-ii.ts';
import jumpGame from '../jump-game.ts';
import partitionLabels from '../partition-labels.ts';

const walkthroughs: AnyWalkthrough[] = [
  jumpGame,
  jumpGameII,
  bestTimeToBuyAndSellStockII,
  gasStation,
  partitionLabels,
  integerToRoman,
  candy,
];

export default walkthroughs;
