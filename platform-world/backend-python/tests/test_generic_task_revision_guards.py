"""ARCH-TASK-001 r3 的受保护目标探针回归，只使用内存替身和合成配置。"""
from datetime import datetime
from types import SimpleNamespace
import json

import pytest

from app.equipment_observation import profile as observation
from app.equipment_observation.domain import ObservationError
from app.plc_facts import v2_config
from app.plc_facts.crud import sync_v2_maintenance
from app.plc_facts.v2_domain import V2Error

pytestmark = pytest.mark.no_db
PREDECESSOR = '9d1f3a5c7e20'
TASK_SUCCESSOR = 'ae20b4d6f831'
RETIREMENT = 'c9e1a3b5d720'
ACQUISITION = 'da6c32f8a701'
RECEIPT_SEPARATION = 'd8f2a4c6b915'
SUCCESSOR = 'e9f3b5d7c021'
UUID = '00000000-0000-4000-8000-000000000001'
NOW = datetime(2026, 11, 18, 12, 0)


def target(revision):
    return {'serverUuid': UUID, 'schema': 'fixture_schema', 'schemaRevision': revision}


class Result:
    def __init__(self, value):
        self.value = value

    def scalars(self):
        return iter(self.value)

    def one(self):
        return self.value

    def all(self):
        return self.value


class SyncProbe:
    def __init__(self, revisions, *, driver='mysql', uuid=UUID, schema='fixture_schema', version='8.4.6', clock=28800):
        self.dialect = SimpleNamespace(name=driver)
        self.revisions = revisions
        self.row = (uuid, schema, version, NOW, clock)

    def get_bind(self):
        return self

    def connection(self):
        return self

    def execute(self, statement):
        sql = str(statement)
        if 'alembic_version' in sql:
            assert 'FOR SHARE' in sql
            return Result(self.revisions)
        assert '@@server_uuid' in sql and 'UTC_TIMESTAMP' in sql
        return Result(self.row)


@pytest.mark.parametrize('revision', ('7b9d1f3a5c7e', '8c0e2a4d6f18', PREDECESSOR, TASK_SUCCESSOR, RETIREMENT, ACQUISITION, RECEIPT_SEPARATION, SUCCESSOR))
def test_facts_legacy_profile_and_explicit_maintenance(revision, tmp_path):
    path = tmp_path / 'v2.json'
    config = SimpleNamespace(PLC_FACTS_V2_PROFILE_FILE=path)
    profile = {**target(revision), 'alias': 'fixture'}
    path.write_text(json.dumps({'target': profile}))
    assert v2_config.load_profile(config)['target'] == profile
    assert sync_v2_maintenance.target_now(SyncProbe([revision]), profile) == NOW


def observation_document(revision):
    return {
        'target': target(revision),
        'devices': [{'equipmentId': 'line', 'nameZh': '线', 'nameEn': 'Line',
                     'staleAfterSeconds': 45, 'futureToleranceSeconds': 2}],
        'readScopes': {'operator': ['line']}, 'producers': [], 'historyRules': [], 'groupSettings': [],
    }


@pytest.mark.asyncio
async def test_observation_ignores_target_and_preserves_device_timing():
    for revision in ('8c0e2a4d6f18', PREDECESSOR, TASK_SUCCESSOR, RETIREMENT, ACQUISITION, RECEIPT_SEPARATION):
        observed = observation.parse_profile(observation_document(revision))
        assert 'target' not in observed
    for missing in ({'staleAfterSeconds'}, {'futureToleranceSeconds'}, {'staleAfterSeconds', 'futureToleranceSeconds'}):
        incomplete = observation_document(SUCCESSOR)
        for field in missing:
            del incomplete['devices'][0][field]
        with pytest.raises(ValueError):
            observation.parse_profile(incomplete)


@pytest.mark.asyncio
@pytest.mark.parametrize('revision, revisions, metadata', (
    (SUCCESSOR, [PREDECESSOR], {}),
    (SUCCESSOR, [SUCCESSOR, PREDECESSOR], {}),
    (SUCCESSOR, [SUCCESSOR], {'driver': 'sqlite'}),
    (SUCCESSOR, [SUCCESSOR], {'uuid': 'other-server'}),
    (SUCCESSOR, [SUCCESSOR], {'schema': 'other_schema'}),
    (SUCCESSOR, [SUCCESSOR], {'version': '8.0.4'}),
    (SUCCESSOR, [SUCCESSOR], {'clock': 0}),
))
async def test_all_target_guards_reject_mismatches(revision, revisions, metadata):
    with pytest.raises(V2Error, match='not_ready'):
        sync_v2_maintenance.target_now(SyncProbe(revisions, **metadata), target(revision))


def test_unknown_revision_rejected_only_by_explicit_maintenance(tmp_path):
    path = tmp_path / 'v2.json'
    path.write_text(json.dumps({'target': {**target('unrecognized'), 'alias': 'fixture'}}))
    config = SimpleNamespace(PLC_FACTS_V2_PROFILE_FILE=path)
    with pytest.raises(V2Error, match='not_ready'):
        v2_config.load_profile(config)
    observed = observation.parse_profile(observation_document('unrecognized'))
    assert 'target' not in observed


def test_new_observation_revision_preserves_profile_and_user_scopes():
    from hashlib import sha256

    document = observation_document(SUCCESSOR)
    document['producers'] = [{'producerId':'fixture', 'tokenSha256':sha256(b'fixture-secret').hexdigest(),
        'kind':'external', 'enabled':True,
        'grants':[{'equipmentId':'line','groupKey':'drive','target':'latest','metricKeys':['speed']}]}]
    profile = observation.parse_profile(document)
    assert observation.allowed_device(profile,SimpleNamespace(role='operator'),'line')['equipmentId'] == 'line'
    assert profile['producers']['fixture']['grants'] == document['producers'][0]['grants']
    with pytest.raises(ObservationError):
        observation.allowed_device(profile,SimpleNamespace(role='ungranted'),'line')
