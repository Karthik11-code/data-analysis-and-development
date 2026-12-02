from contextlib import asynccontextmanager

from fastapi import FastAPI

from app import models  # noqa: F401  (registers tables on Base.metadata)
from app.db import engine, init_db
from app.routers import health, telemetry


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    yield
    await engine.dispose()


app = FastAPI(title="Telemetry Ingestion Service", version="0.1.0", lifespan=lifespan)
app.include_router(health.router)
app.include_router(telemetry.router)
