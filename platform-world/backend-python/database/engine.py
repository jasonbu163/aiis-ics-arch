"""
文件路径: /backend/database/engine.py
功能描述: 数据库引擎配置
主要功能:
    - 提供异步数据库引擎（用于 FastAPI）
    - 提供同步数据库引擎（用于 Alembic、投影与维护任务）
"""
from sqlalchemy import create_engine, event
from sqlalchemy.exc import DBAPIError, SQLAlchemyError, TimeoutError as PoolTimeout
from sqlalchemy.ext.asyncio import create_async_engine

from common.log import log_event
from settings import settings


def failure_reason(error: Exception) -> str:
    """只返回稳定分类，不拼接 SQL、驱动消息、连接串或业务参数。"""
    if isinstance(error, (ConnectionError, TimeoutError, PoolTimeout)):
        return "connection"
    if isinstance(error, DBAPIError):
        code = (getattr(error.orig, "args", ()) or (None,))[0]
        if error.connection_invalidated or code in (2002, 2003, 2005, 2006, 2013, 2055):
            return "connection"
        if code in (1044, 1045, 1130, 1142, 1143, 1227):
            return "database_access_denied"
        if code in (1054, 1146):
            return "missing_column" if code == 1054 else "missing_table"
    return "query" if isinstance(error, SQLAlchemyError) else "unknown"


def _engine_options() -> dict:
    options = {
        "echo": False,
        "hide_parameters": True,
        "pool_pre_ping": True,
    }
    if settings.primary_database != "sqlite":
        options.update(
            pool_size=5,
            max_overflow=10,
        )
    return options


async_engine = create_async_engine(
    settings.DATABASE_URL,
    **_engine_options(),
)

sync_engine = create_engine(
    settings.SYNC_DATABASE_URL,
    **_engine_options(),
)

@event.listens_for(async_engine.sync_engine, "handle_error")
@event.listens_for(sync_engine, "handle_error")
def log_database_failure(context):
    """在模块将驱动异常转换为业务码前记录原因，不触发附加查询。"""
    error = context.sqlalchemy_exception or context.original_exception
    reason = "connection" if context.is_disconnect else failure_reason(error)
    log_event("WARNING", "backend.database_failed", reason=reason)


root_engine = None

__all__ = [
    "async_engine",
    "sync_engine",
    "root_engine",
]
