import { Injectable, NotFoundException } from '@nestjs/common';
import { WatchlistService } from '../watchlist/watchlist.service';
import { BriefRepository } from './brief.repository';
import { toStockResponse, type BriefResponse } from './brief.response';
import { buildStockBrief, sortBriefs } from './engine/brief';

@Injectable()
export class BriefService {
  constructor(
    private readonly repository: BriefRepository,
    private readonly watchlist: WatchlistService,
  ) {}

  async getBrief(requestedDate?: string): Promise<BriefResponse> {
    const date = await this.resolveDate(requestedDate);
    const stocks = await this.watchlist.findAll();
    const bars = await this.repository.findRecentBars(stocks.map((stock) => stock.symbol), date);
    const briefs = stocks.map((stock) => buildStockBrief(stock, bars.get(stock.symbol) ?? [], date));
    return { date, stocks: sortBriefs(briefs).map(toStockResponse) };
  }

  private async resolveDate(requestedDate?: string): Promise<string> {
    if (requestedDate) {
      if (await this.repository.hasDataOn(requestedDate)) return requestedDate;
      throw new NotFoundException(`No market data for ${requestedDate}`);
    }
    const latest = await this.repository.findLatestDate();
    if (!latest) throw new NotFoundException('No market data has been imported yet');
    return latest;
  }
}
