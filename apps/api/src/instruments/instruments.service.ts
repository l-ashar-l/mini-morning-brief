import { Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import type { Stock } from '../brief/engine/types';

@Injectable()
export class InstrumentsService {
  constructor(private readonly pool: Pool) {}

  async findAll(): Promise<Stock[]> {
    const { rows } = await this.pool.query<Stock>(
      'SELECT symbol, name, sector FROM instruments ORDER BY symbol',
    );
    return rows;
  }
}
