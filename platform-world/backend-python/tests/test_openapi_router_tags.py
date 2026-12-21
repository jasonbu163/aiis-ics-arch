"""No-DB OpenAPI tag and route-surface checks for the public Core API."""

import json
from pathlib import Path

import pytest

from common.project_paths import repository_root
from core.registrar import create_app


pytestmark = pytest.mark.no_db

EXPECTED_TAGS = {
    "Acquisition - Consumers",
    "Acquisition - Data",
    "Acquisition - Data - Integration",
    "Acquisition - Sources",
    "Control Agent",
    "Energy - Configuration",
    "Energy - Configuration - Integration",
    "Energy - Consumption",
    "Energy - Consumption - Integration",
    "Energy - Pricing",
    "Energy - Pricing - Integration",
    "Equipment - Observation",
    "Maintenance - Fault Logs",
    "Maintenance - Fault Logs - Integration",
    "Maintenance - Field Configs",
    "Maintenance - Field Configs - Integration",
    "Maintenance - Logs",
    "Maintenance - Logs - Integration",
    "Maintenance - Stop Records",
    "Maintenance - Stop Records - Integration",
    "Maintenance - Type Configs",
    "Maintenance - Type Configs - Integration",
    "Monitor - Observation",
    "Observation - Metrics - Integration",
    "Observation - Samples - Integration",
    "Performance",
    "Performance - Integration",
    "Plan",
    "Plan - Integration",
    "Project",
    "Quality - Fields",
    "Quality - Fields - Integration",
    "Quality - Results",
    "Quality - Results - Integration",
    "Quality - SPC",
    "Scheduling - Calendar",
    "Scheduling - Configuration",
    "Scheduling - Configuration - Integration",
    "Scheduling - Fields",
    "Scheduling - Records",
    "Scheduling - Records - Integration",
    "Scheduling - Shifts",
    "Scheduling - Shifts - Integration",
    "Scheduling - Teams",
    "Scheduling - Teams - Integration",
    "Scheduling - Versions",
    "Schema Maintenance",
    "Service",
    "System - Dictionary",
    "System - Dictionary Items",
    "Task - Fields",
    "Task - Fields - Integration",
    "User - Authentication",
    "User - Management",
}


def test_openapi_contains_only_public_core_operation_tags():
    schema = create_app(testing=True).openapi()
    tags = {
        tag
        for methods in schema["paths"].values()
        for operation in methods.values()
        for tag in operation.get("tags", [])
    }
    assert tags == EXPECTED_TAGS
    assert [item["name"] for item in schema["tags"]] == sorted(tags)
    operations = [op for methods in schema["paths"].values() for op in methods.values()]
    assert len(operations) == len({op["operationId"] for op in operations}) == 238
    assert all(len(op["tags"]) == 1 for op in operations)
    assert sum(len(ms) for path, ms in schema["paths"].items() if "/integration/" in path) == 49
    assert not {"Dashboard", "Performance - Split", "Performance - Lineage", "Reports", "Auxiliary - Stop Records", "Maintenance - Items"}.intersection(tags)


def test_openapi_excludes_disabled_hr_routes_and_c2_stays_clean(tmp_path):
    schema = create_app(testing=True).openapi()
    assert not any(path.startswith('/api/v1/hr') for path in schema['paths'])
    from tests.module_admission_fixtures import generate_core_profile, run_python
    profile = generate_core_profile(tmp_path / 'C2')
    result = run_python(profile, 'import pytest\nraise SystemExit(pytest.main(["--noconftest", "-q", "-m", "no_db", "tests/test_openapi_router_tags.py"]))')
    assert result.returncode == 0, result.stdout + result.stderr


def test_retired_realtime_and_collector_paths():
    schema = create_app(testing=True).openapi()
    assert "/api/v1/monitor/realtime/latest" not in schema["paths"]
    assert "/api/v1/monitor/collector/status" not in schema["paths"]


def test_public_energy_slice_exposes_only_approved_methods():
    paths = create_app(testing=True).openapi()["paths"]
    assert {"/api/v1/energy", "/api/v1/energy/current"}.isdisjoint(paths)
    expected = {
        "/api/v1/energy/pricing/items": {"get", "post"},
        "/api/v1/energy/pricing/items/{itemKey}": {"patch"},
        "/api/v1/energy/pricing/current": {"get"},
        "/api/v1/energy/pricing/hours": {"get", "post"},
    }
    assert {path: set(methods) for path, methods in paths.items() if path.startswith("/api/v1/energy/pricing/")} == expected


def test_energy_swagger_group_and_authentication_labels():
    paths = create_app(testing=True).openapi()["paths"]
    public = {
        ("/api/v1/integration/energy/consumption/metric-definitions", "get"),
        ("/api/v1/integration/energy/consumption/latest", "get"),
        ("/api/v1/integration/energy/consumption/samples", "get"),
        ("/api/v1/integration/energy/consumption/task-usage", "get"),
        ("/api/v1/integration/energy/consumption/task-usage/by-taskno/{taskNo}", "get"),
        ("/api/v1/integration/energy/consumption/registered-samples", "post"),
        ("/api/v1/integration/energy/pricing/current", "get"),
        ("/api/v1/integration/energy/pricing/hours", "get"),
        ("/api/v1/integration/energy/pricing/hours", "post"),
    }
    assert "/api/v1/integration/energy/consumption/registered-samples/v2" not in paths
    assert public <= {(path, method) for path, methods in paths.items() for method in methods}
    for path, methods in paths.items():
        is_energy = path == "/api/v1/energy" or path.startswith(("/api/v1/energy/", "/api/v1/integration/energy/"))
        is_management = path.startswith(("/api/v1/energy/write-sources", "/api/v1/energy/metric-configs",
                                        "/api/v1/energy/admin/", "/api/v1/energy/curve-configs"))
        is_management = is_management or path in ("/api/v1/energy/meters", "/api/v1/energy/sampling-groups")
        for method, operation in methods.items():
            tags = operation.get("tags", [])
            if not is_energy:
                assert "Energy" not in tags
                continue
            section = "Pricing" if "/pricing/" in path else (
                "Consumption" if ("/consumption/" in path and not path.endswith("/metric-definitions")) or "/admin/consumption-samples" in path else "Configuration"
            )
            assert tags == ["Energy - " + section + (" - Integration" if "/integration/" in path else "")]
            if (path, method) in public:
                assert operation["summary"].startswith("Public — ")
                assert not operation.get("security")
            else:
                assert not path.startswith("/api/v1/integration/energy/")
                assert operation["security"] == [{"HTTPBearer": []}]
                assert operation["summary"].startswith("Management — ") == is_management


def test_public_energy_pricing_openapi_matches_published_contract():
    root = repository_root(Path(__file__).resolve().parents[1])
    published = root / "contracts/published/http-api/energy-pricing-integration-v1/openapi-pw-api-r2.json"
    contract = json.loads(published.read_text())
    runtime = create_app(testing=True).openapi()
    prefix = "/api/v1/integration/energy/pricing/"
    paths = {path: methods for path, methods in runtime["paths"].items() if path.startswith(prefix)}
    assert {path: set(methods) for path, methods in paths.items()} == {
        prefix + "current": {"get"},
        prefix + "hours": {"get", "post"},
    }
    assert contract["paths"] == paths
    for methods in paths.values():
        for operation in methods.values():
            assert operation["tags"] == ["Energy - Pricing - Integration"]
            assert operation["summary"].startswith("Public — ")
            assert operation["security"] == []
    assert set(contract["components"]) == {"schemas"}
    for name, schema in contract["components"]["schemas"].items():
        assert runtime["components"]["schemas"][name] == schema


def test_hidden_aliases_reuse_the_registered_handler_and_guards():
    roots = {
        "/sys-dict": "/system/dictionaries",
        "/sys-dict-items": "/system/dictionary-items",
        "/quality/results/by-task/{taskNo}": "/quality/results/by-taskno/{taskNo}",
        "/integration/quality": "/integration/quality/results",
        "/integration/quality/upsert": "/integration/quality/results/upsert",
        "/integration/quality/by-task/{taskNo}": "/integration/quality/results/by-taskno/{taskNo}",
    }
    for suffix in ("/{id}", "/type/{dict_type}"):
        roots["/sys-dict" + suffix] = "/system/dictionaries" + suffix
    roots["/sys-dict-items/{id}"] = "/system/dictionary-items/{id}"
    for resource in ("plans", "performances"):
        path = "/integration/" + resource + "/by-task/{taskNo}"
        roots[path] = path.replace("by-task", "by-taskno")
    for resource in ("samples", "registered-samples", "latest", "task-usage"):
        roots["/integration/energy/" + resource] = "/integration/energy/consumption/" + resource
    app = create_app(testing=True)
    paths = app.openapi()["paths"]
    routes = {(route.path, method): route for route in app.routes for method in getattr(route, "methods", ())}
    checked = 0
    for old, new in roots.items():
        old, new = "/api/v1" + old, "/api/v1" + new
        assert old not in paths
        for method in paths[new]:
            legacy = routes[old, method.upper()]
            current = routes[new, method.upper()]
            assert not legacy.include_in_schema and current.include_in_schema
            assert legacy.endpoint is current.endpoint
            assert type(legacy) is type(current)
            assert legacy.dependencies == current.dependencies
            checked += 1
    assert checked == 19
