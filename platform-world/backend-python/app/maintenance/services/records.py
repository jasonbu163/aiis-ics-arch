"""维保记录事务、自定义字段及旧记录兼容。"""
from datetime import datetime
from math import isfinite

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError

from app.maintenance.crud.records import MODELS, RecordCRUD
from app.maintenance.models import FieldDefinition, Maintenance, MaintenanceLog
from app.maintenance.models.time import SHANGHAI, shanghai_time
from app.maintenance.schemas.records import FaultOutput, FieldRead, FieldWrite, LogOutput, StopOutput
from common.data_keys import normalize_maintenance_type
from app.maintenance.record_domain import LegacyStopError, normalize_downtime_reason
from common.schema_base import to_camel


OUTPUTS = {"stop-records": StopOutput, "fault-logs": FaultOutput, "maintenance-logs": LogOutput}


def invalid(message):
    return HTTPException(422, message)


def check_value(field, value):
    if value is None:
        return not field.required
    if field.value_type == "string":
        return type(value) is str
    if field.value_type == "boolean":
        return type(value) is bool
    return type(value) in (int, float) and abs(value) <= 1.7976931348623157e308 and isfinite(value)


class RecordService:
    def __init__(self, db, kind):
        self.db = db
        self.kind = kind
        self.crud = RecordCRUD(db, kind)

    async def definitions(self, public):
        fields = await self.crud.fields()
        schema = FieldRead if public else FieldWrite
        return [schema.model_validate(field) for field in fields if field.enabled or not public]

    async def save_definitions(self, definitions):
        existing = {field.field_key: field for field in await self.crud.fields(lock=True)}
        supplied = {field.field_key: field for field in definitions}
        reserved = {to_camel(key) for key in OUTPUTS[self.kind].model_fields} | set(OUTPUTS[self.kind].model_fields)
        if len(supplied) != len(definitions) or reserved & supplied.keys():
            raise invalid("Duplicate or reserved field key")
        if existing.keys() - supplied.keys() or any(
            field.value_type != supplied[key].value_type for key, field in existing.items()
        ):
            raise invalid("Saved keys and types must be retained")
        for key, definition in supplied.items():
            values = definition.model_dump()
            if key in existing:
                for name, value in values.items():
                    setattr(existing[key], name, value)
            else:
                self.db.add(FieldDefinition(record_type=self.kind, **values))
        await self.commit()
        return await self.definitions(False)

    def missing(self, public=False):
        if self.kind == "stop-records" and not public:
            return LegacyStopError(404, "auxiliary.not_found")
        if self.kind == "stop-records":
            return HTTPException(404, "Stop record not found")
        return HTTPException(404, "保养记录不存在" if self.kind == "maintenance-logs" else "Fault log not found")

    @staticmethod
    def output(kind, record, definitions, with_maintenance=False):
        data = OUTPUTS[kind].model_validate(record)
        values = record.custom_values or {}
        data.items = values if definitions is None else {key: value for key, value in values.items() if key in definitions}
        if with_maintenance and isinstance(record, MaintenanceLog) and record.maintenance:
            data.maintenance_name = record.maintenance.name
            data.maintenance_code = record.maintenance.code
        return data

    async def list(self, query, public):
        bounds = query.model_dump()
        start = bounds.get("start", bounds.get("start_time", bounds.get("start_date")))
        end = bounds.get("end", bounds.get("end_time", bounds.get("end_date")))
        if isinstance(start, datetime) and isinstance(end, datetime):
            start, end = shanghai_time(start), shanghai_time(end)
        if start is not None and end is not None and end < start:
            raise invalid("Invalid time range")
        rows, total = await self.crud.page(query)
        fields = {f.field_key for f in await self.crud.fields() if f.enabled} if public else None
        return [self.output(self.kind, row, fields, with_maintenance=True) for row in rows], total

    async def get(self, record_id, public):
        row = await self.db.get(MODELS[self.kind], record_id)
        if row is None:
            raise self.missing(public)
        fields = {f.field_key for f in await self.crud.fields() if f.enabled} if public else None
        return self.output(self.kind, row, fields)

    async def commit(self, legacy=False):
        try:
            await self.db.commit()
        except IntegrityError as exc:
            await self.db.rollback()
            if legacy and self.kind == "stop-records":
                raise LegacyStopError(400, "auxiliary.conflict") from exc
            raise HTTPException(409, "Conflicting maintenance record or field definition") from exc

    async def store(self, data, record_id=None, *, source="web", public=False):
        row = None if record_id is None else await self.crud.locked(record_id)
        if record_id is not None and row is None:
            raise self.missing()
        values = data.model_dump(exclude_unset=row is not None)
        items = values.pop("items", {})
        is_new_format = "items" in data.model_fields_set or self.kind == "fault-logs" or public
        if row is None and self.kind == "stop-records" and is_new_format and not values.get("line_code"):
            raise invalid("lineCode is required")
        if self.kind == "maintenance-logs" and row is None and not await self.db.get(Maintenance, values["maintenance_id"]):
            if public:
                raise invalid("Unknown maintenanceId")
            # Let the existing database constraint and legacy HTTP error path handle old requests.
        for name, normalize in (("stop_type", normalize_downtime_reason), ("maintenance_type", normalize_maintenance_type)):
            if name in values:
                values[name] = normalize(values[name])
        if self.kind != "maintenance-logs":
            start, end = ("start_time", "end_time") if self.kind == "stop-records" else ("occurred_at", "recovered_at")
            lower, upper = (values.get(name, getattr(row, name, None)) for name in (start, end))
            if lower is None or upper is not None and shanghai_time(upper) < shanghai_time(lower):
                raise invalid("Invalid record time order")
        if "status" in values and values["status"] is None:
            raise invalid("status must not be null")
        if self.kind == "fault-logs" and any(name in values and values[name] is None for name in ("equipment_code", "fault_name")):
            raise invalid("Device code and fault name must not be null")

        fields = {f.field_key: f for f in await self.crud.fields() if f.enabled}
        write_option = "writable_via_api" if public else "editable_on_web"
        writable = {key: field for key, field in fields.items() if getattr(field, write_option)}
        if items.keys() - writable.keys() or any(not check_value(writable[key], value) for key, value in items.items()):
            raise invalid("Unknown, disabled, non-writable or invalid custom field")
        if row is None and is_new_format and any(field.required and items.get(key) is None for key, field in writable.items()):
            raise invalid("Required custom field missing")
        if items or row is None:
            values["custom_values"] = {**(row.custom_values or {} if row is not None else {}), **items}
        for name, value in values.items():
            if isinstance(value, datetime):
                values[name] = shanghai_time(value)
        values["updated_at"] = datetime.now(SHANGHAI)
        if row is None:
            values.update(created_at=values["updated_at"], source=source)
            row = MODELS[self.kind](**values)
            self.db.add(row)
        else:
            for name, value in values.items():
                setattr(row, name, value)
        await self.commit(legacy=not public)
        return row

    async def delete(self, record_id):
        row = await self.crud.locked(record_id)
        if row is None:
            raise self.missing()
        await self.db.delete(row)
        await self.commit(legacy=True)
