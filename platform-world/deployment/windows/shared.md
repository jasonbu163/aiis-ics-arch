# Windows 11 installation · Python + TS and C# + JS on one database

[中文](shared.zh-CN.md) · [Single installations and recovery](README.md)

Use a clean Windows 11 x64 host for the first rehearsal. Windows hardware verification is pending. One installation creates one private MySQL 8.4.6 instance, one generated schema and one admin. It probes C# first, stops it and leaves Python online. Existing Windows MySQL databases and accounts are untouched. Ask the DBA to revoke unused manual migration privileges separately.

## Prepare

Use the same operator account for PowerShell 7.4+ and Docker Desktop Linux containers. Install Git, Node 22.19.0 and pnpm 11.11.0. Compose must support !override and !reset. Reserve at least 3 GiB on the system drive plus image, dependency, data and backup space. Allow build access to Docker, GHCR, MCR, NuGet, Python and pnpm sources. Use an ASCII path without spaces and free ports 18081 and 18082.

Adjust the checkout path. Confirm the approved commit, clean status, shared help entry and Linux x86_64/amd64. Never overwrite an existing %LOCALAPPDATA%\AIIS\PW.

```powershell
Set-Location C:\src\aiis-ics-arch\platform-world\deployment\windows
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
git rev-parse HEAD
git status --short
.\pw.ps1 help
node -v
pnpm -v
docker --context desktop-linux info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
```

## Install once

```powershell
.\pw.ps1 install -Backend shared
```

Confirm the displayed commit. Confirm Daily with DAILY or select ReadOnly. Type APPROVED only with authorization for a new dedicated instance, persistent trigger creation setting, temporary target-schema SELECT, SHOW VIEW, TRIGGER and EVENT, schema changes and administrator creation. After the installer pulls MySQL and Nginx, enter a 12–20 character admin password at the masked prompt. No hand-written env, UUID, SQL, image manifest, host Python or .NET is required. The installer builds both images, creates certificates and credentials, runs Python Alembic once inside Linux and locks the temporary accounts after revocation. The trigger definer retains necessary table rights.

Wait for running and exit 0. Sign in as admin at [Python + TS](http://127.0.0.1:18081/login) and open plans and performances. Empty lists are expected. Move recovery.key from %LOCALAPPDATA%\AIIS\PW to verified offline custody. Keep key.protected, state, evidence, images and volumes. Schedule certificate rotation before one year. Generic performance needs no legacy profile. Optional field connections remain disabled. Keep both sites local.

## Operate

Drain upstream writes and reconcile outstanding requests first. Run each command only after the previous one succeeds. Python uses pwpython with single-schema CRUD. C# uses pwapp with CRUD and VerifyFull by default.

```powershell
.\pw.ps1 stop
if ($LASTEXITCODE -eq 0) { .\pw.ps1 start-csharp }
```

Sign in again at [C# + JS](http://127.0.0.1:18082/login). With approved test writes, compare a plan created in Python by task number, status and time. Empty lists and health probes alone cannot establish interoperability. Never replay uncertain writes.

```powershell
.\pw.ps1 stop
if ($LASTEXITCODE -eq 0) { .\pw.ps1 start-python }
```

After reboot use `.\pw.ps1 start` to resume the last pair. Only one pair runs at a time. For backup, stop, run `.\pw.ps1 backup`, retain the .pw package and digest separately from the key, then start. Backup captures shared data and C# JS configuration. Retain Python configuration and matching code separately. Recovery verifies an isolated database only. Shared installations reject single-pair update. Review both versions and use approved Python Alembic upgrades for existing databases.

On failure preserve the stage, exit code and redacted error. Follow [interruption handling](README.md) for migration, bootstrap-csharp or backup after confirming the process exited. Verify revocation and isolation. Never reinstall over state, delete volumes, stamp or patch tables by hand.
