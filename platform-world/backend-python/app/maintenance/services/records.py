"""维保记录事务、自定义字段及旧记录兼容。"""
from datetime import datetime, timedelta
from math import isfinite

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError

from app.maintenance.crud.records import MODELS, RecordCRUD
from app.maintenance.models import FieldDefinition
from app.maintenance.models.time import SHANGHAI, shanghai_time
from app.maintenance.schemas.records import FaultOutput, FieldRead, FieldWrite, LogOutput, StopOutput
from app.maintenance.record_domain import TYPE_FIELDS, LegacyStopError, normalize_record_type
from app.maintenance.services.async_type_configs import TypeConfigService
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


def schedule(last_date, cycle_days, today, *, writing=False):
    if last_date is None or cycle_days is None:
        return None, "pending"
    try:
        if cycle_days < 0:
            raise OverflowError
        due = last_date + timedelta(days=cycle_days)
    except OverflowError as exc:
        if writing:
            raise invalid("Maintenance date out of range") from exc
        # 旧记录可能带有不可计算的周期，不阻断整页读取。
        return None, "pending"
    remaining = (due - today).days
    return due, "overdue" if remaining < 0 else "warning" if remaining <= 7 else "normal"


class RecordService:
    def __init__(self, db, kind):
        self.db = db
        self.kind = kind
        self.today = datetime.now(SHANGHAI).date()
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

    def output(self, kind, record, definitions):
        data = OUTPUTS[kind].model_validate(record)
        if kind == "stop-records":
            data.status = "completed" if record.end_time is not None else "active"
        if kind == "maintenance-logs":
            data.next_date, data.status = schedule(record.last_date, record.cycle_days, self.today)
        type_field = TYPE_FIELDS.get(kind)
        if type_field:
            setattr(data, type_field, normalize_record_type(kind, getattr(data, type_field)))
        values = record.custom_values or {}
        data.items = values if definitions is None else {key: value for key, value in values.items() if key in definitions}
        return data

    async def list(self, query, public):
        bounds = query.model_dump()
        start = bounds.get("start", bounds.get("start_time", bounds.get("start_date")))
        end = bounds.get("end", bounds.get("end_time", bounds.get("end_date")))
        if isinstance(start, datetime) and isinstance(end, datetime):
            start, end = shanghai_time(start), shanghai_time(end)
        if start is not None and end is not None and end < start:
            raise invalid("Invalid time range")
        rows, total = await self.crud.page(query, self.today)
        fields = {f.field_key for f in await self.crud.fields() if f.enabled} if public else None
        return [self.output(self.kind, row, fields) for row in rows], total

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
        is_new_format = "items" in data.model_fields_set or "equipment_code" in data.model_fields_set or public
        if row is None and self.kind == "stop-records" and is_new_format and not values.get("line_code"):
            raise invalid("lineCode is required")
        if self.kind == "maintenance-logs":
            last = values.get("last_date", getattr(row, "last_date", None))
            cycle = values.get("cycle_days", getattr(row, "cycle_days", None))
            if last is not None and last.year < 1000:
                raise invalid("Maintenance date out of range")
            values["next_date"], values["status"] = schedule(last, cycle, self.today, writing=True)
        else:
            start, end = ("start_time", "end_time") if self.kind == "stop-records" else ("occurred_at", "recovered_at")
            lower, upper = (values.get(name, getattr(row, name, None)) for name in (start, end))
            if lower is None or upper is not None and shanghai_time(upper) < shanghai_time(lower):
                raise invalid("Invalid record time order")
        if "status" in values and values["status"] is None:
            raise invalid("status must not be null")
        if self.kind == "stop-records":
            values["status"] = "completed" if upper is not None else "active"
        if self.kind == "fault-logs" and any(name in values and values[name] is None for name in ("equipment_code", "fault_name")):
            raise invalid("Device code and fault name must not be null")
        type_field = TYPE_FIELDS.get(self.kind)
        if type_field in values:
            values[type_field] = await TypeConfigService(self.db, self.kind).validate_record_value(
                values[type_field], getattr(row, type_field, None),
            )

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
