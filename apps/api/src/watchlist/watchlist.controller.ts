import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import type { Stock } from '../brief/engine/types';
import { SymbolDto } from '../validation/symbol.dto';
import { WatchlistService } from './watchlist.service';

@Controller('watchlist')
export class WatchlistController {
  constructor(private readonly watchlist: WatchlistService) {}

  @Get()
  findAll(): Promise<Stock[]> {
    return this.watchlist.findAll();
  }

  @Post()
  add(@Body() { symbol }: SymbolDto): Promise<{ symbol: string }> {
    return this.watchlist.add(symbol);
  }

  @Delete(':symbol')
  @HttpCode(204)
  remove(@Param() { symbol }: SymbolDto): Promise<void> {
    return this.watchlist.remove(symbol);
  }
}
