import type { Facts, PriceBar } from './types';

export const WINDOW_DAYS = 20;

export type FactsResult =
  | { status: 'ok'; facts: Facts }
  | { status: 'not_enough_history' | 'no_trading_data' };

export function calculateFacts(bars: PriceBar[], briefDate: string): FactsResult {
  const history = bars
    .filter((bar) => bar.date <= briefDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  const today = history.at(-1);
  const window = history.slice(0, -1).slice(-WINDOW_DAYS);
  const previous = window.at(-1);
  if (!today || !previous || window.length < WINDOW_DAYS) return { status: 'not_enough_history' };
  if (today.date !== briefDate) return { status: 'no_trading_data' };

  const windowCloses = window.map((bar) => bar.closePaise);
  const windowVolumeTotal = window.reduce((total, bar) => total + bar.volume, 0);
  const change = today.closePaise - previous.closePaise;

  return {
    status: 'ok',
    facts: {
      closePaise: today.closePaise,
      previousClosePaise: previous.closePaise,
      dayChangePercent: (change / previous.closePaise) * 100,
      volume: today.volume,
      windowVolumeTotal,
      volumeRatio: today.volume / (windowVolumeTotal / WINDOW_DAYS),
      windowHighPaise: Math.max(...windowCloses),
      windowLowPaise: Math.min(...windowCloses),
    },
  };
}
