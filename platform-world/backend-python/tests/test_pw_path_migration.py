"""核对 PW 布局下配置读取范围以及冻结布局兼容性。"""

from pathlib import Path

import pytest

from app.equipment_observation import profile as observation
from app.plc_facts import consumption_config, v2_config
from app.task import eligibility
from common.project_paths import frontend_root, repository_root


pytestmark = pytest.mark.no_db


def test_workspace_paths(tmp_path):
    backend = tmp_path / "platform-world/backend-python"
    assert repository_root(backend) == tmp_path
    assert frontend_root(backend) == tmp_path / "platform-world/frontend-javascript"
    for name in ("backend", "isolated-profile", "app"):
        assert repository_root(tmp_path / name) == tmp_path
        assert frontend_root(tmp_path / name) == tmp_path / "frontend-js"


@pytest.mark.parametrize(
    ("module", "env_name", "load", "exception"),
    [
        (observation, "OBSERVATION_PROFILE_FILE", observation.get_profile, observation.ObservationError),
        (eligibility, "TASK_INTEGRATION_PROFILE_FILE", eligibility.get_project_profile, eligibility.TaskError),
        (consumption_config, "ACQ_CONSUMPTION_CREDENTIALS_FILE", consumption_config.get_grants, consumption_config.ConsumerError),
        (v2_config, "PLC_FACTS_V2_PROFILE_FILE", v2_config.get_profile, v2_config.V2Error),
    ],
)
def test_profile_loaders_reject_files_and_symlink_targets_in_other_world(
    module, env_name, load, exception, tmp_path, monkeypatch
):
    workspace = tmp_path / "workspace"
    nested = workspace / "automation-world/private.json"
    nested.parent.mkdir(parents=True)
    outside = tmp_path / "outside.json"
    for path in (nested, outside):
        path.write_text("{}", encoding="utf-8")
        path.chmod(0o600)
    alias = tmp_path / "outside-link.json"
    alias.symlink_to(nested)
    monkeypatch.setattr(module, "__file__", str(workspace / "platform-world/backend-python/app/owner/module.py"))
    monkeypatch.setenv("OBSERVATION_ENABLED", "true")
    monkeypatch.setenv("PLC_FACTS_V2_ENABLED", "true")
    reads = []
    read_text = Path.read_text

    def record_read(path, *args, **kwargs):
        if path in (nested, outside):
            reads.append(path)
        return read_text(path, *args, **kwargs)

    monkeypatch.setattr(Path, "read_text", record_read)
    try:
        for path in (nested, alias):
            load.cache_clear()
            monkeypatch.setenv(env_name, str(path))
            with pytest.raises(exception):
                load()
        assert reads == []
        load.cache_clear()
        monkeypatch.setenv(env_name, str(outside))
        with pytest.raises(exception):
            load()
        assert reads == [outside]
    finally:
        load.cache_clear()


def test_inline_target_and_scopes_do_not_need_host_paths(monkeypatch):
    import json
    target = {"alias": "site", "serverUuid": "00000000-0000-4000-8000-000000000001",
              "schema": "pw_ics", "schemaRevision": "e4122104c101"}
    scopes = dict(devices=[], producers=[], readScopes={"operator": []}, historyRules=[], groupSettings=[])
    for name in ["PLC_FACTS_V2", "OBSERVATION"]:
        monkeypatch.setenv(name + "_ENABLED", "true")
        monkeypatch.setenv(name + "_PROFILE_FILE", "")
    monkeypatch.setenv("PW_TARGET_JSON", json.dumps(target))
    monkeypatch.setenv("OBSERVATION_SCOPES_JSON", json.dumps(scopes))
    for loader in [v2_config.get_profile, observation.get_profile]:
        loader.cache_clear()
    try:
        assert v2_config.get_profile() == {"target": target}
        target.pop("alias")
        assert observation.get_profile() == observation.parse_profile(dict(scopes, target=target))
        observation.get_profile.cache_clear()
        monkeypatch.setenv("OBSERVATION_SCOPES_JSON", json.dumps(dict(scopes, target={})))
        with pytest.raises(observation.ObservationError):
            observation.get_profile()
    finally:
        v2_config.get_profile.cache_clear()
        observation.get_profile.cache_clear()


@pytest.fixture
def local_display(monkeypatch):
    import json

    scopes = dict(devices=[dict(equipmentId="line", nameZh="线", nameEn="Line", staleAfterSeconds=60,
                               futureToleranceSeconds=10)], readScopes={"operator": ["line"]},
                  meters=[dict(meterId="meter", nameZh="表", nameEn="Meter")],
                  meterReadScopes={"operator": ["meter"]}, producers=[], historyRules=[], groupSettings=[])
    for name in ("PLC_FACTS_V2", "OBSERVATION"):
        monkeypatch.setenv(name + "_ENABLED", "true")
        monkeypatch.setenv(name + "_PROFILE_FILE", "")
    monkeypatch.setenv("PW_TARGET_JSON", "")
    monkeypatch.setenv("OBSERVATION_SCOPES_JSON", json.dumps(scopes))
    observation.get_profile.cache_clear()
    v2_config.get_profile.cache_clear()
    yield scopes
    observation.get_profile.cache_clear()
    v2_config.get_profile.cache_clear()


def test_local_display_entry(monkeypatch):
    import asyncio
    import sys
    from types import SimpleNamespace
    from unittest.mock import AsyncMock, Mock
    import run

    for key, value in dict(BACKEND_HOST="127.0.0.1", TESTING=False, MYSQL_ENABLED=True,
                           PRIMARY_DATABASE="mysql").items():
        monkeypatch.setattr(run.settings, key, value)
    main = SimpleNamespace(app=AsyncMock())
    monkeypatch.setitem(sys.modules, "main", main)
    start = Mock()
    monkeypatch.setattr(run.uvicorn, "run", start)
    run.main()
    assert start.call_args.args == ("run:development_app",) and start.call_args.kwargs["factory"]
    scope = {"type": "http"}
    asyncio.run(run.development_app()(scope, None, None))
    assert scope["state"] == {"local_mysql_schema": run.settings.MYSQL_DATABASE}
    main.app.assert_awaited_once()
    for key, value in dict(BACKEND_HOST="0.0.0.0", TESTING=True, PRIMARY_DATABASE="sqlite").items():
        with monkeypatch.context() as patch:
            patch.setattr(run.settings, key, value)
            assert run.development_app() is main.app
    monkeypatch.setattr(run, "__file__", "/app/run.py")
    assert not run.local_mysql()


def test_local_display_then_strict_ingest(local_display, monkeypatch):
    import asyncio
    from datetime import datetime
    import json
    from types import SimpleNamespace
    from unittest.mock import AsyncMock, Mock
    from starlette.requests import Request
    from app.equipment_observation.api import routes
    from app.equipment_observation.services import energy_registered_ingest, guard, registered_ingest, write_sources
    from app.plc_facts.api import v2
    from app.plc_facts.crud import sync_v2_maintenance as maintenance

    schema = "pw_ics"
    uuid = "00000000-0000-4000-8000-000000000001"
    request = Request({"type": "http", "state": {"local_mysql_schema": schema}})
    user = SimpleNamespace(role="operator")
    db = Mock(execute=AsyncMock(), rollback=AsyncMock())
    db.get_bind.return_value.dialect.name = "mysql"
    row = Mock()
    row.one.return_value = uuid, schema
    row.scalars.return_value = []
    db.execute.return_value = row
    monkeypatch.setattr(write_sources, "visible_sources", AsyncMock(return_value=[]))
    for endpoint in (routes.monitor_options, routes.equipment_options):
        assert asyncio.run(endpoint(request, False, user, db))["data"][0]["equipmentId"] == "line"
        assert asyncio.run(endpoint(request, False, SimpleNamespace(role="other"), db))["data"] == []
    db.execute.assert_not_called()
    assert asyncio.run(routes.energy_options(request, user, db))["data"][0]["meterId"] == "meter"
    row.one.return_value = uuid, "other"
    with pytest.raises(guard.EvidenceUnavailable):
        asyncio.run(routes.energy_options(request, user, db))

    sync = Mock()
    sync.get_bind.return_value.dialect.name = "mysql"
    now = datetime(2026, 1, 1)
    sync.execute.return_value.one.return_value = uuid, schema, "8.4.6", now, 28800
    layout = Mock()
    monkeypatch.setattr(maintenance, "check_layout", layout)
    target = v2.read_profile(request, "options")["target"]
    assert maintenance.read_target_now(sync, target, "options") == now
    layout.assert_called_once_with(sync, read=maintenance._READS["options"])
    for check in (maintenance.target_now, maintenance.runtime_target_now):
        with pytest.raises(v2_config.V2Error):
            check(sync, target)
    sync.execute.return_value.one.return_value = uuid, "other", "8.4.6", now, 28800
    with pytest.raises(v2_config.V2Error):
        maintenance.read_target_now(sync, target, "options")

    with pytest.raises(observation.ObservationError):
        routes.browse_profile(Request({"type": "http"}))
    with pytest.raises(observation.ObservationError):
        routes.energy_profile()
    with pytest.raises(v2_config.V2Error):
        v2.get_profile()
    document = dict(sourceKey="SMA.1", target="history", taskNo="job", observedAt="2026-11-20T03:04:05.123456Z",
                    items={"area": {"number": 0}})
    with pytest.raises(observation.ObservationError):
        asyncio.run(registered_ingest.submit(db, routes.browse_profile(request), document))

    monkeypatch.setenv("PW_TARGET_JSON", json.dumps(dict(serverUuid=uuid, schema=schema)))
    with pytest.raises(v2_config.V2Error):
        v2_config.load_profile(v2_config.V2Settings())
    energy = dict(sourceKey="SMA.1", target="energy", observedAt=document["observedAt"],
                  items={"area": {"meter": {"values": {"power": 1}}}})
    source = AsyncMock(return_value=None)
    monkeypatch.setattr(write_sources, "source_row", source)
    monkeypatch.setattr(energy_registered_ingest.energy_write_sources, "source_row", source)
    for actual in ((uuid, "other"), (uuid[:-1] + "2", schema)):
        row.one.return_value = actual
        sync.execute.return_value.one.return_value = (*actual, "8.4.6", now, 28800)
        with pytest.raises(v2_config.V2Error):
            maintenance.runtime_target_now(sync, v2.get_profile()["target"])
        with pytest.raises(guard.EvidenceUnavailable):
            asyncio.run(energy_registered_ingest.submit(db, routes.energy_profile(), energy, group_first=True))
        with pytest.raises(observation.ObservationError, match="not_ready"):
            asyncio.run(registered_ingest.submit(db, observation.get_profile(), document))
    source.assert_not_called()
    row.one.return_value = uuid, schema
    with pytest.raises(observation.ObservationError, match="source_not_enabled"):
        asyncio.run(registered_ingest.submit(db, observation.get_profile(), document))
    source.assert_awaited_once()
    with pytest.raises(observation.ObservationError, match="source_not_enabled"):
        asyncio.run(energy_registered_ingest.submit(db, routes.energy_profile(), energy, group_first=True))
    sync.execute.return_value.one.return_value = uuid, schema, "8.4.6", now, 28800
    assert maintenance.runtime_target_now(sync, v2.get_profile()["target"]) == now
    layout.assert_called_with(sync)
    db.add.assert_not_called()


def test_explicit_binding_precedence(local_display, monkeypatch, tmp_path):
    import json

    target = dict(alias="site", serverUuid="00000000-0000-4000-8000-000000000001",
                  schema="pw_ics", schemaRevision="e4122104c101")
    for module, name, error in ((observation, "OBSERVATION", observation.ObservationError),
                                (v2_config, "PLC_FACTS_V2", v2_config.V2Error)):
        monkeypatch.setattr(module, "__file__", str(tmp_path / "workspace/backend/app/module/profile.py"))
        monkeypatch.setenv("PW_TARGET_JSON", "")
        monkeypatch.setenv(name + "_ENABLED", "false")
        with pytest.raises(error):
            module.display_profile("pw_ics")
        monkeypatch.setenv(name + "_ENABLED", "true")
        for value in (" ", "{}", '{"schema":"a","schema":"b"}', json.dumps(dict(target, schema="wrong"))):
            monkeypatch.setenv("PW_TARGET_JSON", value)
            with pytest.raises(error):
                module.display_profile("pw_ics")
        path = tmp_path / (name + ".json")
        monkeypatch.setenv(name + "_PROFILE_FILE", str(path))
        monkeypatch.setenv("PW_TARGET_JSON", json.dumps(target))
        with pytest.raises(error):
            module.display_profile("pw_ics")
        path.write_text("{}")
        with pytest.raises(error):
            module.display_profile("pw_ics")
        path.write_text(json.dumps(dict(local_display, target=target) if module is observation else {"target": target}))
        path.chmod(0o600)
        monkeypatch.setenv("PW_TARGET_JSON", "broken")
        assert module.display_profile("pw_ics")["target"] == target
    monkeypatch.setenv("OBSERVATION_PROFILE_FILE", "")
    monkeypatch.setenv("PW_TARGET_JSON", "")
    monkeypatch.setenv("OBSERVATION_SCOPES_JSON", "")
    with pytest.raises(observation.ObservationError):
        observation.display_profile("pw_ics")
