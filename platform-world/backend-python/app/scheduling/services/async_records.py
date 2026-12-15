"""排班版次解析、写入、字段更新和可审计事务。"""
from calendar import monthrange
from datetime import date, datetime, timedelta
from hashlib import sha256
import json
import math

from sqlalchemy.exc import IntegrityError

from app.scheduling.crud.async_records import SchedulingStore
from app.scheduling.errors import SchedulingError as Error
from app.scheduling.models import Assignment, FieldDefinition, Record, Shift, Team, Version
from app.scheduling.models.records import shanghai_now
from app.scheduling.schemas.records import (
    CalendarDay, Created, EffectiveConfig, FieldOut, Match, Matches, Page, PublicRecord,
    RecordOut, ShiftOut, VersionOut,
)
from common.exceptions import BusinessException
from common.integration.envelope import BUSINESS_TIMEZONE
from common.log import log_event


def invalid(message):
    return BusinessException(Error.INVALID, 422, message)


def convert_items(incoming, definitions, scope, *, creating, existing=None):
    editable = {f.field_key: f for f in definitions if f.value_scope == scope and f.enabled}
    result = dict(existing or {})
    for key, value in incoming.items():
        field = editable.get(key)
        if field is None:
            raise invalid(f"Unknown, disabled or wrong-scope field {key}")
        if value is None:
            if field.required:
                raise invalid(f"Required field {key}")
            result.pop(key, None)
            continue
        if field.value_type == "number":
            if (type(value) not in (int, float) or abs(value) > 1e308
                    or (isinstance(value, float) and not math.isfinite(value))):
                raise invalid(f"Expected a number for {key}")
        elif not isinstance(value, str) or len(value) > 16000 or (not field.multiline and ("\n" in value or "\r" in value)):
            raise invalid(f"Invalid text for {key}")
        if field.required and isinstance(value, str) and not value.strip():
            raise invalid(f"Required field {key}")
        result[key] = value
    if creating:
        for field in editable.values():
            if field.required and field.field_key not in result:
                raise invalid(f"Required field {field.field_key}")
    return result


def version_view(row, current_id, today):
    if row.effective_from is None:
        stage = "draft"
    elif row.publication_day is None:
        stage = "disabled"
    elif row.effective_from > today:
        stage = "pending"
    elif row.id != current_id:
        stage = "history"
    elif row.disabled_from is not None:
        stage = "disabled" if row.disabled_from <= today else "disabling"
    else:
        stage = "current"
    return VersionOut(
        id=row.id, version_code=row.version_code, name=row.name, remark=row.remark,
        effective_from=row.effective_from, disabled_from=row.disabled_from, status=stage,
        enabled_shifts=sum(shift.enabled for shift in row.shifts), total_shifts=len(row.shifts),
    )


def fingerprint(data):
    payload = data.model_dump(mode="json", exclude={"external_ref"})
    # Shift order is server-defined. Clients can retry with an equivalent array order.
    payload["shifts"].sort(key=lambda row: row["shift_code"])
    encoded = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    return sha256(encoded).hexdigest()


def created_view(row, created):
    return Created(
        id=row.id, schedule_date=row.schedule_date, version_id=row.version_id, source=row.source,
        external_ref=row.external_ref, shift_count=len(row.shifts), created=created,
    )


class SchedulingService:
    def __init__(self, db):
        self.store = SchedulingStore(db)

    async def get(self, model, identifier, *, lock=False):
        item = await self.store.get(model, identifier, lock=lock)
        if item is None:
            raise BusinessException(Error.NOT_FOUND, 404)
        return item

    async def persist(self, event, **details):
        try:
            await self.store.commit()
        except IntegrityError as exc:
            await self.store.rollback()
            raise BusinessException(Error.CONFLICT, 409) from exc
        log_event("INFO", f"scheduling.{event}", **details)

    async def calendar(self, month):
        year, number = map(int, month.split("-"))
        try:
            start = date(year, number, 1)
            end = date(year, number, monthrange(year, number)[1])
        except ValueError as exc:
            raise invalid("Invalid calendar month") from exc
        rows, _ = await self.store.window(start, end)
        days = {}
        for row in rows:
            days.setdefault(row.schedule_date, []).append(RecordOut.model_validate(row))
        return [CalendarDay(date=day, records=records) for day, records in sorted(days.items())]

    async def records(self, query, *, public):
        if query.start_date and query.end_date and query.start_date > query.end_date:
            raise invalid("Invalid record date range")
        rows, count = await self.store.window(
            query.start_date, query.end_date, query.source,
            offset=(query.page - 1) * query.page_size, size=query.page_size,
        )
        schema = PublicRecord if public else RecordOut
        return Page[schema](
            items=[schema.model_validate(row) for row in rows], total=count,
            page=query.page, page_size=query.page_size,
        )

    async def effective_config(self, day):
        version = await self.store.effective_version(day)
        fields = await self.store.all(FieldDefinition, active_only=True)
        live = version is not None and (version.disabled_from is None or day < version.disabled_from)
        return EffectiveConfig(
            date=day, version=version_view(version, version.id, day) if live else None,
            shifts=[ShiftOut.model_validate(shift) for shift in version.shifts if shift.enabled] if live else [],
            fields=[FieldOut.model_validate(field) for field in fields],
        )

    async def at(self, instant):
        rows = await self.store.at(instant)
        return Matches(matches=[
            Match(
                record_id=record_id, schedule_date=day,
                **{
                    key: getattr(shift, key)
                    for key in Match.model_fields if key not in {"record_id", "schedule_date"}
                },
            )
            for record_id, day, shift in rows
        ])

    async def replay(self, source, reference, digest):
        row = await self.store.by_reference(source, reference)
        if row is None:
            return None
        if row.request_hash != digest:
            raise BusinessException(Error.REPLAY_CONFLICT, 409)
        return created_view(row, False)

    async def create(self, data, *, source="web", user_id=None, reference=None):
        digest = fingerprint(data) if reference else None
        if reference:
            result = await self.replay(source, reference, digest)
            if result is not None:
                return result

        version = await self.store.effective_version(data.date)
        if version is None or (version.disabled_from and version.disabled_from <= data.date):
            raise BusinessException(Error.NO_VERSION, 409)
        if data.version_id is not None and data.version_id != version.id:
            raise BusinessException(Error.STALE_VERSION, 409)
        if len({shift.shift_code for shift in data.shifts}) != len(data.shifts):
            raise invalid("Repeated shift code")

        fields = await self.store.all(FieldDefinition, active_only=True, share=True)
        choices = {shift.shift_code: shift for shift in version.shifts if shift.enabled}
        teams = {team.id: team for team in await self.store.all(Team, active_only=True)}
        row = Record(
            schedule_date=data.date, version_id=version.id, source=source, external_ref=reference,
            request_hash=digest, items=convert_items(data.items, fields, "record", creating=True),
            remark=data.remark, created_by=user_id, updated_by=user_id, shifts=[],
        )
        for item in data.shifts:
            shift = choices.get(item.shift_code)
            team = teams.get(item.team_id)
            if shift is None or team is None:
                raise invalid("Invalid or disabled shift or team")
            try:
                end_day = data.date + timedelta(days=shift.end_day_offset)
            except OverflowError as exc:
                raise invalid("Shift end date out of range") from exc
            row.shifts.append(Assignment(
                shift_id=shift.id, team_id=team.id, shift_code=shift.shift_code,
                shift_name=shift.shift_name, team_name=team.team_name, leader=team.leader,
                starts_at=datetime.combine(data.date, shift.start_time, BUSINESS_TIMEZONE),
                ends_at=datetime.combine(end_day, shift.end_time, BUSINESS_TIMEZONE),
                items=convert_items(item.items, fields, "shift", creating=True), sort_order=shift.sort_order,
            ))
        self.store.add(row)
        try:
            await self.store.commit()
        except IntegrityError as exc:
            await self.store.rollback()
            if reference:
                replay = await self.replay(source, reference, digest)
                if replay is not None:
                    return replay
            raise BusinessException(Error.CONFLICT, 409) from exc
        log_event("INFO", "scheduling.record_created", recording_id=row.id, source=source)
        return created_view(row, True)

    async def patch_fields(self, identifier, data, user_id):
        fields = await self.store.all(FieldDefinition, active_only=True, share=True)
        row = await self.get(Record, identifier, lock=True)
        row.items = convert_items(data.items, fields, "record", creating=False, existing=row.items)
        current = {shift.shift_code: shift for shift in row.shifts}
        if len({shift.shift_code for shift in data.shifts}) != len(data.shifts):
            raise invalid("Repeated shift code")
        for change in data.shifts:
            shift = current.get(change.shift_code)
            if shift is None:
                raise invalid("Unknown recorded shift")
            shift.items = convert_items(change.items, fields, "shift", creating=False, existing=shift.items)
        row.updated_by = user_id
        row.updated_at = shanghai_now()
        await self.persist("record_fields_updated", recording_id=identifier)
        return RecordOut.model_validate(row)

    async def versions(self):
        today = shanghai_now().date()
        current = await self.store.effective_version(today)
        return [version_view(row, current.id if current else None, today) for row in await self.store.all(Version)]

    async def version(self, identifier):
        today = shanghai_now().date()
        current = await self.store.effective_version(today)
        row = await self.get(Version, identifier)
        return version_view(row, current.id if current else None, today)

    async def editable_version(self, identifier):
        row = await self.get(Version, identifier, lock=True)
        if row.effective_from is not None:
            raise BusinessException(Error.FROZEN_VERSION, 409)
        return row

    async def save_version(self, data, *, identifier=None, copy=None):
        if identifier is None:
            row = Version(**data.model_dump(), shifts=[])
            if copy is not None:
                original = await self.get(Version, copy, lock=True)
                row.shifts = [
                    Shift(
                        shift_code=s.shift_code, shift_name=s.shift_name, start_time=s.start_time,
                        end_time=s.end_time, end_day_offset=s.end_day_offset, enabled=s.enabled,
                        sort_order=s.sort_order,
                    )
                    for s in original.shifts
                ]
            self.store.add(row)
        else:
            row = await self.editable_version(identifier)
            for key, value in data:
                setattr(row, key, value)
        await self.persist("version_saved")
        return version_view(row, None, shanghai_now().date())

    async def activate(self, identifier, day):
        row = await self.editable_version(identifier)
        today = shanghai_now().date()
        if day < today or not any(shift.enabled for shift in row.shifts):
            raise invalid("Activation requires today or a future date and at least one enabled shift")
        row.effective_from = day
        await self.persist("version_activated", version_id=identifier)
        return await self.version(identifier)

    async def disable(self, identifier, day):
        row = await self.get(Version, identifier, lock=True)
        today = shanghai_now().date()
        if row.effective_from is None or row.disabled_from is not None or day < today:
            raise invalid("Only a pending or current version can be disabled from today onward")
        if row.effective_from > today:
            if day > row.effective_from:
                raise invalid("Cancellation date must not follow the effective date")
            row.cancelled_before_effective = True
            row.disabled_from = row.effective_from
        else:
            current = await self.store.effective_version(today)
            if current is None or current.id != row.id:
                raise invalid("Only the current version can be disabled")
            row.disabled_from = day
        await self.persist("version_disabled", version_id=identifier)
        return await self.version(identifier)

    async def save_shift(self, data, version_id, *, identifier=None):
        await self.editable_version(version_id)
        if data.end_day_offset == 0 and data.end_time <= data.start_time:
            raise invalid("Shift end must follow its start")
        row = Shift(version_id=version_id, **data.model_dump()) if identifier is None else await self.get(Shift, identifier, lock=True)
        if identifier is None:
            self.store.add(row)
        else:
            for key, value in data:
                setattr(row, key, value)
        await self.persist("shift_saved", version_id=version_id)
        return row

    async def toggle_shift(self, identifier, enabled):
        candidate = await self.get(Shift, identifier)
        await self.editable_version(candidate.version_id)
        row = await self.get(Shift, identifier, lock=True)
        row.enabled = enabled
        await self.persist("shift_toggled", version_id=row.version_id)
        return row

    async def save_config(self, model, data, *, identifier=None):
        values = data.model_dump()
        if model is FieldDefinition and "value_type" in values and data.value_type == "number" and data.multiline:
            raise invalid("A numeric field cannot be multiline")
        if identifier is None:
            row = model(**values)
            self.store.add(row)
        else:
            row = await self.get(model, identifier, lock=True)
            if model is FieldDefinition:
                identity = ("field_key", "value_type", "value_scope")
                if any(key in values and getattr(row, key) != values[key] for key in identity):
                    if await self.store.field_is_used(row):
                        raise invalid("A field in use cannot change its key, type or scope")
            for key, value in values.items():
                setattr(row, key, value)
        await self.persist("configuration_saved", configuration_type=model.__tablename__, existing_id=identifier)
        return row
