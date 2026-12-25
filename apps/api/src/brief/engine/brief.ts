import { calculateFacts } from './facts';
import { evaluateFlags } from './flags';
import { buildSentence } from './sentence';
import type { FlagLevel, PriceBar, Stock, StockBrief } from './types';

const LEVEL_RANK: Record<FlagLevel, number> = { critical: 3, caution: 2, info: 1 };

const UNAVAILABLE_MESSAGE = {
  not_enough_history: 'Not enough history',
  no_trading_data: 'No trading data for this date',
};

export function buildStockBrief(stock: Stock, bars: PriceBar[], briefDate: string): StockBrief {
  const result = calculateFacts(bars, briefDate);
  if (result.status !== 'ok') {
    const { status } = result;
    return { ...stock, status, facts: null, flags: [], sentence: UNAVAILABLE_MESSAGE[status] };
  }

  const { facts } = result;
  return {
    ...stock,
    status: 'ok',
    facts,
    flags: evaluateFlags(facts),
    sentence: buildSentence(stock.symbol, facts),
  };
}

/** Highest flag level first, then largest move in either direction, then symbol. */
export function sortBriefs(briefs: StockBrief[]): StockBrief[] {
  return [...briefs].sort(
    (a, b) =>
      highestRank(b) - highestRank(a) ||
      changeSize(b) - changeSize(a) ||
      a.symbol.localeCompare(b.symbol),
  );
}

function highestRank(brief: StockBrief): number {
  return Math.max(0, ...brief.flags.map((flag) => LEVEL_RANK[flag.level]));
}

/** Stocks without facts sort after a stock that did not move. */
function changeSize(brief: StockBrief): number {
  return brief.facts ? Math.abs(brief.facts.dayChangePercent) : -1;
}
