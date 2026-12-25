"""Usage: DATABASE_URL=... python -m brief_importer path/to/prices.csv"""

import csv
import logging
import os
import sys

import psycopg

from .reader import read_prices
from .store import save_prices

log = logging.getLogger("importer")


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    database_url = os.environ.get("DATABASE_URL")
    if len(sys.argv) != 2 or not database_url:
        log.error(__doc__)
        return 2

    path = sys.argv[1]
    try:
        with open(path, encoding="utf-8-sig", newline="") as file:
            result = read_prices(file)
    except (OSError, ValueError, csv.Error) as error:
        log.error("Cannot read %s: %s", path, error)
        return 1

    for skipped in result.skipped:
        log.warning("Skipped line %d: %s", skipped.line, skipped.reason)
    if not result.rows:
        log.error("No valid rows found; nothing imported")
        return 1

    try:
        changed = save_prices(database_url, result.rows)
    except psycopg.Error as error:
        log.error("Database error, nothing imported: %s", error)
        return 1
    log.info(
        "Import finished: %d valid rows, %d added or changed, %d skipped",
        len(result.rows), changed, len(result.skipped),
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
