import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

const ADMIN_URL =
  process.env.TEST_ADMIN_DATABASE_URL ?? 'postgres://brief:brief_local_only@localhost:5433/morning_brief';
const TEST_DATABASE = 'morning_brief_test';
const MIGRATIONS = join(__dirname, '../../../db/migrations');
const FIXTURE = join(__dirname, 'fixtures/imported-prices.csv');

/** Recreates a separate test database from the real migrations and returns its URL. */
export async function createTestDatabase(): Promise<string> {
  await withClient(ADMIN_URL, async (client) => {
    await client.query(`DROP DATABASE IF EXISTS ${TEST_DATABASE} WITH (FORCE)`);
    await client.query(`CREATE DATABASE ${TEST_DATABASE}`);
  });

  const url = new URL(ADMIN_URL);
  url.pathname = TEST_DATABASE;
  await withClient(url.href, async (client) => {
    for (const file of readdirSync(MIGRATIONS).sort()) {
      const [up = ''] = readFileSync(join(MIGRATIONS, file), 'utf8').split('-- Down Migration');
      await client.query(up);
    }
    await seedPrices(client);
  });
  return url.href;
}

async function seedPrices(client: Client): Promise<void> {
  const rows = readFileSync(FIXTURE, 'utf8').trim().split('\n').slice(1).map((line) => line.split(','));
  const column = (index: number) => rows.map((row) => row[index]);
  await client.query(
    `INSERT INTO instruments SELECT DISTINCT s, s || ' Ltd', 'Test' FROM unnest($1::text[]) s`,
    [column(0)],
  );
  await client.query(
    `INSERT INTO daily_prices (symbol, trade_date, open, high, low, close, volume)
     SELECT s, d, c / 100, c / 100, c / 100, c / 100, v
     FROM unnest($1::text[], $2::date[], $3::numeric[], $4::bigint[]) AS t (s, d, c, v)`,
    [column(0), column(1), column(2), column(3)],
  );
}

async function withClient(url: string, run: (client: Client) => Promise<void>): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await run(client);
  } finally {
    await client.end();
  }
}
