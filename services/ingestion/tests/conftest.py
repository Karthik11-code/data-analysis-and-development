import os

# Must be set before app modules are imported: Settings() requires an API key.
os.environ.setdefault("API_KEY", "test-key")
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite://")

import pytest_asyncio  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app import models  # noqa: E402,F401
from app.db import Base, get_session  # noqa: E402
from app.main import app  # noqa: E402

API_KEY = "test-key"


@pytest_asyncio.fixture
async def client():
    """HTTP client wired to an in-memory SQLite database, so tests need no Postgres."""
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    maker = async_sessionmaker(engine, expire_on_commit=False)

    async def override_session():
        async with maker() as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
        headers={"X-API-Key": API_KEY},
    ) as c:
        yield c
    app.dependency_overrides.clear()
    await engine.dispose()


def make_reading(**overrides) -> dict:
    reading = {
        "vehicle_id": "VIN-0001",
        "engine_temp_c": 90.5,
        "battery_voltage": 12.6,
        "tire_pressure_psi": 32.0,
        "speed_kph": 65.0,
        "latitude": 19.9975,
        "longitude": 73.7898,
    }
    reading.update(overrides)
    return reading
