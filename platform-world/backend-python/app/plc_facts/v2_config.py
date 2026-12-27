"""v2 私有目标配置；旧来源 JSON 解析仅供历史材料校验。"""
from dataclasses import dataclass
from functools import lru_cache
import json
import os
from pathlib import Path
import re
from uuid import UUID

from pydantic_settings import BaseSettings, SettingsConfigDict

from settings import resolve_env_file
from .v2_domain import V2Error, identifier

LEGACY_REVISION = '5f7a9c1e3b25'
REVISION = '7b9d1f3a5c7e'
CONSUMPTION_REVISION = 'da6c32f8a701'
TABLE_NAMES_REVISION = 'a1c307f8d2e4'


class V2Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=resolve_env_file(), extra='ignore')
    PLC_FACTS_V2_ENABLED: bool = False
    PLC_FACTS_V2_PROFILE_FILE: str = ''
    PW_TARGET_JSON: str = ''


def _unique_pairs(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('duplicate configuration key')
        result[key] = value
    return result


def _db_numbers(values):
    if not isinstance(values, list) or any(type(value) is not int or not 1 <= value <= 65535 for value in values):
        raise ValueError('invalid DB numbers')
    if len(values) != len(set(values)):
        raise ValueError('duplicate DB numbers')
    return frozenset(values)


@dataclass(frozen=True)
class DisplaySchema:
    schema: str


def validate_identity(target):
    identifier(target['schema'])
    if not isinstance(target['serverUuid'], str) or str(UUID(target['serverUuid'])) != target['serverUuid']:
        raise ValueError('invalid UUID')
    return target


def validate_target(target, revision=None):
    if not isinstance(target, dict) or set(target) != {'alias', 'serverUuid', 'schema', 'schemaRevision'}:
        raise ValueError('invalid target')
    identifier(target['alias'])
    supplied_revision = target['schemaRevision']
    if (not isinstance(supplied_revision, str) or not re.fullmatch(r'[0-9a-f]{12}', supplied_revision)
            or (revision is not None and supplied_revision != revision)):
        raise ValueError('invalid target revision')
    return validate_identity(target)


def parse_profile(document):
    required_fields = {'target', 'instances', 'sources', 'readScopes'}
    # 兼容此前含凭据摘要的 profile，来源准入使用实例和活跃来源登记。
    if not isinstance(document, dict) or set(document) - {'credentials'} != required_fields:
        raise ValueError('invalid profile')
    target = validate_target(document['target'], LEGACY_REVISION)
    instances = {}
    if not isinstance(document['instances'], list):
        raise ValueError('invalid instances')
    for item in document['instances']:
        if not isinstance(item, dict) or set(item) != {'instanceId', 'sourceType'}:
            raise ValueError('invalid instance')
        name = identifier(item['instanceId'])
        kind = item['sourceType']
        if name in instances or kind not in ('daa', 'external'):
            raise ValueError('invalid instance')
        instances[name] = kind
    sources = {}
    if not isinstance(document['sources'], list):
        raise ValueError('invalid sources')
    for item in document['sources']:
        if not isinstance(item, dict) or set(item) != {'plcId', 'instanceId', 'sourceGeneration', 'dbNumbers'}:
            raise ValueError('invalid source')
        plc = identifier(item['plcId'])
        instance = identifier(item['instanceId'])
        generation = identifier(item['sourceGeneration'])
        if plc in sources or instance not in instances:
            raise ValueError('duplicate source')
        sources[plc] = (instance, generation, _db_numbers(item['dbNumbers']))
    read_scope = {}
    if not isinstance(document['readScopes'], dict):
        raise ValueError('invalid read scopes')
    # 仅解析旧配置各组读取范围的并集，供历史材料校验；当前 HTTP 不使用此范围。
    for role, entries in document['readScopes'].items():
        identifier(role)
        if not isinstance(entries, list):
            raise ValueError('invalid read scope')
        seen_plcs = set()
        for entry in entries:
            if not isinstance(entry, dict) or set(entry) != {'plcId', 'dbNumbers'}:
                raise ValueError('invalid read scope')
            plc = identifier(entry['plcId'])
            if plc in seen_plcs:
                raise ValueError('duplicate read scope')
            seen_plcs.add(plc)
            read_scope[plc] = read_scope.get(plc, frozenset()) | _db_numbers(entry['dbNumbers'])
    return {'target': target, 'instances': instances, 'sources': sources, 'readScope': read_scope}


def load_profile(settings, *, runtime=False):
    try:
        if not settings.PLC_FACTS_V2_PROFILE_FILE:
            target = json.loads(settings.PW_TARGET_JSON, object_pairs_hook=_unique_pairs)
            if runtime and isinstance(target, dict) and set(target) == {'schema', 'serverUuid'}:
                return {'target': validate_identity(target)}
            return {'target': validate_target(target)}
        requested = Path(settings.PLC_FACTS_V2_PROFILE_FILE)
        path = requested.resolve(strict=True)
        backend = Path(__file__).resolve().parents[2]
        root = backend.parent
        if backend.name == "backend-python" and root.name == "platform-world":
            root = root.parent
        if not path.is_file() or path.stat().st_size > 1024 * 1024:
            raise ValueError("private file required")
        if backend == Path("/app"):
            if (requested != path or not path.is_relative_to("/run/pw")
                    or not os.statvfs(path).f_flag & os.ST_RDONLY
                    or path.stat().st_uid != os.geteuid() or path.stat().st_mode & 0o077):
                raise ValueError("private read-only mount required")
        elif path.is_relative_to(root):
            raise ValueError("external private file required")
        document = json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=_unique_pairs)
        if not isinstance(document, dict) or set(document) != {'target'}:
            raise ValueError('invalid target profile')
        # schemaRevision remains in the old profile format for diagnostics.
        return {'target': validate_target(document['target'])}
    except (RuntimeError, ValueError, TypeError, OSError, UnicodeError, V2Error):
        raise V2Error('not_ready', 503) from None


@lru_cache(maxsize=1)
def get_profile():
    return load_profile(_enabled_settings(), runtime=True)


def _enabled_settings():
    try:
        settings = V2Settings()
    except ValueError:
        raise V2Error('not_ready', 503) from None
    if not settings.PLC_FACTS_V2_ENABLED:
        raise V2Error('not_ready', 503)
    return settings


def display_profile(schema):
    settings = _enabled_settings()
    if not settings.PLC_FACTS_V2_PROFILE_FILE and not settings.PW_TARGET_JSON:
        return {'target': DisplaySchema(schema)}
    profile = load_profile(settings, runtime=True)
    if profile['target']['schema'] != schema:
        raise V2Error('not_ready', 503)
    return profile


def admit_source(profile, sample):
    source = profile['sources'].get(sample.plc_id)
    if source is None or source[:2] != (sample.instance_id, sample.source_generation):
        raise V2Error('scope_rejected', 403)
