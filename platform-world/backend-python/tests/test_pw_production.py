"""生产入口的迁移权限、自然日过滤和字典冲突回归。"""
from datetime import date
from unittest.mock import AsyncMock, Mock

import pytest
from pydantic import ValidationError
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError

from app.quality.crud.async_quality import quality_crud
from app.system.api.routes import create_dict, create_dict_item
from app.system.schemas.system_dict import SysDictCreate, SysDictItemCreate, SysDictItemUpdate, SysDictUpdate
from scripts.maintenance.bootstrap_or_migrate_schema import _check_empty

pytestmark = pytest.mark.no_db


@pytest.mark.asyncio
async def test_spc_includes_last_day():
    db = Mock()
    db.execute = AsyncMock(return_value=Mock())
    db.execute.return_value.scalars.return_value.all.return_value = []
    await quality_crud.list_spc_measurements(db, "thickness", end_date="2026-12-31")
    stmt = db.execute.call_args.args[0].compile()
    assert "measured_at < " in str(stmt)
    assert date(2027, 1, 1) in stmt.params.values()


@pytest.mark.asyncio
@pytest.mark.parametrize("errno,expected", [(1062, HTTPException), (1452, IntegrityError)])
async def test_dictionary_duplicate_only(errno, expected):
    db = Mock()
    db.rollback = AsyncMock()
    db.flush = AsyncMock(side_effect=IntegrityError("", {}, Exception(errno, "fixture")))
    with pytest.raises(expected) as error:
        await create_dict(SysDictCreate(dictType="abc", dictName="ABC"), db, None)
    if errno == 1062:
        db.rollback.assert_awaited_once()
        assert error.value.status_code == 409


@pytest.mark.parametrize("global_rights", [
    "USAGE", "ALL PRIVILEGES", "SELECT, SHOW VIEW, TRIGGER", "SELECT, SHOW VIEW, TRIGGER, EVENT, UPDATE"
])
def test_reject_incomplete_or_excessive_grants(global_rights):
    conn = Mock()
    result = conn.exec_driver_sql.return_value
    result.one.return_value = ("pw", "uuid", "m@host", 3306, "8.4.6", 28800, "NONE", 1, 0)
    result.scalars.return_value = [
        f"GRANT {global_rights} ON *.* TO `m`@`host`",
        "GRANT CREATE, DROP, ALTER, INDEX, REFERENCES, LOCK TABLES, INSERT, UPDATE, DELETE ON `pw`.* TO `m`@`host`",
    ]
    with pytest.raises(ValueError, match="migration_grants"):
        _check_empty(conn, "pw", "uuid", "m@host", 3306)


@pytest.mark.parametrize("occupied", ["tables", "routines", "triggers", "events"])
def test_any_object_refused_before_alembic(occupied):
    conn = Mock()
    result = conn.exec_driver_sql.return_value
    result.one.return_value = ("pw", "uuid", "m@host", 3306, "8.4.6", 28800, "NONE", 1, 0)
    result.scalars.side_effect = [
        ["GRANT USAGE ON *.* TO `m`@`host`",
         "GRANT SELECT, SHOW VIEW, TRIGGER, EVENT, CREATE, DROP, ALTER, INDEX, REFERENCES, LOCK TABLES, INSERT, UPDATE, DELETE ON `pw`.* TO `m`@`host`"],
    ]
    conn.scalar.side_effect = lambda stmt: int(f"information_schema.{occupied} " in str(stmt))
    with pytest.raises(ValueError, match="nonempty_database"):
        _check_empty(conn, "pw", "uuid", "m@host", 3306)


@pytest.mark.parametrize("create,update,base,limits,nullable", [
    (SysDictCreate, SysDictUpdate, {"dictType": "d", "dictName": "n"},
     {"dictType": 50, "dictName": 100, "description": 500, "status": 20}, "description"),
    (SysDictItemCreate, SysDictItemUpdate, {"dictId": 1, "label": "l", "value": "v"},
     {"label": 100, "value": 100, "status": 20, "remark": 500}, "remark"),
])
def test_dictionary_write_limits(create, update, base, limits, nullable):
    assert update().model_dump(exclude_unset=True) == {}
    for schema, required in [(create, base), (update, {})]:
        for key, limit in limits.items():
            if schema is update and key == "dictType":
                continue
            schema.model_validate({**required, key: "中" * limit})
            with pytest.raises(ValidationError):
                schema.model_validate({**required, key: "中" * (limit + 1)})
            if key != nullable:
                with pytest.raises(ValidationError):
                    schema.model_validate({**required, key: None})
        assert schema.model_validate({**required, nullable: None}).model_dump(exclude_unset=True)[nullable] is None


@pytest.mark.parametrize("key", ["sort", "dictId"])
def test_item_integer_bounds(key):
    for schema, required in [(SysDictItemCreate, {"dictId": 1, "label": "a", "value": "b"}),
                             (SysDictItemUpdate, {})]:
        if schema is SysDictItemUpdate and key == "dictId":
            assert schema.model_validate({"dictId": 2}).model_dump(exclude_unset=True) == {}
            continue
        for value in [-2**31, 2**31 - 1]:
            schema.model_validate({**required, key: value})
        for value in [-2**31 - 1, 2**31, None]:
            with pytest.raises(ValidationError):
                schema.model_validate({**required, key: value})


@pytest.mark.asyncio
@pytest.mark.parametrize("errno,expected", [(1452, HTTPException), (1062, IntegrityError)])
async def test_item_parent_disappears_at_flush(errno, expected):
    db = Mock()
    db.rollback = AsyncMock()
    db.flush = AsyncMock(side_effect=IntegrityError("", {}, Exception(errno, "fixture")))
    with pytest.raises(expected) as error:
        await create_dict_item(SysDictItemCreate(dictId=1, label="x", value="y"), db, None)
    if errno == 1452:
        assert error.value.status_code == 422
        db.rollback.assert_awaited_once()


@pytest.mark.parametrize("version,runtime,bootstrap", [
    ("8.0.16", False, False), ("8.0.17", True, False), ("8.0.28", True, False),
    ("8.0.29", True, True), ("8.0.45", True, True), ("8.4.6", True, True),
    ("8.4.6-MariaDB", False, False), ("9.0.0", False, False),
])
def test_mysql_policy_before_ddl(version, runtime, bootstrap):
    from common.mysql_compat import mysql_bootstrap_supported, mysql_supported

    assert mysql_supported(version) is runtime
    assert mysql_bootstrap_supported(version) is bootstrap
    if not bootstrap:
        conn = Mock()
        conn.exec_driver_sql.return_value.one.return_value = (
            "pw", "uuid", "m@host", 3306, version, 28800, "NONE", 1, 0)
        with pytest.raises(ValueError, match="full_chain_requires_mysql_8_0_29"):
            _check_empty(conn, "pw", "uuid", "m@host", 3306)
        conn.exec_driver_sql.assert_called_once()
