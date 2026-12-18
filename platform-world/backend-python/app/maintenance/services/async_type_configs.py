"""维保类型管理与业务写入校验。"""
from sqlalchemy.exc import DBAPIError, IntegrityError

from app.maintenance.crud.async_type_configs import TypeConfigCRUD
from app.maintenance.models import MaintenanceTypeDefinition
from app.maintenance.record_domain import TYPE_CODE_PATTERN, TypeConfigError, is_reserved_type_alias, normalize_record_type
from common.exceptions import BusinessException


def is_missing_type_table(exc):
    return exc.orig.args[0] == 1146 or str(exc.orig) == "no such table: maintenance_type_definitions"


class TypeConfigService:
    def __init__(self, db, kind):
        self.db = db
        self.kind = kind
        self.crud = TypeConfigCRUD(db, kind)

    async def list(self, *, enabled_only=False, tolerate_unmigrated=False):
        try:
            return await self.crud.list(enabled_only=enabled_only)
        except DBAPIError as exc:
            if not is_missing_type_table(exc):
                raise
            if tolerate_unmigrated:
                return []
            raise BusinessException(TypeConfigError.NOT_READY, 503) from exc

    async def create(self, data):
        if is_reserved_type_alias(self.kind, data.code):
            raise BusinessException(TypeConfigError.DUPLICATE, 409)
        row = MaintenanceTypeDefinition(record_type=self.kind, **data.model_dump())
        self.db.add(row)
        try:
            await self.db.commit()
        except IntegrityError as exc:
            await self.db.rollback()
            raise BusinessException(TypeConfigError.DUPLICATE, 409) from exc
        except DBAPIError as exc:
            if not is_missing_type_table(exc):
                raise
            await self.db.rollback()
            raise BusinessException(TypeConfigError.NOT_READY, 503) from exc
        return row

    async def locked(self, code):
        try:
            row = await self.crud.lock(code)
        except DBAPIError as exc:
            if not is_missing_type_table(exc):
                raise
            raise BusinessException(TypeConfigError.NOT_READY, 503) from exc
        return row if row is not None and row.code == code else None

    async def update(self, code, data):
        row = await self.locked(code)
        if row is None:
            raise BusinessException(TypeConfigError.MISSING, 404)
        for name, value in data.model_dump().items():
            setattr(row, name, value)
        await self.db.commit()
        return row

    async def validate_record_value(self, supplied, current):
        value = normalize_record_type(self.kind, supplied)
        if not value:
            return value
        if value == normalize_record_type(self.kind, current):
            return current
        if not TYPE_CODE_PATTERN.fullmatch(value):
            raise BusinessException(TypeConfigError.INVALID, 422)
        row = await self.locked(value)
        if row is None or not row.enabled:
            raise BusinessException(TypeConfigError.INVALID, 422)
        return row.code
