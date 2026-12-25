-- Up Migration
CREATE TABLE instruments (
  symbol TEXT PRIMARY KEY CHECK (symbol <> ''),
  name   TEXT NOT NULL CHECK (name <> ''),
  sector TEXT NOT NULL CHECK (sector <> '')
);

CREATE TABLE daily_prices (
  symbol     TEXT NOT NULL REFERENCES instruments (symbol),
  trade_date DATE NOT NULL,
  open       NUMERIC(12, 2) NOT NULL CHECK (open > 0),
  high       NUMERIC(12, 2) NOT NULL CHECK (high > 0),
  low        NUMERIC(12, 2) NOT NULL CHECK (low > 0),
  close      NUMERIC(12, 2) NOT NULL CHECK (close > 0),
  volume     BIGINT NOT NULL CHECK (volume > 0),
  PRIMARY KEY (symbol, trade_date),
  CHECK (high >= GREATEST(open, close, low)),
  CHECK (low <= LEAST(open, close, high))
);

-- The primary key leads with symbol, so "latest date in the data" needs its own index.
CREATE INDEX daily_prices_trade_date_idx ON daily_prices (trade_date);

CREATE TABLE watchlist (
  symbol   TEXT PRIMARY KEY REFERENCES instruments (symbol),
  added_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Down Migration
DROP TABLE watchlist;
DROP TABLE daily_prices;
DROP TABLE instruments;
