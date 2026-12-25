# Mini Morning Brief

Add stocks to a watchlist and get a short, fact-only brief for each one from end-of-day price data. It reports numbers and flags; it never gives advice or predictions.

**Live app:** 
https://mini-morning-brief-flame-gamma.vercel.app 
(API: https://mini-morning-brief-api-nine.vercel.app/brief)

## Run it

You need Docker.

```
docker compose up --build
```

Open http://localhost:3000. The watchlist starts empty, so add a few stocks first.

This starts PostgreSQL, applies migrations, imports `data/sample-prices.csv`, then starts the API (http://localhost:3001) and the web app. If a port is taken, copy `.env.example` to `.env` and change `WEB_PORT`, `API_PORT` or `DB_PORT`.

To run the import again: `docker compose run --rm import`

## Tests

```
cd apps/api && npm ci
npm test            # brief engine
npm run test:e2e    # endpoints; needs `docker compose up -d db`
```

```
cd jobs/importer    # needs Python 3.11+ and `docker compose up -d db`
python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/pytest
```

The endpoint and importer tests create their own databases and leave the app's data alone. If you changed the database port or password, set `TEST_ADMIN_DATABASE_URL`.

## Where things live

| Path | Purpose |
|---|---|
| `db/migrations` | Database schema |
| `jobs/importer` | Python import: `validation.py` checks a row, `reader.py` picks rows to keep, `store.py` saves them |
| `apps/api/src/brief/engine` | Facts, flag rules, sentence and ordering, as pure functions |
| `apps/api/src` | NestJS endpoints |
| `apps/web` | Next.js pages |

## API

| Endpoint | Success | Errors |
|---|---|---|
| `GET /instruments` | 200 | |
| `GET /watchlist` | 200 | |
| `POST /watchlist` with `{"symbol": "ALPHAENG"}` | 201 | 400 malformed, 404 unknown symbol, 409 already listed |
| `DELETE /watchlist/:symbol` | 204 | 400 malformed, 404 not listed |
| `GET /brief?date=YYYY-MM-DD` | 200 | 400 invalid date or unknown parameter, 404 no data for that date |

Errors look like `{"statusCode": 404, "error": "Not Found", "message": "Unknown symbol: NOPE"}`.

## How bad rows are handled

The file has 445 rows. 441 are imported and 4 are skipped, each logged with its line number and reason:

| Line | Problem |
|---|---|
| 145 | BHARATCHEM, 11 Dec: volume is blank |
| 153 | ALPHAENG, 4 Nov: exact copy of line 7 |
| 322 | CORALBANK: the date `2026-13-01` does not exist |
| 395 | EVERGREENFMCG, 4 Dec: the close is -5, and the high is below the low |

- **Skip, don't repair.** Guessing a price or volume would put an invented number in a brief that promises facts.
- **Validate before writing.** Lines 145 and 395 share a stock and date with a valid row. Checking first means they can't overwrite it.
- **Two valid rows that disagree:** the first is kept and the other is logged as a conflict. This file has none.
- **Safe to repeat.** Rows are upserted on (symbol, date) in one transaction. A second run changes nothing, a corrected price updates its row, and a failure saves nothing.
- Database constraints enforce the same rules as a second line of defence.

## Design decisions

- **Rules use exact values and rounding is only for display.** Prices are compared in whole paise, so decimal error can't miss an exact 2% or 5%. As a result, EVERGREENFMCG on 16 Nov moved 1.998%: it displays as 2.00% but has no flag.
- **The 20-day window counts each stock's own trading days,** because not every stock trades every day.
- **A stock that didn't trade on the brief date** shows "No trading data for this date", not an older price. If it also has fewer than 21 days of data, "Not enough history" takes priority, as the rules require.
- **"Size of the day change" means absolute size,** so -6.40% ranks above +5.78%. Ties are ordered by symbol, and stocks without facts come last.
- **The brief is calculated on request.** It reads at most 21 rows per stock, so stored results would only add something to keep in sync.
- **The browser never calls the API directly.** Next.js calls it from the server, so no CORS setup is needed.

## Optional extra

I built one: a date picker on the brief page to view earlier dates.

## Trade-offs and next steps

- There is no login, so everyone using the hosted app shares one watchlist.
- The web app declares its own copy of the API's response types. With more endpoints I would generate them from an OpenAPI schema.
- The web app was checked in a browser but has no automated tests; I would add a few Playwright tests.
- Skipped rows are only logged. For a daily feed I would store them and alert when there are too many.

## Deploy

The app runs as two Vercel projects from this one repository, with a Neon PostgreSQL database added through Vercel's integration. These steps put everything in Singapore, close to users in India.

| Vercel project | Folder | Framework | Setting |
|---|---|---|---|
| `mini-morning-brief` | `apps/web` | Next.js | `API_URL`: the API's production URL |
| `mini-morning-brief-api` | `apps/api` | NestJS | `DATABASE_URL`: set by the Neon integration |

Sign in with `npx vercel login`, accept Neon's terms with `npx vercel integration accept-terms neon`, then:

1. In both folders, run `npx vercel link` to create the project. In its settings, choose the framework above, Node.js 24 and the Singapore function region.
2. In `apps/api`, add the database: `npx vercel integration add neon --billing-plan free_v3 --meta region=sin1 --meta auth=false -e production`
3. From the repository root, run the migrations and import with Neon's direct (`DATABASE_URL_UNPOOLED`) connection string:
   ```
   export DATABASE_URL='<Neon connection string>'
   docker compose run --rm --no-deps -e DATABASE_URL migrate
   docker compose run --rm --no-deps -e DATABASE_URL import
   ```
4. In `apps/api`, run `npx vercel deploy --prod`.
5. In `apps/web`, run `npx vercel env add API_URL production`, enter the API's URL, then run `npx vercel deploy --prod`.

If step 3 can't resolve the Neon hostname, your network's DNS is refusing it; use a public resolver such as 1.1.1.1.

Deploys are manual: pushing to GitHub does not update a deployed app.

## Time spent

6 hours
