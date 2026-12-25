import type { Facts, Flag, Stock, StockBrief } from './engine/types';

export interface BriefResponse {
  date: string;
  stocks: StockBriefResponse[];
}

interface StockBriefResponse extends Stock {
  status: StockBrief['status'];
  facts: FactsResponse | null;
  flags: Flag[];
  sentence: string;
}

interface FactsResponse {
  close: number;
  dayChangePercent: number;
  volumeRatio: number;
  high20: number;
  low20: number;
}

/** Converts paise to rupees and leaves out values only the rules need. */
export function toStockResponse(brief: StockBrief): StockBriefResponse {
  return { ...brief, facts: brief.facts && toFactsResponse(brief.facts) };
}

function toFactsResponse(facts: Facts): FactsResponse {
  return {
    close: facts.closePaise / 100,
    dayChangePercent: facts.dayChangePercent,
    volumeRatio: facts.volumeRatio,
    high20: facts.windowHighPaise / 100,
    low20: facts.windowLowPaise / 100,
  };
}
