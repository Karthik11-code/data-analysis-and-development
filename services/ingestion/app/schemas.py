from datetime import datetime, timedelta, timezone

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_FUTURE_SKEW = timedelta(minutes=5)


class TelemetryReading(BaseModel):
    """One sensor snapshot from one vehicle. Ranges reject physically impossible values."""

    vehicle_id: str = Field(pattern=r"^[A-Z0-9-]{3,32}$", examples=["VIN-0001"])
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    engine_temp_c: float = Field(ge=-40, le=200)
    battery_voltage: float = Field(ge=0, le=20)
    tire_pressure_psi: float = Field(ge=0, le=80)
    speed_kph: float = Field(ge=0, le=400)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    @field_validator("timestamp")
    @classmethod
    def normalise_timestamp(cls, value: datetime) -> datetime:
        if value.tzinfo is None:  # treat naive timestamps as UTC
            value = value.replace(tzinfo=timezone.utc)
        value = value.astimezone(timezone.utc)
        if value > datetime.now(timezone.utc) + MAX_FUTURE_SKEW:
            raise ValueError("timestamp is in the future")
        return value


class TelemetryBatch(BaseModel):
    readings: list[TelemetryReading] = Field(min_length=1, max_length=500)


class IngestResponse(BaseModel):
    accepted: int


class TelemetryOut(TelemetryReading):
    model_config = ConfigDict(from_attributes=True)

    id: int


class TelemetryPage(BaseModel):
    items: list[TelemetryOut]
    total: int = Field(ge=0)
    limit: int = Field(ge=1, le=500)
    offset: int = Field(ge=0)
