from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, insert, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.models import TelemetryRecord
from app.schemas import IngestResponse, TelemetryBatch, TelemetryOut, TelemetryPage
from app.security import require_api_key

router = APIRouter(prefix="/v1", tags=["telemetry"], dependencies=[Depends(require_api_key)])


@router.post("/telemetry", response_model=IngestResponse, status_code=status.HTTP_202_ACCEPTED)
async def ingest(batch: TelemetryBatch, session: AsyncSession = Depends(get_session)):
    """Validate and store a batch of readings in a single bulk INSERT."""
    rows = [reading.model_dump() for reading in batch.readings]
    await session.execute(insert(TelemetryRecord), rows)
    await session.commit()
    return IngestResponse(accepted=len(rows))


@router.get("/vehicles", response_model=TelemetryPage, summary="List vehicles by latest reading")
async def list_vehicles(
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
):
    """Return one latest telemetry reading per vehicle, ordered by vehicle ID."""
    latest_ids = (
        select(
            TelemetryRecord.id.label("id"),
            func.row_number()
            .over(
                partition_by=TelemetryRecord.vehicle_id,
                order_by=(TelemetryRecord.timestamp.desc(), TelemetryRecord.id.desc()),
            )
            .label("position"),
        )
        .subquery()
    )
    total = await session.scalar(
        select(func.count(func.distinct(TelemetryRecord.vehicle_id)))
    )
    result = await session.scalars(
        select(TelemetryRecord)
        .join(latest_ids, latest_ids.c.id == TelemetryRecord.id)
        .where(latest_ids.c.position == 1)
        .order_by(TelemetryRecord.vehicle_id.asc())
        .limit(limit)
        .offset(offset)
    )
    return TelemetryPage(items=list(result), total=total or 0, limit=limit, offset=offset)


@router.get(
    "/vehicles/{vehicle_id}/history",
    response_model=TelemetryPage,
    summary="Read a vehicle's telemetry history",
)
async def vehicle_history(
    vehicle_id: str,
    since: datetime | None = None,
    until: datetime | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
):
    """Return a time-bounded, newest-first page of readings for one vehicle."""
    if since is not None and until is not None and since > until:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "since must be earlier than or equal to until",
        )

    filters = [TelemetryRecord.vehicle_id == vehicle_id]
    if since is not None:
        filters.append(TelemetryRecord.timestamp >= since)
    if until is not None:
        filters.append(TelemetryRecord.timestamp <= until)

    total = await session.scalar(
        select(func.count()).select_from(TelemetryRecord).where(*filters)
    )
    result = await session.scalars(
        select(TelemetryRecord)
        .where(*filters)
        .order_by(TelemetryRecord.timestamp.desc(), TelemetryRecord.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return TelemetryPage(items=list(result), total=total or 0, limit=limit, offset=offset)


@router.get("/vehicles/{vehicle_id}/latest", response_model=TelemetryOut)
async def latest_reading(vehicle_id: str, session: AsyncSession = Depends(get_session)):
    result = await session.execute(
        select(TelemetryRecord)
        .where(TelemetryRecord.vehicle_id == vehicle_id)
        .order_by(TelemetryRecord.timestamp.desc(), TelemetryRecord.id.desc())
        .limit(1)
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No readings for this vehicle")
    return record
