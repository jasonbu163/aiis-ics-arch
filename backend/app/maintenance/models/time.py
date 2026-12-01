"""维保业务时间在存储边界的上海时区转换。"""
from datetime import datetime
from zoneinfo import ZoneInfo

from sqlalchemy import DateTime, String, TypeDecorator


SHANGHAI = ZoneInfo("Asia/Shanghai")


def shanghai_time(value: datetime) -> datetime:
    return value.astimezone(SHANGHAI) if value.utcoffset() is not None else value.replace(tzinfo=SHANGHAI)


class ShanghaiDateTime(TypeDecorator):
    impl = DateTime
    cache_ok = True

    def load_dialect_impl(self, dialect):
        return dialect.type_descriptor(String(40) if dialect.name == "sqlite" else DateTime())

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        value = shanghai_time(value)
        return value.isoformat(timespec="microseconds") if dialect.name == "sqlite" else value.replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return shanghai_time(datetime.fromisoformat(value) if isinstance(value, str) else value)
