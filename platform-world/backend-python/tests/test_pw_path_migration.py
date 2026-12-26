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
