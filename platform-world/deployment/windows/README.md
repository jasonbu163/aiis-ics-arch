# Windows installation and operations

[Mac, Windows 11 and Linux Docker Dev with shared internal MySQL](../docs/dev.md)

**[Windows 11 with existing MySQL · initialize an empty pw_ics and deploy](external.md)**

[Windows 11 installation · Python + TS and C# + JS on one database](shared.md) · Install once and run one pair at a time. Both default to single-schema CRUD.

[中文](README.zh-CN.md) · [Manual installation](../docs/windows.md) · [Private profiles and adoption](../../docs/python-typescript-operations.md) · [Development evidence](../../plans/ARCH-PW-006-windows-python-web-operations/tasks.md)

Use this entrypoint for one new dedicated installation. Existing databases and manual stacks cannot be adopted. Python + TS (default) and Python + JS have separate Mac rehearsals. Windows 11 hardware, Windows Server and field operation require separate approval and verification. C# + JS and C# + TS have offline Web builds and Compose checks only. PowerShell, both backend images and live integration remain pending. Only one frontend and one business backend may be online. There is no automatic backend switch or replay.

The Mac rehearsal excluded GitHub access. Its snapshot changed only the Dockerfile uv copy source to a verified PyPI Linux ARM64 uv 0.7.8 binary. The version matches, but provenance and artifact identity differ. The original GHCR image and Windows x64 build remain unverified. The production Dockerfile is unchanged.

The single-pair install and update procedures below exclude shared installations.

## Python installation

1. As the intended operator on an approved Windows 11 x64 host, prepare PowerShell 7.4+, Git, Node 22.19.0, pnpm 11.11.0 and Docker Desktop running Linux containers. Select local desktop-linux and remove Docker context and host overrides. Compose must support !reset and !override. Preload mysql:8.4.6 and the Nginx digest from the [production template](../python-typescript/docker-compose.prod.yml). The [production Dockerfile](../../backend-python/Dockerfile) needs pinned Python and uv images and access to locked dependencies. Leave at least 3 GiB on the system disk plus adequate Docker, build, data and backup capacity. Reserve 127.0.0.1:18081.
2. Obtain specific authorization for this host and a new empty instance. The startup setting log-bin-trust-function-creators=ON persists across restarts. During initial migration only, a subnet-bound migrator gets direct target-schema SELECT, SHOW VIEW, TRIGGER and EVENT plus target-schema DDL/DML. After revocation its locked identity keeps only the table grants needed for trigger execution. Routine pwapp has SELECT, INSERT, UPDATE and DELETE in one schema. Stop without explicit authorization.
3. Prepare a clean checkout of the approved commit and enter its script directory. Run **one** install command. Confirm the displayed HEAD with the approved full SHA, then type APPROVED to confirm the privileges. Enter an admin password at the masked prompt (12–20 characters, at most 72 UTF-8 bytes). Keep it in a credential vault. Never include secrets in commands, scripts or logs.

```powershell
Set-Location C:\src\aiis-ics-arch\platform-world\deployment\windows
.\pw.ps1 install
# Alternative for JS
.\pw.ps1 install -Backend python -Frontend js
```

4. Move %LOCALAPPDATA%\AIIS\PW\recovery.key to secure offline custody after checking readability. Keep key.protected under the current user's DPAPI protection. This private root holds state, versions, logs, migration JSONL and backups. Restrict Docker administration. Do not share this directory, add links, upload configuration or modify live files. Installation creates only admin. Never reinstall to reset credentials. After running and exit 0 open http://127.0.0.1:18081, sign in and check authorization and /api/v1/health. Only Web publishes a loopback port.
5. Python scheduling, observation and acquisition follow the enabled manifests. Review [access before upgrading](../docs/configuration.md#before-upgrading-python). Task mapping and consumers still require configuration. Production uses /api/v1 with mocks and demo accounts off. Supervisor and operator have no default page or API grants.

## C# installation and recovery differences

1. Use the same host tools, free loopback port, disk and new-instance approvals as above. Check spare Docker network capacity before each run, including a candidate and a separate recovery network. Stop on exhaustion. Keep the build path ASCII without spaces because a JS module test fails on encoded paths. Preload the frozen pnpm store, MySQL, the [production proxy](../csharp-javascript/docker-compose.prod.yml), the audited BE-021 application and Python maintenance images. No image download or backend build is part of this flow.
2. Outside Git, copy [images.example.json](images.example.json) to `%LOCALAPPDATA%\AIIS\PW-images.json` beside the PW directory. Enter the approved 40-character commit, two distinct full local image IDs and matching Linux platform. Verify provenance independently against the release record. Image metadata checks cannot prove origin. Keep both IDs identical across frontend trials.
3. Choose **one** command per new root, `.\pw.ps1 install -Backend csharp -Frontend js` or `.\pw.ps1 install -Backend csharp -Frontend ts`. Confirm the revision and grants, then supply the administrator password when prompted. Default Daily requires DAILY confirmation for single-schema CRUD. Optional ReadOnly grants SELECT only. Only listed actions are available. ReadOnly cannot persist logout. No user administration writes, machine writes or controls. The Python migration account is temporary. Bootstrap uses separate SELECT and INSERT on users without password reset. Check revocation and denied login before admitting traffic.
4. Only Web binds to loopback. Check the printed URL, /api/v1/health, anonymous 401, sign-in and /plan/list refresh. Readiness stays private. [BE-021 configuration](../csharp-javascript/README.md) uses a source-bound account with REQUIRE SSL and VerifyFull for mysql. A one-year per-instance CA and server certificate require planned renewal before expiry. Keep the server key in the MySQL TLS volume. Runtime and CA files use the app UID and 0400 in a read-only 0700 volume. Inspect redacted Shanghai JSONL in the writable 0700 log volume and stdout. Docker retains five 10m files. Protect site secrets, offline recovery key and archives separately.
5. Use the pending format below with the same frontend keys. C# accepts only SCHEDULING_ADOPTED, ACQUISITION_ADOPTED and the two API permission arrays as strings. Match scheduling across layers. Actions and pages default empty for supervisor and operator. Only observation.json with a matching SHA256, schema and server UUID is supported. Without it site observation data is unavailable. Update preserves mode, combination and both audited image IDs. Re-login after key rotation or rollback. Stop on incompatible changes or unresolved writes.
6. For recovery append `csharp js Daily` or `csharp ts ReadOnly` as applicable to the Node command below, matching the original frontend and mode exactly. Both images are required. The new instance receives new credentials, keys, CA and UUID. Check maintenance rows, permissions and authenticated reads after restart. The C# probe performs no business writes. Never replay a request with unknown outcome.

## Daily operations

Use the same account from a folder containing pw.ps1 and its companion files. After a system restart run start. The original checkout location is unnecessary. Run one command at a time and inspect $LASTEXITCODE. Schedule downtime for stop, backup and update. Pause upstream producers and reconcile pending writes first.

```powershell
.\pw.ps1 start
.\pw.ps1 stop
.\pw.ps1 backup
.\pw.ps1 update
```

- start uses existing IDs for MySQL, the selected backend and Web. It checks UUID, clock, schema, health, index and proxy. stop drains Web before stopping the backend and database. Repeated starts and stops preserve data.
- backup uses a temporary local account for schema, rows and triggers. The package includes app configuration, private files, versions, grants and digests. Publication under backups/*.pw follows revocation and an AES-256-GCM decryption check. Record the SHA256, time and version. Keep off-host copies separate from the key. A local copy alone cannot protect against host loss. The in-memory dump currently has a 256 MiB child-output limit. Plan larger backups separately. On error check space, key, identity and initial service state before retrying.
- Run update from a new approved checkout and confirm the full HEAD and current admin password. An unchanged build and configuration are a no-op. The candidate is built separately. Backend and migration file hashes, actual columns, indexes, constraints and triggers guard compatibility. Changed dependencies or data semantics require a separate review. Updates never migrate the database. After write suspension and backup the candidate must pass backend and sign-in checks before Web opens. Keep previous images, assets and configuration. A failed switch returns failure even after successful rollback to the compatible prior version. For unknown state, grants, schema or unresolved writes, keep writes paused and involve the DBA. Never clear volumes, overwrite live data with a backup, switch writers or replay unknown outcomes.
- Application logs under logs are JSONL with 10 MiB per file and 5 backups. Docker logs use 10m and max-file 5. Troubleshoot by Shanghai time, stage, request path and redacted error. Keep inspect output, environment, dumps and raw logs private.

## Python configuration updates

Create pending under the private root and provide settings.json and only the required private files. Missing API arrays preserve previous grants. Use [] to revoke. Values are strings, including JSON-encoded arrays. Each files entry maps an exact filename to the lowercase SHA256 of its bytes. No extra files or links. Run update, verify the result, then move pending away. Correct rejected candidates separately from live configuration.

```json
{"frontend":{},"backend":{},"files":{}}
```

- frontend accepts VITE_SUPERVISOR_PAGE_ACCESS_JSON, VITE_OPERATOR_PAGE_ACCESS_JSON and VITE_SCHEDULING_ADOPTED. Use page IDs from the selected manifest, with operator a subset of supervisor. Python actions separately validate SUPERVISOR_API_PERMISSIONS_JSON and OPERATOR_API_PERMISSIONS_JSON under backend.
- The [optional settings guide](../../docs/python-typescript-operations.md) maps TASK_INTEGRATION_ENABLED to task.json, OBSERVATION_PROFILE_FILE to obs.json (preferred over OBSERVATION_SCOPES_JSON). Remove obsolete plc.json from new candidates. Use consumers.json only for strong credential digests and exact consumer, PLC, DB and operation grants. The script copies them to a Linux volume with UID 0 matching the image, mode 0700 for the directory and 0600 for files, mounted read-only at /run/pw.
Generic performance needs no legacy profile. Preserve old performance.json configurations for separate review before updating existing sites. Follow the [operations guide](../../docs/python-typescript-operations.md) for optional acquisition, observation and task mapping.

## Isolated recovery and interruption

1. Stop producers and original writers. Reconcile changes since backup. Confirm the recorded digest, offline key and original backend image ID. Obtain approval for another dedicated empty instance and persistent trigger setting. Prepare an access-restricted parent directory. The destination below must be new.
2. From the script directory enter the actual paths and digest. Use masked input for the offline key and admin password at backup time.

```powershell
$package = Read-Host 'Absolute backup path'
$sha = Read-Host 'Recorded SHA256'
$destination = Read-Host 'Absolute new recovery directory'
$key = Read-Host 'Offline recovery key' -MaskInput
$admin = Read-Host 'Admin password at backup' -MaskInput
"$key`n$admin" | node .\recover.mjs $package $sha $destination APPROVED-NEW-INSTANCE
Remove-Variable key,admin
```

3. Wrong keys and damaged packages fail before resource creation. Success records verified-offline in recovery.json. Recovery rebuilds restricted users and trigger definers, verifies schema, per-table counts, plan and performance keys, user roles, transactional writes with rollback, sign-in and restart, then stops the new database. Reapprove private profiles for its new UUID, validate business keys and reconcile incremental writes before any separately approved cutover.
4. For a stale lock, verify the original process and its children have exited, preserve state.json and logs, then use stop. Isolate interrupted migrations, terminate sessions and verify revocation, account lock and migration evidence including migration-grants.txt. Keep disconnected instances isolated. Seal partially migrated volumes and obtain authorization for a new instance or restoration. Never remove state to reinstall, resume partial DDL, stamp or patch missing tables. Have an administrator investigate missing state, keys or resource mismatches.

For temporary accounts require zero sessions, USAGE only and a failed sign-in with MySQL 3118. Connection failures and other errors do not prove a lock. Keep traffic off if unconfirmed. After verifying that the interrupted process and children have exited, use stop for a migration, bootstrap or backup window. For an interrupted C# recovery still at restore, repeat the same recovery command and inputs against the matching recovery record. This only seals the instance and returns failure. It never resumes the import. The probe replaces the lost temporary password only after revocation while the account stays locked. Missing or inconsistent records require DBA review. Use a fresh approved destination for a new recovery. Preserve spaces in the password.
