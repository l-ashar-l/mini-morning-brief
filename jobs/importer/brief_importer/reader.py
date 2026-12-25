"""Reads the CSV and splits it into rows to import and rows to skip."""

import csv
from collections.abc import Iterable
from dataclasses import dataclass, field

from .validation import COLUMNS, InvalidRow, PriceRow, parse_row


@dataclass(frozen=True)
class SkippedRow:
    line: int
    reason: str


@dataclass
class ReadResult:
    rows: list[PriceRow] = field(default_factory=list)
    skipped: list[SkippedRow] = field(default_factory=list)


def read_prices(lines: Iterable[str]) -> ReadResult:
    reader = csv.DictReader(lines)
    missing = [column for column in COLUMNS if column not in (reader.fieldnames or [])]
    if missing:
        raise ValueError(f"CSV is missing columns: {', '.join(missing)}")

    result = ReadResult()
    first_seen: dict[tuple, tuple[int, PriceRow]] = {}

    for raw in reader:
        line = reader.line_num
        try:
            row = parse_row(raw)
        except InvalidRow as error:
            result.skipped.append(SkippedRow(line, f"invalid: {error}"))
            continue

        # Only valid rows claim a key, so a bad row can never displace a good one.
        key = (row.symbol, row.trade_date)
        if key in first_seen:
            first_line, first_row = first_seen[key]
            kind = "duplicate" if row == first_row else "conflicting duplicate"
            result.skipped.append(SkippedRow(line, f"{kind} of line {first_line}"))
            continue

        first_seen[key] = (line, row)
        result.rows.append(row)

    return result
