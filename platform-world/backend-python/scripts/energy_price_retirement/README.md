# Reconcile and remove imported legacy prices

[简体中文](README.zh-CN.md) · [ARCH-ENERGY-006 r1](../../../../plans/ARCH-ENERGY-006-legacy-three-price-retirement/spec.md)

Run from `platform-world/backend-python/` with `uv run --offline --no-sync python scripts/energy_price_retirement/main.py`. The bare entry displays help. Supply `ENERGY_PRICE_RETIRE_DB_URL` explicitly in the process environment. No backend environment file is loaded. Reports are written to explicitly named new files and record row fingerprints and candidate keys. Terminal output is JSON Lines.

| Command | Arguments and evidence |
| --- | --- |
| `basis` | Point `--schema` and `--server-uuid` to a separately restored, validated 001 backup at revision `af6d8b2c4e90`. Provide `--adopted-schema`, `--adopted-server-uuid`, the separately checked `--backup-sha256`, and `--output`. Verify the UTC basis and backup provenance independently. |
| `plan` | Identify the target with `--schema` and `--server-uuid` at revision `7cb6e40f3d19`. Pass the verified `--basis` and a new `--output` path. This compares the source fingerprints, retained hour ID and all fields of the imported price. |
| `apply` | After explicit approval of the target and exact list, stop all price writers. Pass `--schema`, `--server-uuid`, `--basis`, `--plan`, its exact file SHA-256 as `--approved-plan-sha256` and `--write-window <schema>:<uuid>:7cb6e40f3d19`. The transaction locks and rechecks the selected prices and every item in each affected hour before deleting. |

An hour and its note survive when any price remains. A changed plan fails before deletion. If the commit outcome is unknown, inspect the target and retained facts before generating a new list. Synthetic fixtures can use a separate loopback port. Approval for the actual operation must identify local dev port 3307, the schema, server UUID and plan SHA.

Finish separately approved data work while the old tables still exist, then apply the authorized [Alembic structural successor](../../app/energy/README.md).
