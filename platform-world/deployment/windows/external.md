# Windows 11 · Existing MySQL, one pw_ics database

[中文](external.zh-CN.md) · [Separate self-contained installation](shared.md)

Use external.ps1 only. Docker runs the maintenance tool and applications. Windows owns MySQL, backups and recovery. Do not use pw.ps1 install. Physical Windows verification is pending. Use one operator, PowerShell 7.4+, Docker Desktop Linux desktop-linux with Compose !reset and !override, Git, Node 22.19.0, pnpm 11.11.0 and a clean approved checkout without spaces. Allow build dependencies. Continue only on success.

Both production pairs default to single-schema CRUD using pw_ics_app. Deploy either independently. On Windows use local `mysql -u root -p` at the password prompt. No remote root is needed. Keep both dedicated accounts and the existing empty database.

For a verified initialized database on another application host, use `.\external.ps1 attach -DbHost db.example.internal` with the approved UUID and application password. This verifies identity, revision and active admin only. Never attach a partial migration. Skip to section 4 or 5.

## 1. Inspect the target

In MySQL Workbench as DBA check the existing dedicated instance.

```sql
SELECT VERSION(), @@server_uuid, @@port, @@partial_revokes,
       TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW()) AS offset_seconds,
       @@log_bin, @@log_bin_trust_function_creators;
SHOW DATABASES;
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='pw_ics';
SHOW GRANTS FOR 'pw_ics_mig'@'%';
SHOW GRANTS FOR 'pw_ics_app'@'%';
```

Require 8.4.6, offset 28800, partial_revokes=0, no other non-system databases, no tables, routines, triggers or events in pw_ics. With binlog enabled, trigger trust must already be enabled. Stop on mismatch. Lock and revoke any unused temporary grants promptly.

Adjust the checkout path. Enter the existing app password. The default host.docker.internal:3306 must match the MySQL certificate SAN for C#. If needed, use `check -DbHost db.example.internal -Port 3306` from the first check onward.

```powershell
Set-Location C:\src\aiis-ics-arch\platform-world\deployment\windows
.\external.ps1 check
```

The first check builds the Python image. A wildcard account will be rejected after printing the client. Confirm the actual source IPv4 seen by MySQL with the DBA. Limit network access to that source.

## 2. Existing dedicated wildcard accounts only

Replace SOURCE_IP everywhere. Check ownership, sessions and grants before changing accounts. Skip steps already completed. The database-level underscore is escaped literally. Passwords are preserved.

```sql
ALTER USER 'pw_ics_mig'@'%' ACCOUNT LOCK;
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_mig'@'%';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_app'@'%';
RENAME USER 'pw_ics_app'@'%' TO 'pw_ics_app'@'SOURCE_IP',
            'pw_ics_mig'@'%' TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT, INSERT, UPDATE, DELETE ON `pw\_ics`.* TO 'pw_ics_app'@'SOURCE_IP';
```

Repeat check. Expect the correct UUID, tables 0 and Verified application connection. Keep %LOCALAPPDATA%\AIIS\PW-External private. Never copy Mac development credentials.

## 3. Initialize once

With DBA present, writes paused and creation authorized, temporarily grant migration rights.

```sql
GRANT SELECT, SHOW VIEW, TRIGGER, EVENT ON *.* TO 'pw_ics_mig'@'SOURCE_IP';
GRANT CREATE, DROP, ALTER, INDEX, REFERENCES, LOCK TABLES, INSERT, UPDATE, DELETE
  ON `pw\_ics`.* TO 'pw_ics_mig'@'SOURCE_IP';
ALTER USER 'pw_ics_mig'@'SOURCE_IP' ACCOUNT UNLOCK;
```

```powershell
.\external.ps1 init-db
```

Verify UUID and enter `INIT pw_ics`, migrator password, app password and 12–20 character admin password. Avoid single quotes, backslashes, dollar signs and newlines in the app password. Never pass passwords on the command line.

**On success, failure or interruption**, confirm the operation ended, lock the account, close verified residual sessions and revoke.

```sql
ALTER USER 'pw_ics_mig'@'SOURCE_IP' ACCOUNT LOCK;
SELECT ID,HOST FROM information_schema.processlist WHERE USER='pw_ics_mig';
-- DBA must terminate confirmed residual sessions and verify zero connections.
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_mig'@'SOURCE_IP';
SHOW GRANTS FOR 'pw_ics_mig'@'SOURCE_IP';
```

Only after all 40 revisions through e4122104c101 and confirmation of three triggers owned by the migrator, restore the following definer privileges. Keep the account locked.

```sql
SELECT version_num FROM pw_ics.alembic_version;
SELECT TRIGGER_NAME, DEFINER FROM information_schema.triggers
 WHERE trigger_schema='pw_ics' AND event_object_table='acq_plc_facts_history';
GRANT SELECT, TRIGGER ON pw_ics.acq_plc_facts_history TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT ON pw_ics.acq_consumption_activation TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT ON pw_ics.acq_consumption_streams TO 'pw_ics_mig'@'SOURCE_IP';
GRANT INSERT ON pw_ics.acq_consumption_events TO 'pw_ics_mig'@'SOURCE_IP';
SHOW GRANTS FOR 'pw_ics_mig'@'SOURCE_IP';
```

If migration success is recorded locally and only admin creation failed, run `.\external.ps1 bootstrap`. Existing passwords are preserved. On partial DDL or uncertain status preserve external.json, logs and evidence volumes. Stop and reconcile with the DBA. No reinstall, stamp, patch, retry or upgrade.

## 4. Python + TS

```powershell
.\external.ps1 deploy python-ts
.\external.ps1 start python-ts
```

Sign in as admin at [18081](http://127.0.0.1:18081/login). Check plans and performances. No PLC profiles are needed for generic performance.

## 5. Alternative production deployment · C# + JS

Skip section 4 if deploying only C#. Put the public issuing CA at %LOCALAPPDATA%\AIIS\PW-External\ca.pem. Require a matching server SAN and VerifyFull. Drain and stop the other site first if running.

```powershell
.\external.ps1 deploy csharp-js
.\external.ps1 start csharp-js
.\external.ps1 status
```

Open [18082](http://127.0.0.1:18082/login). Daily keeps the existing business write allowlist. Only for optional read-only verification use `deploy csharp-js -ReadOnly` with a separate source-bound pw_ics_ro, REQUIRE SSL and single-schema SELECT. Existing read-only sites retain their mode. Python tooling handles maintenance and deployment checks only.

Deploy once per pair. Drain requests, stop, start the selected pair and sign in again. Never replay uncertain writes. Only loopback is exposed. External backups belong to the DBA. See [Linux production](../linux-prod.md).
