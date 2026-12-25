"""Writes validated rows to PostgreSQL."""

from dataclasses import asdict

import psycopg

from .validation import PriceRow

UPSERT_INSTRUMENT = """
    INSERT INTO instruments (symbol, name, sector)
    VALUES (%(symbol)s, %(name)s, %(sector)s)
    ON CONFLICT (symbol) DO UPDATE
    SET name = EXCLUDED.name, sector = EXCLUDED.sector
"""

# The WHERE clause leaves identical rows untouched, so rowcount means "really changed".
UPSERT_PRICE = """
    INSERT INTO daily_prices AS existing
        (symbol, trade_date, open, high, low, close, volume)
    VALUES
        (%(symbol)s, %(trade_date)s, %(open)s, %(high)s, %(low)s, %(close)s, %(volume)s)
    ON CONFLICT (symbol, trade_date) DO UPDATE
    SET open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low,
        close = EXCLUDED.close, volume = EXCLUDED.volume
    WHERE (existing.open, existing.high, existing.low, existing.close, existing.volume)
        IS DISTINCT FROM
        (EXCLUDED.open, EXCLUDED.high, EXCLUDED.low, EXCLUDED.close, EXCLUDED.volume)
"""


def save_prices(database_url: str, rows: list[PriceRow]) -> int:
    """Saves all rows in one transaction and returns how many were added or changed."""
    instruments = {row.symbol: asdict(row) for row in rows}
    with psycopg.connect(database_url, connect_timeout=10) as connection, connection.cursor() as cursor:
        cursor.executemany(UPSERT_INSTRUMENT, list(instruments.values()))
        cursor.executemany(UPSERT_PRICE, [asdict(row) for row in rows])
        return cursor.rowcount
