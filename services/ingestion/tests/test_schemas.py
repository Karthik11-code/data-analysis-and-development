from datetime import datetime, timedelta, timezone

import pytest
from pydantic import ValidationError

from app.schemas import TelemetryReading
from tests.conftest import make_reading


def test_valid_reading_defaults_timestamp_to_utc_now():
    reading = TelemetryReading(**make_reading())
    assert reading.timestamp.tzinfo is not None


def test_naive_timestamp_is_treated_as_utc():
    naive = datetime(2026, 1, 1, 12, 0, 0)
    reading = TelemetryReading(**make_reading(timestamp=naive))
    assert reading.timestamp == naive.replace(tzinfo=timezone.utc)


def test_future_timestamp_rejected():
    future = datetime.now(timezone.utc) + timedelta(hours=1)
    with pytest.raises(ValidationError):
        TelemetryReading(**make_reading(timestamp=future))


@pytest.mark.parametrize(
    "field,value",
    [
        ("engine_temp_c", 500),
        ("battery_voltage", -1),
        ("tire_pressure_psi", 200),
        ("speed_kph", -5),
        ("latitude", 91),
        ("longitude", -181),
        ("vehicle_id", "bad id!"),
    ],
)
def test_out_of_range_values_rejected(field, value):
    with pytest.raises(ValidationError):
        TelemetryReading(**make_reading(**{field: value}))
