# Backend scripts

[中文](README.zh-CN.md)

Paths below start at `platform-world/backend-python/`. Use the locked project environment. Confirm the target and obtain approval before connecting, including read-only access. Writes require separate approval. Only `scripts/maintenance/` is copied into the production image.

| Under scripts/ | Operation and effects |
| --- | --- |
| maintenance/ | `main.py --maintenance schema` can run Alembic on an approved empty database after target and write-pause checks. `main.py --maintenance bootstrap-users` can create enabled accounts and reset passwords when configured. Check the approved database and switches first. |
| api_smoke/test_api.py | GET health, POST login, then GET users. Set `AIIS_CORE_BASE_URL`, `AIIS_CORE_SMOKE_USERNAME` and `AIIS_CORE_SMOKE_PASSWORD` for an authorized test account. Login can change server state. |
| [business_time_adoption/](business_time_adoption/README.md) | Read-only inspection, planning and verification with local evidence. No apply. Only performance is accepted and its legacy inspection and verification exports are unavailable. |
| [energy_price_retirement/](energy_price_retirement/README.md) | basis and plan read the database and write local evidence. apply removes imported prices only with a verified backup, reviewed plan hash and stopped writes. |
| [plc_facts_maintenance/](plc_facts_maintenance/README.md) | Use cleanup-v2 --plan for a database preview. Deletion with --apply requires approval, a confirmer, maintenance enabled and exact target confirmation. Current code rejects legacy registry import/export. |
| scheduling_migration/main.py | Default rehearsal reads MySQL and creates a report. For --apply stop legacy writers, verify the backup, supply its reference, confirm schema:server-uuid and choose a new report path. |
