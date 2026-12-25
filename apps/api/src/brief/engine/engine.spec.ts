import { buildStockBrief, sortBriefs } from './brief';
import { calculateFacts } from './facts';
import { evaluateFlags } from './flags';
import { buildSentence } from './sentence';
import type { Facts, FlagLevel, PriceBar, StockBrief } from './types';

const BRIEF_DATE = '2026-01-31';
const STOCK = { symbol: 'TEST', name: 'Test Ltd', sector: 'Testing' };

/** Bars on consecutive January days, ending on the brief date. */
function barsEndingOnBriefDate(closes: number[], volumes: number[] = []): PriceBar[] {
  return closes.map((closePaise, index) => ({
    date: `2026-01-${String(31 - closes.length + 1 + index).padStart(2, '0')}`,
    closePaise,
    volume: volumes[index] ?? 1000,
  }));
}

function factsFor(overrides: Partial<Facts> = {}): Facts {
  const facts = {
    closePaise: 10_000,
    previousClosePaise: 10_000,
    volume: 1000,
    windowVolumeTotal: 20_000,
    windowHighPaise: 20_000,
    windowLowPaise: 5_000,
    ...overrides,
  };
  return {
    ...facts,
    dayChangePercent: ((facts.closePaise - facts.previousClosePaise) / facts.previousClosePaise) * 100,
    volumeRatio: facts.volume / (facts.windowVolumeTotal / 20),
  };
}

const flagNames = (overrides: Partial<Facts>) => evaluateFlags(factsFor(overrides)).map((f) => f.name);

describe('calculateFacts', () => {
  const closes = [99_999, 12_000, 8_000, ...Array<number>(18).fill(10_000), 10_300];
  const volumes = [999_999, ...Array<number>(10).fill(500), ...Array<number>(10).fill(1500), 2600];

  it('uses only the 20 trading days before the brief date', () => {
    const result = calculateFacts(barsEndingOnBriefDate(closes, volumes), BRIEF_DATE);
    if (result.status !== 'ok') throw new Error(result.status);
    expect(result.facts.closePaise).toBe(10_300);
    expect(result.facts.dayChangePercent).toBeCloseTo(3);
    expect(result.facts.volumeRatio).toBeCloseTo(2.6);
    expect(result.facts.windowHighPaise).toBe(12_000);
    expect(result.facts.windowLowPaise).toBe(8_000);
  });

  it('accepts bars in any order and ignores later dates', () => {
    const bars = barsEndingOnBriefDate(closes, volumes);
    const later = { date: '2026-02-01', closePaise: 1, volume: 1 };
    expect(calculateFacts([later, ...bars].reverse(), BRIEF_DATE)).toEqual(calculateFacts(bars, BRIEF_DATE));
  });

  it('needs 21 trading days including the brief date', () => {
    const flat = (days: number) => barsEndingOnBriefDate(Array<number>(days).fill(10_000));
    expect(calculateFacts(flat(20), BRIEF_DATE).status).toBe('not_enough_history');
    expect(calculateFacts(flat(21), BRIEF_DATE).status).toBe('ok');
  });

  it('reports short history first when a new stock also did not trade that day', () => {
    const bars = barsEndingOnBriefDate(Array<number>(15).fill(10_000)).slice(0, -1);
    expect(calculateFacts(bars, BRIEF_DATE).status).toBe('not_enough_history');
    expect(calculateFacts([], BRIEF_DATE).status).toBe('not_enough_history');
  });

  it('does not fall back to an older day when the stock did not trade', () => {
    const bars = barsEndingOnBriefDate(Array<number>(25).fill(10_000)).slice(0, -1);
    expect(calculateFacts(bars, BRIEF_DATE).status).toBe('no_trading_data');
  });
});

describe('evaluateFlags', () => {
  it.each([
    [10_199, []],
    [10_200, ['Notable move']],
    [9_800, ['Notable move']],
    [10_499, ['Notable move']],
    [10_500, ['Large move']],
    [9_500, ['Large move']],
  ])('move from 10000 to %i paise gives %j', (closePaise, expected) => {
    expect(flagNames({ closePaise })).toEqual(expected);
  });

  it('treats every exact 2% and 5% move as meeting the threshold', () => {
    for (let previousClosePaise = 100; previousClosePaise <= 300_000; previousClosePaise += 100) {
      const at = (percent: number) =>
        flagNames({
          previousClosePaise,
          closePaise: previousClosePaise + (previousClosePaise / 100) * percent,
          windowHighPaise: 1_000_000,
          windowLowPaise: 1,
        });
      expect(at(2)).toEqual(['Notable move']);
      expect(at(5)).toEqual(['Large move']);
    }
  });

  it('flags a volume spike from exactly 2.0 times the average', () => {
    expect(flagNames({ volume: 1999 })).toEqual([]);
    expect(flagNames({ volume: 2000 })).toEqual(['Volume spike']);
  });

  it('flags a new high or low only when the close goes beyond it', () => {
    expect(flagNames({ windowHighPaise: 10_000 })).toEqual([]);
    expect(flagNames({ windowHighPaise: 9_999 })).toEqual(['New 20-day high']);
    expect(flagNames({ windowLowPaise: 10_000 })).toEqual([]);
    expect(flagNames({ windowLowPaise: 10_001 })).toEqual(['New 20-day low']);
  });

  it('returns every matching flag with its level', () => {
    expect(evaluateFlags(factsFor({ closePaise: 10_600, volume: 3000, windowHighPaise: 10_500 }))).toEqual([
      { name: 'Large move', level: 'critical' },
      { name: 'Volume spike', level: 'caution' },
      { name: 'New 20-day high', level: 'info' },
    ]);
  });
});

describe('buildSentence', () => {
  it.each([
    [{ closePaise: 141_271, previousClosePaise: 136_891, volume: 2642 }, 'TEST closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.'],
    [{ closePaise: 9_360 }, 'TEST closed at ₹93.60, down 6.40%, on 1.0 times its 20-day average volume.'],
    [{}, 'TEST closed at ₹100.00, unchanged, on 1.0 times its 20-day average volume.'],
    [{ closePaise: 182_750, previousClosePaise: 182_747 }, 'TEST closed at ₹1,827.50, up less than 0.01%, on 1.0 times its 20-day average volume.'],
  ])('describes %j', (overrides, expected) => {
    expect(buildSentence('TEST', factsFor(overrides))).toBe(expected);
  });
});

describe('buildStockBrief', () => {
  it('shows "Not enough history" and no flags for a short history', () => {
    const brief = buildStockBrief(STOCK, barsEndingOnBriefDate([10_000, 20_000]), BRIEF_DATE);
    expect(brief).toEqual({
      ...STOCK,
      status: 'not_enough_history',
      facts: null,
      flags: [],
      sentence: 'Not enough history',
    });
  });
});

describe('sortBriefs', () => {
  const brief = (symbol: string, closePaise: number, ...levels: FlagLevel[]): StockBrief => ({
    ...STOCK,
    symbol,
    status: 'ok',
    facts: factsFor({ closePaise }),
    flags: levels.map((level) => ({ name: level, level })),
    sentence: '',
  });

  it('orders by highest level, then size of move, then symbol, with missing facts last', () => {
    const noHistory: StockBrief = { ...STOCK, symbol: 'SHORT', status: 'not_enough_history', facts: null, flags: [], sentence: '' };
    const input = [
      noHistory,
      brief('FLAT', 10_000),
      brief('NONE_B', 10_100),
      brief('NONE_A', 10_100),
      brief('INFO', 10_150, 'info'),
      brief('CAUTION', 10_010, 'info', 'caution'),
      brief('UP', 10_580, 'critical'),
      brief('DOWN', 9_360, 'critical'),
    ];
    expect(sortBriefs(input).map((b) => b.symbol)).toEqual([
      'DOWN', 'UP', 'CAUTION', 'INFO', 'NONE_A', 'NONE_B', 'FLAT', 'SHORT',
    ]);
  });
});
