import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseError, Pool } from 'pg';
import type { Stock } from '../brief/engine/types';

const FOREIGN_KEY_VIOLATION = '23503';
const UNIQUE_VIOLATION = '23505';

@Injectable()
export class WatchlistService {
  constructor(private readonly pool: Pool) {}

  async findAll(): Promise<Stock[]> {
    const { rows } = await this.pool.query<Stock>(
      `SELECT i.symbol, i.name, i.sector
       FROM watchlist w JOIN instruments i USING (symbol)
       ORDER BY i.symbol`,
    );
    return rows;
  }

  /** Relies on table constraints, so two simultaneous requests cannot both succeed. */
  async add(symbol: string): Promise<{ symbol: string }> {
    try {
      await this.pool.query('INSERT INTO watchlist (symbol) VALUES ($1)', [symbol]);
      return { symbol };
    } catch (error) {
      const code = error instanceof DatabaseError ? error.code : undefined;
      if (code === FOREIGN_KEY_VIOLATION) throw new NotFoundException(`Unknown symbol: ${symbol}`);
      if (code === UNIQUE_VIOLATION) throw new ConflictException(`${symbol} is already on the watchlist`);
      throw error;
    }
  }

  async remove(symbol: string): Promise<void> {
    const { rowCount } = await this.pool.query('DELETE FROM watchlist WHERE symbol = $1', [symbol]);
    if (!rowCount) throw new NotFoundException(`${symbol} is not on the watchlist`);
  }
}
