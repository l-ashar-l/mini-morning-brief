import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildStockBrief, sortBriefs } from './brief';
import type { PriceBar } from './types';

/** Exported from the database after an import, so this covers importer output too. */
const FIXTURE = join(__dirname, '../../../test/fixtures/imported-prices.csv');

function loadBars(): Map<string, PriceBar[]> {
  const barsBySymbol = new Map<string, PriceBar[]>();
  for (const line of readFileSync(FIXTURE, 'utf8').trim().split('\n').slice(1)) {
    const [symbol = '', date = '', closePaise, volume] = line.split(',');
    const bars = barsBySymbol.get(symbol) ?? [];
    bars.push({ date, closePaise: Number(closePaise), volume: Number(volume) });
    barsBySymbol.set(symbol, bars);
  }
  return barsBySymbol;
}

const briefOn = (date: string) =>
  sortBriefs(
    [...loadBars()].map(([symbol, bars]) => buildStockBrief({ symbol, name: symbol, sector: '' }, bars, date)),
  );

describe('sample data', () => {
  it('produces the expected brief for 17 Dec 2026', () => {
    const summary = briefOn('2026-12-17').map((brief) => [
      brief.symbol,
      brief.facts?.dayChangePercent.toFixed(2) ?? brief.status,
      brief.facts?.volumeRatio.toFixed(2) ?? null,
      brief.flags.map((flag) => flag.name).join(', '),
    ]);
    expect(summary).toEqual([
      ['DELTAPOWER', '-6.40', '3.06', 'Large move, Volume spike'],
      ['FALCONIT', '5.78', '1.01', 'Large move, New 20-day high'],
      ['ALPHAENG', '3.20', '2.64', 'Notable move, Volume spike, New 20-day high'],
      ['BHARATCHEM', '-0.85', '1.18', ''],
      ['CORALBANK', '0.40', '0.92', ''],
      ['GANGAPHARMA', '0.22', '1.19', ''],
      ['EVERGREENFMCG', '0.00', '1.11', ''],
      ['HORIZONAUTO', 'not_enough_history', null, ''],
    ]);
  });

  it('does not flag a 1.998% move that displays as 2.00%', () => {
    const brief = briefOn('2026-11-16').find((b) => b.symbol === 'EVERGREENFMCG');
    expect(Math.abs(brief?.facts?.dayChangePercent ?? 0).toFixed(2)).toBe('2.00');
    expect(brief?.flags.map((flag) => flag.name)).not.toContain('Notable move');
  });

  it('reports GANGAPHARMA as not traded on 4 Dec', () => {
    const brief = briefOn('2026-12-04').find((b) => b.symbol === 'GANGAPHARMA');
    expect(brief?.status).toBe('no_trading_data');
  });
});
