"""Runs the import against a real, temporary database built from the migrations."""

import os
from dataclasses import replace
from decimal import Decimal
from pathlib import Path

import psycopg
import pytest

from brief_importer.__main__ import main
from brief_importer.reader import read_prices
from brief_importer.store import save_prices

ROOT = Path(__file__).resolve().parents[3]
SAMPLE = ROOT / "data" / "sample-prices.csv"
TEST_DATABASE = "morning_brief_importer_test"
ADMIN_URL = os.environ.get(
    "TEST_ADMIN_DATABASE_URL",
    "postgres://brief:brief_local_only@localhost:5433/morning_brief",
)


@pytest.fixture
def database_url():
    drop = f"DROP DATABASE IF EXISTS {TEST_DATABASE} WITH (FORCE)"
    with psycopg.connect(ADMIN_URL, autocommit=True) as admin:
        admin.execute(drop)
        admin.execute(f"CREATE DATABASE {TEST_DATABASE}")
        url = psycopg.conninfo.make_conninfo(ADMIN_URL, dbname=TEST_DATABASE)
        with psycopg.connect(url) as connection:
            for migration in sorted((ROOT / "db" / "migrations").glob("*.sql")):
                connection.execute(migration.read_text().split("-- Down Migration")[0])
        yield url
        admin.execute(drop)


@pytest.fixture
def sample_rows():
    with open(SAMPLE, encoding="utf-8", newline="") as file:
        return read_prices(file).rows


def query(url, sql):
    with psycopg.connect(url) as connection:
        return connection.execute(sql).fetchall()


def test_importing_twice_adds_nothing_the_second_time(database_url, sample_rows):
    assert save_prices(database_url, sample_rows) == 441
    assert save_prices(database_url, sample_rows) == 0
    assert query(database_url, "SELECT count(*) FROM daily_prices") == [(441,)]


def test_corrected_price_updates_the_existing_row(database_url, sample_rows):
    save_prices(database_url, sample_rows)
    row = sample_rows[0]
    corrected = replace(row, close=row.low)
    assert corrected.close != row.close
    assert save_prices(database_url, [corrected]) == 1
    assert query(database_url, "SELECT count(*) FROM daily_prices") == [(441,)]


def test_failure_part_way_saves_nothing(database_url, sample_rows):
    broken = replace(sample_rows[-1], close=Decimal("-1"))
    with pytest.raises(psycopg.errors.CheckViolation):
        save_prices(database_url, [*sample_rows[:-1], broken])
    assert query(database_url, "SELECT count(*) FROM instruments") == [(0,)]
    assert query(database_url, "SELECT count(*) FROM daily_prices") == [(0,)]


@pytest.mark.parametrize("content", [None, b"wrong,header\n", b"date,symbol\n\xff\n"])
def test_unreadable_file_is_reported_without_a_crash(content, tmp_path, monkeypatch, caplog):
    path = tmp_path / "prices.csv"
    if content is not None:
        path.write_bytes(content)
    monkeypatch.setenv("DATABASE_URL", "postgres://unused")
    monkeypatch.setattr("sys.argv", ["brief_importer", str(path)])
    assert main() == 1
    assert "Cannot read" in caplog.text
