"""排班业务错误键。"""
from enum import StrEnum


class SchedulingError(StrEnum):
    NOT_FOUND = "scheduling.not_found"
    CONFLICT = "scheduling.conflict"
    INVALID = "scheduling.invalid"
    NO_VERSION = "scheduling.no_version"
    STALE_VERSION = "scheduling.stale_version"
    FROZEN_VERSION = "scheduling.frozen_version"
    REPLAY_CONFLICT = "scheduling.replay_conflict"
    NOT_ADOPTED = "scheduling.not_adopted"
