import { Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { WINDOW_DAYS } from './engine/facts';
import type { PriceBar } from './engine/types';

@Injectable()
export class BriefRepository {
  constructor(private readonly pool: Pool) {}

  async findLatestDate(): Promise<string | null> {
    const { rows } = await this.pool.query<{ date: string | null }>(
      'SELECT max(trade_date)::text AS date FROM daily_prices',
    );
    return rows[0]?.date ?? null;
  }

  async hasDataOn(date: string): Promise<boolean> {
    const { rowCount } = await this.pool.query(
      'SELECT 1 FROM daily_prices WHERE trade_date = $1 LIMIT 1',
      [date],
    );
    return Boolean(rowCount);
  }

  /** The brief date plus the window before it, for each stock's own trading days. */
  async findRecentBars(symbols: string[], date: string): Promise<Map<string, PriceBar[]>> {
    const { rows } = await this.pool.query<PriceBar & { symbol: string }>(
      `SELECT s.symbol, p.*
       FROM unnest($1::text[]) AS s (symbol)
       CROSS JOIN LATERAL (
         SELECT trade_date::text AS date,
                (close * 100)::float8 AS "closePaise",
                volume::float8 AS volume
         FROM daily_prices
         WHERE symbol = s.symbol AND trade_date <= $2
         ORDER BY trade_date DESC
         LIMIT $3
       ) p`,
      [symbols, date, WINDOW_DAYS + 1],
    );

    const barsBySymbol = new Map<string, PriceBar[]>(symbols.map((symbol) => [symbol, []]));
    for (const { symbol, ...bar } of rows) barsBySymbol.get(symbol)?.push(bar);
    return barsBySymbol;
  }
}
