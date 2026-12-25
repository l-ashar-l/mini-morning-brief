import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { createTestDatabase } from './test-database';

let app: INestApplication;
const api = () => request(app.getHttpServer());

beforeAll(async () => {
  process.env.DATABASE_URL = await createTestDatabase();
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication();
  await app.init();
});

beforeEach(() => app.get(Pool).query('DELETE FROM watchlist'));
afterAll(() => app?.close());

describe('GET /instruments', () => {
  it('lists every stock', async () => {
    const { body } = await api().get('/instruments').expect(200);
    expect(body).toHaveLength(8);
    expect(body[0]).toEqual({ symbol: 'ALPHAENG', name: 'ALPHAENG Ltd', sector: 'Test' });
  });
});

describe('/watchlist', () => {
  it('adds, lists and removes a stock, ignoring case', async () => {
    await api().post('/watchlist').send({ symbol: ' alphaeng ' }).expect(201, { symbol: 'ALPHAENG' });
    const { body } = await api().get('/watchlist').expect(200);
    expect(body.map((stock: { symbol: string }) => stock.symbol)).toEqual(['ALPHAENG']);
    await api().delete('/watchlist/alphaeng').expect(204);
    await api().get('/watchlist').expect(200, []);
  });

  it('rejects an unknown symbol', async () => {
    const { body } = await api().post('/watchlist').send({ symbol: 'NOPE' }).expect(404);
    expect(body).toEqual({ statusCode: 404, error: 'Not Found', message: 'Unknown symbol: NOPE' });
  });

  it('rejects a stock that is already listed', async () => {
    await api().post('/watchlist').send({ symbol: 'ALPHAENG' }).expect(201);
    await api().post('/watchlist').send({ symbol: 'ALPHAENG' }).expect(409);
  });

  it('rejects removing a stock that is not listed', () => api().delete('/watchlist/ALPHAENG').expect(404));

  it.each([{}, { symbol: '' }, { symbol: 5 }, { symbol: 'A B' }, { symbol: ['ALPHAENG'] }])(
    'rejects the body %j',
    async (payload) => {
      const { body } = await api().post('/watchlist').send(payload).expect(400);
      expect(body.message).toContain('symbol must be');
    },
  );
});

describe('GET /brief', () => {
  it('defaults to the latest date and orders the cards', async () => {
    for (const symbol of ['HORIZONAUTO', 'ALPHAENG', 'CORALBANK', 'DELTAPOWER']) {
      await api().post('/watchlist').send({ symbol }).expect(201);
    }
    const { body } = await api().get('/brief').expect(200);
    expect(body.date).toBe('2026-12-17');
    expect(body.stocks.map((stock: { symbol: string }) => stock.symbol)).toEqual([
      'DELTAPOWER', 'ALPHAENG', 'CORALBANK', 'HORIZONAUTO',
    ]);
    expect(body.stocks[1]).toMatchObject({
      status: 'ok',
      facts: { close: 1412.71, high20: 1385.55, low20: 1274 },
      sentence: 'ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.',
    });
    expect(body.stocks[3]).toMatchObject({ status: 'not_enough_history', facts: null, flags: [] });
  });

  it('uses only data up to the requested date', async () => {
    await api().post('/watchlist').send({ symbol: 'GANGAPHARMA' }).expect(201);
    const { body } = await api().get('/brief?date=2026-12-04').expect(200);
    expect(body.date).toBe('2026-12-04');
    expect(body.stocks[0].status).toBe('no_trading_data');
  });

  it('returns no cards for an empty watchlist', () =>
    api().get('/brief').expect(200, { date: '2026-12-17', stocks: [] }));

  it('reports a stock that was not listed yet as not enough history', async () => {
    await api().post('/watchlist').send({ symbol: 'HORIZONAUTO' }).expect(201);
    const { body } = await api().get('/brief?date=2026-09-21').expect(200);
    expect(body.stocks[0].status).toBe('not_enough_history');
  });

  it.each(['dat=2026-12-16', 'date[a]=2026-12-16'])(
    'rejects "%s" instead of silently returning the latest brief',
    (query) => api().get(`/brief?${query}`).expect(400),
  );

  it('returns 404 for a date with no data', async () => {
    const { body } = await api().get('/brief?date=2026-12-13').expect(404);
    expect(body.message).toBe('No market data for 2026-12-13');
  });

  it.each(['', '17-12-2026', '2026-13-01', '2026-02-30', '0000-01-01', '2026-12-17T00:00:00Z'])(
    'returns 400 for the date "%s"',
    (date) => api().get('/brief').query({ date }).expect(400),
  );
});
