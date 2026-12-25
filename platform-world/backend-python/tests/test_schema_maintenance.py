"""No-DB checks for the explicit Core schema-maintenance surface."""

from pathlib import Path

import pytest

from core.registrar import create_app


pytestmark = pytest.mark.no_db


def test_schema_maintenance_exposes_only_read_status_and_explicit_actions():
    schema = create_app(testing=True).openapi()
    paths = {
        path
        for path in schema["paths"]
        if path.startswith("/api/v1/schema-maintenance/")
    }
    assert paths == {
        "/api/v1/schema-maintenance/status",
        "/api/v1/schema-maintenance/initialize",
        "/api/v1/schema-maintenance/upgrade",
    }
    assert "/api/v1/schema-maintenance/apply" not in schema["paths"]


def test_schema_maintenance_source_contains_no_project_table_names():
    source = "".join(
        path.read_text(encoding="utf-8")
        for path in Path("app/schema_maintenance").rglob("*.py")
    )
    for marker in ("energy_prices", "performance_main", "projects", "quality_records"):
        assert marker not in source


def test_empty_site_reports_missing_keys_without_values(monkeypatch, capsys):
    import json
    from scripts.maintenance.bootstrap_or_migrate_schema import bootstrap_or_migrate_schema

    monkeypatch.delenv("PW_EXPECTED_DATABASE", raising=False)
    monkeypatch.setenv("PW_OPERATION_ID", "private-test-marker")
    assert bootstrap_or_migrate_schema() == 2
    result = json.loads(capsys.readouterr().out)
    assert result["reason"] == "missing_environment"
    assert "PW_EXPECTED_DATABASE" in result["missing"]
    assert "private-test-marker" not in str(result)


def test_empty_site_underscore_requires_literal_grant():
    from types import SimpleNamespace
    from scripts.maintenance.bootstrap_or_migrate_schema import _check_empty

    scope = r"pw\_ics"
    account = "migrator@localhost"

    def execute(query):
        if query == "SHOW DATABASES":
            return SimpleNamespace(scalars=lambda: ["pw_ics", "mysql", "sys", "information_schema", "performance_schema"])
        if query == "SHOW GRANTS":
            return SimpleNamespace(scalars=lambda: [
                "GRANT SELECT, SHOW VIEW, EVENT, TRIGGER ON *.* TO `migrator`@`localhost`",
                f"GRANT CREATE, DROP, ALTER, INDEX, REFERENCES, LOCK TABLES, INSERT, UPDATE, DELETE ON `{scope}`.* TO `migrator`@`localhost`",
            ])
        return SimpleNamespace(one=lambda: ("pw_ics", "uuid", account, 3306, "8.4.6", 28800, "NONE", 1))

    conn = SimpleNamespace(exec_driver_sql=execute, scalar=lambda *_: 0)
    _check_empty(conn, "pw_ics", "uuid", account, 3306)
    scope = "pw_ics"
    with pytest.raises(ValueError, match="migration_grants"):
        _check_empty(conn, "pw_ics", "uuid", account, 3306)
