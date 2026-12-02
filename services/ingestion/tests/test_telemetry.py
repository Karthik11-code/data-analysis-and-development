from tests.conftest import make_reading


async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


async def test_ready_checks_database(client):
    resp = await client.get("/ready")
    assert resp.status_code == 200


async def test_ingest_batch_and_read_back_latest(client):
    batch = {
        "readings": [
            make_reading(timestamp="2026-01-01T10:00:00Z", speed_kph=40),
            make_reading(timestamp="2026-01-01T10:00:01Z", speed_kph=55),
        ]
    }
    resp = await client.post("/v1/telemetry", json=batch)
    assert resp.status_code == 202
    assert resp.json() == {"accepted": 2}

    latest = await client.get("/v1/vehicles/VIN-0001/latest")
    assert latest.status_code == 200
    assert latest.json()["speed_kph"] == 55


async def test_unknown_vehicle_returns_404(client):
    resp = await client.get("/v1/vehicles/VIN-9999/latest")
    assert resp.status_code == 404


async def test_list_vehicles_returns_latest_reading_with_pagination(client):
    batch = {
        "readings": [
            make_reading(timestamp="2026-01-01T10:00:00Z", speed_kph=40),
            make_reading(timestamp="2026-01-01T10:00:01Z", speed_kph=55),
            make_reading(
                vehicle_id="VIN-0002",
                timestamp="2026-01-01T10:00:02Z",
                speed_kph=72,
            ),
        ]
    }
    await client.post("/v1/telemetry", json=batch)

    first_page = await client.get("/v1/vehicles?limit=1&offset=0")
    second_page = await client.get("/v1/vehicles?limit=1&offset=1")

    assert first_page.status_code == 200
    assert first_page.json()["total"] == 2
    assert first_page.json()["items"][0]["vehicle_id"] == "VIN-0001"
    assert first_page.json()["items"][0]["speed_kph"] == 55
    assert second_page.json()["items"][0]["vehicle_id"] == "VIN-0002"
    assert second_page.json()["items"][0]["speed_kph"] == 72


async def test_vehicle_history_filters_and_paginates(client):
    batch = {
        "readings": [
            make_reading(timestamp="2026-01-01T10:00:00Z", speed_kph=40),
            make_reading(timestamp="2026-01-01T10:01:00Z", speed_kph=50),
            make_reading(timestamp="2026-01-01T10:02:00Z", speed_kph=60),
            make_reading(
                vehicle_id="VIN-0002",
                timestamp="2026-01-01T10:01:30Z",
                speed_kph=80,
            ),
        ]
    }
    await client.post("/v1/telemetry", json=batch)

    first_page = await client.get(
        "/v1/vehicles/VIN-0001/history",
        params={
            "since": "2026-01-01T10:01:00Z",
            "until": "2026-01-01T10:02:00Z",
            "limit": 1,
            "offset": 0,
        },
    )
    second_page = await client.get(
        "/v1/vehicles/VIN-0001/history",
        params={
            "since": "2026-01-01T10:01:00Z",
            "until": "2026-01-01T10:02:00Z",
            "limit": 1,
            "offset": 1,
        },
    )

    assert first_page.status_code == 200
    assert first_page.json()["total"] == 2
    assert first_page.json()["items"][0]["speed_kph"] == 60
    assert second_page.json()["items"][0]["speed_kph"] == 50


async def test_vehicle_history_rejects_inverted_time_range(client):
    response = await client.get(
        "/v1/vehicles/VIN-0001/history",
        params={
            "since": "2026-01-01T10:02:00Z",
            "until": "2026-01-01T10:01:00Z",
        },
    )

    assert response.status_code == 422


async def test_invalid_reading_returns_422(client):
    resp = await client.post("/v1/telemetry", json={"readings": [make_reading(engine_temp_c=999)]})
    assert resp.status_code == 422


async def test_empty_batch_returns_422(client):
    resp = await client.post("/v1/telemetry", json={"readings": []})
    assert resp.status_code == 422


async def test_missing_api_key_returns_401(client):
    resp = await client.post(
        "/v1/telemetry",
        json={"readings": [make_reading()]},
        headers={"X-API-Key": ""},
    )
    assert resp.status_code == 401


async def test_wrong_api_key_returns_401(client):
    resp = await client.get("/v1/vehicles/VIN-0001/latest", headers={"X-API-Key": "nope"})
    assert resp.status_code == 401
