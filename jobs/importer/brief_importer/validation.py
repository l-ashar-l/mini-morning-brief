"""Turns raw CSV rows into trusted price rows, or explains why it cannot."""

import re
from dataclasses import dataclass
from datetime import date
from decimal import Decimal

COLUMNS = ("date", "symbol", "name", "sector", "open", "high", "low", "close", "volume")

DATE_PATTERN = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
PRICE_PATTERN = re.compile(r"[0-9]{1,10}(\.[0-9]{1,2})?")
VOLUME_PATTERN = re.compile(r"[0-9]{1,15}")


class InvalidRow(ValueError):
    """The row breaks a rule and must not be imported."""


@dataclass(frozen=True)
class PriceRow:
    trade_date: date
    symbol: str
    name: str
    sector: str
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: int


def parse_row(raw: dict) -> PriceRow:
    if None in raw:
        raise InvalidRow("too many columns")

    values = {column: (raw.get(column) or "").strip() for column in COLUMNS}
    blank = [column for column in COLUMNS if not values[column]]
    if blank:
        raise InvalidRow(f"missing {', '.join(blank)}")

    row = PriceRow(
        trade_date=_parse_date(values["date"]),
        symbol=values["symbol"].upper(),
        name=values["name"],
        sector=values["sector"],
        open=_parse_price("open", values["open"]),
        high=_parse_price("high", values["high"]),
        low=_parse_price("low", values["low"]),
        close=_parse_price("close", values["close"]),
        volume=_parse_volume(values["volume"]),
    )
    _check_price_range(row)
    return row


def _parse_date(text: str) -> date:
    # fromisoformat alone also accepts forms such as 20261217 and 2026-W51-4.
    if not DATE_PATTERN.fullmatch(text):
        raise InvalidRow(f"date must be YYYY-MM-DD, got {text!r}")
    try:
        return date.fromisoformat(text)
    except ValueError:
        raise InvalidRow(f"date does not exist: {text!r}") from None


def _parse_price(column: str, text: str) -> Decimal:
    if not PRICE_PATTERN.fullmatch(text) or Decimal(text) == 0:
        raise InvalidRow(
            f"{column} must be a positive price with at most 2 decimals, got {text!r}"
        )
    return Decimal(text)


def _parse_volume(text: str) -> int:
    if not VOLUME_PATTERN.fullmatch(text) or int(text) == 0:
        raise InvalidRow(f"volume must be a positive whole number, got {text!r}")
    return int(text)


def _check_price_range(row: PriceRow) -> None:
    if row.high < max(row.open, row.close, row.low):
        raise InvalidRow("high is below another price")
    if row.low > min(row.open, row.close):
        raise InvalidRow("low is above another price")
