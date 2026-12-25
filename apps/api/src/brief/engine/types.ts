/** One trading day. Prices are whole paise so that rule comparisons are exact. */
export interface PriceBar {
  date: string;
  closePaise: number;
  volume: number;
}

export interface Stock {
  symbol: string;
  name: string;
  sector: string;
}

export interface Facts {
  closePaise: number;
  previousClosePaise: number;
  dayChangePercent: number;
  volume: number;
  /** Total, not average, so the volume rule can avoid division. */
  windowVolumeTotal: number;
  volumeRatio: number;
  windowHighPaise: number;
  windowLowPaise: number;
}

export type FlagLevel = 'critical' | 'caution' | 'info';

export interface Flag {
  name: string;
  level: FlagLevel;
}

export type StockBrief = Stock &
  (
    | { status: 'ok'; facts: Facts; flags: Flag[]; sentence: string }
    | { status: 'not_enough_history' | 'no_trading_data'; facts: null; flags: []; sentence: string }
  );
