import pytest

from brief_importer.reader import read_prices

HEADER = "date,symbol,name,sector,open,high,low,close,volume"
GOOD = "2026-12-17,ALPHAENG,Alpha Engineering Ltd,Capital Goods,100,110,95,105.50,1000"


def read(*rows):
    return read_prices([HEADER, *rows])


def changed(**overrides):
    values = dict(zip(HEADER.split(","), GOOD.split(",")))
    return ",".join({**values, **overrides}.values())


def test_reads_a_valid_row():
    result = read(GOOD)
    assert result.skipped == []
    assert str(result.rows[0].close) == "105.50"
    assert result.rows[0].volume == 1000


@pytest.mark.parametrize(
    ("overrides", "reason"),
    [
        ({"volume": ""}, "missing volume"),
        ({"volume": "0"}, "volume must be"),
        ({"volume": "10.5"}, "volume must be"),
        ({"date": "2026-13-01"}, "date does not exist"),
        ({"date": "20261217"}, "date must be YYYY-MM-DD"),
        ({"close": "-5"}, "close must be a positive price"),
        ({"close": "0"}, "close must be a positive price"),
        ({"close": "NaN"}, "close must be a positive price"),
        ({"close": "105.505"}, "at most 2 decimals"),
        ({"high": "104"}, "high is below"),
        ({"low": "101"}, "low is above"),
    ],
)
def test_skips_invalid_rows_with_a_reason(overrides, reason):
    result = read(changed(**overrides))
    assert result.rows == []
    assert result.skipped[0].line == 2
    assert reason in result.skipped[0].reason


def test_exact_duplicate_is_kept_once():
    result = read(GOOD, GOOD)
    assert len(result.rows) == 1
    assert result.skipped[0].reason == "duplicate of line 2"


def test_conflicting_duplicate_keeps_the_first_row():
    result = read(GOOD, changed(close="106"))
    assert str(result.rows[0].close) == "105.50"
    assert result.skipped[0].reason == "conflicting duplicate of line 2"


@pytest.mark.parametrize("bad_first", [True, False])
def test_invalid_row_never_displaces_a_valid_row_with_the_same_key(bad_first):
    bad = changed(close="-5")
    result = read(bad, GOOD) if bad_first else read(GOOD, bad)
    assert [str(row.close) for row in result.rows] == ["105.50"]


def test_rejects_a_file_with_missing_columns():
    with pytest.raises(ValueError, match="volume"):
        read_prices(["date,symbol,name,sector,open,high,low,close"])
