"""排班 r2 的真实 MySQL 回归，造数仅进入本任务专用 QA schema。"""
import asyncio
from datetime import date, time
import os
from secrets import token_urlsafe
from uuid import uuid4

import httpx
import pytest
from sqlalchemy import func, select, text

from app.scheduling.config import scheduling_settings
from app.scheduling.models import Assignment, Record, Shift, Team, Version
from app.scheduling.schemas.records import PushRecord
from app.scheduling.services.async_records import SchedulingService
from app.user.models.user import User
from core.registrar import create_app
from core.security import hash_password
from database import async_engine, async_session_maker
from settings import settings


PUBLIC = "/integration/scheduling"
PRIVATE = "/scheduling"
DAY = date(2031, 3, 15)


def data(response, status=200):
    assert response.status_code == status, response.text
    result = response.json()
    assert result["code"] == status, result
    return result["data"]


async def qa_fixture():
    expected_uuid = os.environ.get("SCHEDULING_QA_DB_UUID")
    if not expected_uuid:
        pytest.skip("requires the Scheduling r2 QA schema and its server UUID")
    assert (settings.MYSQL_HOST, settings.MYSQL_PORT, settings.MYSQL_DATABASE, settings.MYSQL_USER) == (
        "127.0.0.1", 13317, "scheduling_r2_qa", "scheduling_r2_qa"
    )
    assert not settings.TESTING
    async with async_session_maker() as session:
        assert (await session.execute(text("SELECT @@server_uuid, DATABASE(), CURRENT_USER()"))).one() == (
            expected_uuid, "scheduling_r2_qa", "scheduling_r2_qa@%"
        )
        version = await session.scalar(select(Version).where(Version.version_code == "r2-qa"))
        if version is None:
            version = Version(version_code="r2-qa", name="QA", effective_from=date(2031, 3, 1), shifts=[
                Shift(shift_code="day", shift_name="白班", start_time=time(8), end_time=time(20),
                      end_day_offset=0, enabled=True, sort_order=1),
                Shift(shift_code="night", shift_name="夜班", start_time=time(20), end_time=time(8),
                      end_day_offset=1, enabled=True, sort_order=2),
            ])
            session.add(version)
        suffix = uuid4().hex[:12]
        team = Team(team_name="QA-" + suffix, members=4, phone="000-0000", status="active")
        session.add(team)
        password = token_urlsafe(32)
        accounts = {role: {"username": role + "-" + suffix, "password": password} for role in ("admin", "operator")}
        for role, account in accounts.items():
            session.add(User(username=account["username"], password=hash_password(password), name=role, role=role))
        await session.commit()
        return version.id, team.id, accounts, suffix


async def record_counts():
    async with async_session_maker() as session:
        return (
            await session.scalar(select(func.count()).select_from(Record)),
            await session.scalar(select(func.count()).select_from(Assignment)),
        )


@pytest.mark.asyncio
async def test_r2_public_scheduling_mysql(monkeypatch):
    version, team, accounts, suffix = await qa_fixture()
    monkeypatch.setattr(scheduling_settings, "SCHEDULING_ADOPTED", True)
    app = create_app()
    try:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://qa.invalid/api/v1", trust_env=False,
        ) as client:
            await exercise_routes(client, version, team, accounts, suffix, monkeypatch)
    finally:
        await async_engine.dispose()


async def exercise_routes(client, version, team, accounts, suffix, monkeypatch):
    public_records = PUBLIC + "/records"
    public_teams = PUBLIC + "/teams"
    reference = "r2-" + suffix
    request = {
        "date": DAY.isoformat(), "versionId": version, "externalRef": reference,
        "shifts": [
            {"shiftCode": "day", "teamId": team, "items": {"workContent": "白班巡检"}},
            {"shiftCode": "night", "teamId": team, "items": {"workContent": "夜班巡检"}},
        ],
    }
    auth = {}
    for role, account in accounts.items():
        credentials = data(await client.post("/auth/login", json=account))
        auth[role] = {"Authorization": "Bearer " + credentials["accessToken"]}
    assert (await client.get(PRIVATE + "/records")).status_code == 401
    assert (await client.get(PRIVATE + "/versions", headers=auth["operator"])).status_code == 403
    assert (await client.post(PRIVATE + "/records", headers=auth["operator"], json={})).status_code == 403
    assert data(await client.get(PRIVATE + "/records", headers=auth["operator"]))["canWrite"] is False

    # Seed historical ownership in the QA schema only, including an existing shared reference.
    async with async_session_maker() as session:
        fixture = SchedulingService(session)
        old_foreign = await fixture.create(PushRecord.model_validate(request), source="fixture.machine", reference=reference)
        prior_ref = "old-integration-" + suffix
        prior_request = {**request, "externalRef": prior_ref}
        old_shared = await fixture.create(PushRecord.model_validate(prior_request), source="integration", reference=prior_ref)
        session.add(Record(schedule_date=DAY, source="legacy", legacy_shift_id=old_foreign.id, shifts=[]))
        await session.commit()

    before = await record_counts()
    replies = await asyncio.gather(*(client.post(public_records, json=request) for _ in range(6)))
    assert all("authorization" not in reply.request.headers and "cookie" not in reply.request.headers for reply in replies)
    created = [data(reply) for reply in replies]
    identifiers = {row["id"] for row in created}
    assert len(identifiers) == 1 and sum(row["created"] for row in created) == 1
    (identifier,) = identifiers
    assert identifier != old_foreign.id
    assert all(row["date"] == DAY.isoformat() and row["source"] == "integration" for row in created)
    assert await record_counts() == (before[0] + 1, before[1] + 2)
    assert data(await client.get(f"{public_records}/{old_foreign.id}"))["source"] == "fixture.machine"
    assert data(await client.get(public_records, params={"source": "legacy"}))["total"] >= 1
    prior = data(await client.post(public_records, json=prior_request))
    assert prior["id"] == old_shared.id and prior["created"] is False

    detail = data(await client.get(f"{public_records}/{identifier}"))
    assert detail["source"] == "integration" and detail["externalRef"] == reference
    assert {"createdBy", "updatedBy", "createdAt", "updatedAt", "legacyShiftId"}.isdisjoint(detail)
    day_shift, night_shift = detail["shifts"]
    assert day_shift["items"]["workContent"] == "白班巡检"
    assert night_shift["items"]["workContent"] == "夜班巡检"
    assert night_shift["endsAt"] == "2031-03-16T08:00:00+08:00"
    page = data(await client.get(public_records, params={"startDate": DAY.isoformat(), "source": "integration"}))
    assert "canWrite" not in page and any(row["id"] == identifier for row in page["items"])
    config = data(await client.get(PUBLIC + "/effective-config", params={"date": DAY.isoformat()}))
    assert config["version"]["id"] == version
    teams = data(await client.get(public_teams))
    assert any(row["id"] == team for row in teams) and all("phone" not in row for row in teams)
    assert data(await client.get(f"{PRIVATE}/teams/{team}", headers=auth["admin"]))["phone"] == "000-0000"
    for instant, expected in (("02:30:00", True), ("08:00:00", False)):
        matches = data(await client.get(PUBLIC + "/current-shift", params={
            "at": f"2031-03-16T{instant}+08:00",
        }))["matches"]
        assert (identifier in {row["recordId"] for row in matches}) is expected

    before_failure = await record_counts()
    changed = await client.post(public_records, json={**request, "remark": "changed"})
    assert changed.status_code == 409 and changed.json()["errorCode"] == "scheduling.replay_conflict"
    invalid = await client.post(public_records, json={
        **request, "externalRef": "atomic-" + suffix,
        "shifts": [request["shifts"][0], {"shiftCode": "night", "teamId": 2147483647}],
    })
    assert invalid.status_code == 422 and invalid.json()["errorCode"] == "scheduling.invalid"
    forged = await client.post(public_records, json={**request, "source": "fixture.machine"})
    assert forged.status_code == 422 and forged.json()["detail"][0]["loc"] == ["body", "source"]
    assert await record_counts() == before_failure

    fabricated_identity = {
        "Authorization": "Bearer former-token", "Cookie": "session=unrelated",
        "X-API-Key": "unrelated", "X-Source": "fixture.machine",
    }
    spoof = data(await client.post(public_records, headers=fabricated_identity, json={
        **request, "externalRef": "ignored-" + suffix,
    }))
    assert spoof["source"] == "integration" and spoof["created"]
    data(await client.patch(f"{PRIVATE}/teams/{team}/status", headers=auth["admin"], json={"status": "inactive"}))
    replay = data(await client.post(public_records, headers=fabricated_identity, json=request))
    assert replay["id"] == identifier and replay["created"] is False
    rejected = await client.post(public_records, json={**request, "externalRef": "disabled-" + suffix})
    assert rejected.status_code == 422 and rejected.json()["errorCode"] == "scheduling.invalid"

    monkeypatch.setattr(scheduling_settings, "SCHEDULING_ADOPTED", False)
    assert (await client.get(public_teams)).json()["errorCode"] == "scheduling.not_adopted"
    stopped = await client.post(public_records, json=request)
    assert stopped.status_code == 503 and stopped.json()["errorCode"] == "scheduling.not_adopted"
