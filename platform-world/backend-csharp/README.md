# C# authentication, task fields and plans

[中文](README.zh-CN.md) · [ARCH-BE-026 r2](../plans/ARCH-BE-026-csharp-task-fields-plan/spec.md)

The API requires explicit User configuration. Task exposes six field operations on dedicated SharedDev loopback targets. PlanWorkflow depends on Task and adds seven operations. Anonymous Plan remains a test fixture only. No frontend or live database has switched.

Both backends use the same MySQL database and tables in each environment. Keep no permanent second database. Only explicitly approved Python Alembic migrations may change the shared schema. C# uses EF Core to map existing tables without automatic creation, migration or a separate migration chain. BE-024 initialization is for isolated verification only. Never apply it to the shared database or connect the anonymous BE-008 `plans.coil_no` slice directly to `plan_main.task_no`. Verify target identity, permissions and required module structures without pinning routine access to a global revision.

## Fixed toolchain

SDK **10.0.403**, net10.0, runtime **10.0.14**; FastEndpoints/OpenApi 8.3.0, FluentValidation 12.1.1, EF Core/Relational 10.0.14, Oracle MySql.EntityFrameworkCore 10.0.12 / MySql.Data 26.10.0, Serilog.AspNetCore 10.0.0 / File 7.0.0 / Compact 3.0.0. Tests use Test SDK 18.11.0, MSTest 4.5.2, MVC Testing 10.0.14. Direct versions are centralized in [Directory.Packages.props](Directory.Packages.props); all three projects retain lock files. `global.json` disables roll-forward and preview. `NuGet.Config` clears inherited sources and uses only official nuget.org.

## Development startup

Missing User configuration exits with code 1. In a dedicated approved HOME choose isolated authentication (024) or SharedDev (025) as described below. The Development User Secrets ID is `aiis-ics-arch-backend-dotnet-dev`. Never print, commit or reuse keys. Omit `Modules:Plan:Enabled` or set it to false. Restart after changing module settings. The API ignores .env and never creates tables.

For 026 use the SharedDev example below. In an empty isolated secrets store replace the entire target, instance UUID and keys. Enable User with Store SharedDev and clear legacy Database, UserDatabase and Auth signing settings. Set `Modules:Task:Enabled=true` and optionally `Modules:PlanWorkflow:Enabled=true`. Both default to false. A mismatched target or PlanWorkflow alone fails startup. Enable AllowLogoutInsert only for logout tests on synthetic data.

| SharedDev:Isolation | Server | Database | Account |
| --- | --- | --- | --- |
| TaskPlanDevelopment | 127.0.0.1:3327 | be026_dev | be026_dev_web |
| TaskPlanVerification | 127.0.0.1:3328 | be026_qa | be026_qa_web |

After locked restore run `dotnet run` here. Development only, HTTP on 127.0.0.1, default port 18108. [Swagger UI](http://127.0.0.1:18108/docs) uses /openapi.json, identical to /openapi/v1.json. GET /health only confirms liveness. Local stdout is compact text and logs/backend-*.jsonl contains JSON Lines. See [operations and access](../../contracts/pw-api-index.md).

Development uses concise console text. Compact JSON Lines apply to other environments’ stdout and all `logs/backend-*.jsonl`, rolling at 10MiB with five retained files. `LoggingOptions__Directory` changes the explicit log directory. The host flushes the log on shutdown. Requests log method, route and status. After successful commits, audit events record the operation, identity and outcome without raw request bodies, SQL parameters, passwords or connection strings.

## Locked restore and database-free tests

```bash
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --configfile NuGet.Config --locked-mode
dotnet build AIIS.Backend.Api.csproj --no-restore
dotnet build tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --no-restore
dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
```

## Legacy 008 fixture (historical isolated tests only)

### API contract

| Method | Path | Result |
| --- | --- | --- |
| POST | `/api/v1/plans` | HTTP200 after confirmed commit, complete PlanOut |
| GET | `/api/v1/plans/{id}` | Positive Int32 ID; HTTP200 or404, invalid ID422 |
| GET | `/api/v1/plans` | `page=1`, `pageSize=20` (1–100), optional `coilNo`, `grade`, `materialStatus`, `status` |

Minimum create JSON:

```json
{"coilNo":"EXAMPLE-001","grade":"G","spec":"S","weight":"1.2300","thickness":"0.123","width":"10.00"}
```

The [approved field table](../../plans/ARCH-BE-008-csharp-backend-plan-slice/spec.md#6-创建-dto-的精确合同) defines all 21 input fields, required/default/null rules and precision. JSON must be a flat, case-sensitive camelCase object. Unknown/duplicate keys, snake_case, invalid Unicode and wrong types fail422. Only `remark` permits null. Decimal accepts invariant number or decimal-string/exponent syntax and checks raw nonzero excess scale before parsing; extra trailing zeros are accepted. String length counts Unicode scalars. Priority accepts integer tokens only. Original coil text is preserved; Python-strip semantics apply only to validation.

Success is `{code,message:"success",data,timestamp}`. PlanOut has25 fields; Decimal is a string with fixed scale4/3/2, timestamps are database `DATETIME(0)` calendar values rendered `YYYY-MM-DDTHH:mm:ss+08:00`; GET does not refresh `updatedAt`. Response `timestamp` is Unix milliseconds. List data is `{items,total,page,pageSize,totalPages}`, ordered `created_at DESC,id DESC`. Empty/out-of-range pages retain true totals. Offset beyond Int32 fails422. `coilNo` uses parameterized LIKE contains, preserving `%`/`_` wildcard semantics; other filters use database collation equality. Empty filters are ignored, unknown query keys (including priority/sort) have no function.

Errors are `{code,message,data:null,errorCode,timestamp,errors?}` with stable keys:422 `plan_invalid_request`/`plan_invalid_coil_no`,409 `plan_coil_already_exists`,404 `plan_not_found`,503 `plan_database_unavailable`/`plan_write_outcome_unknown`,500 `plan_internal_error`; non-JSON415 uses `plan_invalid_request`. Unknown routes and unsupported methods retain ordinary404/405 semantics. No update/delete/XLSX/maintenance/authentication routes exist.

### Persistence and known differences

A scoped DbContext maps only the25-column `plans` table and its four named indexes. Service owns SaveChanges/commit/rollback; persistence helpers never commit. Create performs a parameterized canonical precheck, obtains one database CURRENT_TIMESTAMP and sets both time columns explicitly, then inserts and confirms commit. There are no EF migrations, startup DDL, schema creation or seeds. Alembic remains the existing schema authority; [plans.sql](tests/infra/plans.sql) is only the explicitly applied disposable test fixture.

Same raw coil concurrent requests produce one success/one conflict under `ix_plans_coil_no`. Sequential ASCII case/outer-space variants conflict through database lower(trim(...)). Non-ASCII casefold/collation equivalence is limited to the fixed test collation; different raw strings with equal canonical form are **not** guaranteed atomic uniqueness when the existing unique key does not cover them. No canonical column/index, advisory lock, new table or exactly-once claim is added. Cross-request pagination is not a snapshot.

Python differences are deliberate: no authentication; strict camelCase/unknown/null/type/storage validation; semantic HTTP statuses and unified errors; `success` message; Shanghai offset output; stable ID tie-breaker. Existing Python authentication, schema and UTC domains remain untouched. C# is not a drop-in wire replacement.

Commit acknowledgement loss is not simulated or claimed proven. A failure after commit was attempted returns `plan_write_outcome_unknown`, never blindly retries or promises rollback. A caller that loses the response must query the coil/content before creating another plan. Reliable idempotency/receipt handling is a future task.

### Disposable MySQL B

The following historical ARCH-BE-008 environment requires separate authorization and lies outside local configuration checks.

Use a new private `/private/tmp/arch-be008-sdk-<nonce>/` tool root, with SDK under `sdk/` and private `cli-home/`, `nuget-packages/`, `nuget-http-cache/`. Do not reuse another task's writable tools. The approved macOS arm64 archive is [official SDK10.0.403](https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.403/dotnet-sdk-10.0.403-osx-arm64.tar.gz); verify its SHA512 against [official release metadata](https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json) before extraction. Recorded digest and actual commands are in the root task. Do not change global PATH or user SDK configuration.

All project commands run from this directory:

```bash
cd /path/to/aiis-ics-arch/platform-world/backend-csharp
export BE008_TOOL_ROOT='/private/tmp/arch-be008-sdk-<nonce>'
export BE008_DOTNET="$BE008_TOOL_ROOT/sdk/dotnet"
export DOTNET_CLI_HOME="$BE008_TOOL_ROOT/cli-home"
export NUGET_PACKAGES="$BE008_TOOL_ROOT/nuget-packages"
export NUGET_HTTP_CACHE_PATH="$BE008_TOOL_ROOT/nuget-http-cache"
export DOTNET_GENERATE_ASPNET_CERTIFICATE=false DOTNET_CLI_TELEMETRY_OPTOUT=1
"$BE008_DOTNET" --version
"$BE008_DOTNET" restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
"$BE008_DOTNET" restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
"$BE008_DOTNET" build AIIS.Backend.Api.csproj --no-restore
"$BE008_DOTNET" test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
```


Only the explicitly approved ARCH-BE-008 resources may be used: Compose project `aiis-arch-be008`, container `aiis-arch-be008-mysql`, network `aiis-arch-be008-net`, volume `aiis-arch-be008-mysql-data`, official `mysql:8.4.6`, `127.0.0.1:13388`, database `arch_be008_plan`. All three resources carry task/runId labels. Unknown same-name resources or occupied ports stop preparation; no fallback address/database is chosen.

```bash
# Requires explicit B approval and the private fixed SDK exports above.
BE008_RUN_ROOT=$(mktemp -d /private/tmp/arch-be008-run-XXXXXXXX)
chmod 700 "$BE008_RUN_ROOT"
tests/scripts/run-mysql-tests.sh prepare --run-root "$BE008_RUN_ROOT"
tests/scripts/run-mysql-tests.sh test --run-root "$BE008_RUN_ROOT"
```

Bare script prints help only. `prepare` requires an empty owned0700 directory, generates0600 random credential files, verifies fixed resources/version/empty schema/timezone, applies only the plans fixture and grants app INSERT/SELECT. The separate fixture account manages synthetic tests in this one database. No root project env is read. `test` verifies the manifest and labels, executes real MySQL category tests and records independent SELECT output. Tests include explicit stop/start recovery; commands never use global prune/build or another project.

After evidence persistence, the coordinator verifies ownership and API/PID/port dependencies, then runs the explicit cleanup command with `BE008_COORDINATOR_CLEANUP_CONFIRMED=<manifest-runId>`; it verifies all three resources disappeared. Verification records evidence and hands cleanup to the coordinator. Fresh QA uses a new empty instance. SDK/cache/log/secret directories are inventoried and removed only when no later evidence/runtime dependency remains. See root tasks for real failures, resource ownership and current handoff; source/build/testing does not imply QA, final acceptance or production readiness.

## Isolated authentication checks

[ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) enables login, current identity, refresh and logout only in the [test host](tests/AIIS.Backend.AuthHost/Program.cs). The API never loads the fixture. Changing frontend environment variables alone cannot enable authentication. Leave 5190 untouched and do not share databases or mix in Python. The host uses in-memory users, standard bcrypt and a fresh HS256 key per process. Access lasts 15 minutes and refresh lasts one day. Refresh tokens remain reusable. The original JS logout revokes only the current access token. Restarting clears accounts and revocations. Persistence, cross-instance revocation and shared identities are outside this check.

Prepare two private copies under the repository's `.local/ARCH-BE-023/`. Copy C# sources, projects, locks, NuGet.Config, global.json, the default empty-connection appsettings.json and launch profile. Use pnpm with the original lock for the JS copy. Exclude .env and user configuration. In the C# copy, run the locked restores, builds and database-free tests above with isolated HOME, DOTNET_CLI_HOME, TMPDIR, NUGET_PACKAGES and a minimal PATH. The macOS checks also need Node 22, lsof, Playwright and Chrome. Set AUTH_JS to the JS copy, AUTH_PLAYWRIGHT to the installed Playwright module directory and AUTH_CHROME to the Chrome executable. Keep automation dependencies outside the project.

```sh
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
node tests/scripts/auth-check.mjs browser
```

The [script](tests/scripts/auth-check.mjs) checks HTTP contracts, the normal API without database access, then the original browser flow. It chooses free loopback ports, pipes four random passwords to each fixture, supplies isolated legacy or actions settings and stops its processes on exit. The browser run grants only temperature chart access and disables mocks and demo accounts. The chart cannot load until device options are implemented. Verify the authentication flow only. Never retain HAR files, tokens or passwords.

## Persistent User on an isolated MySQL 8.4 instance

[Scope](../plans/ARCH-BE-024-csharp-persistent-auth/spec.md). Use this only for the approved purpose. Personal use requires separate C approval. Never reuse Python, 3307, existing instances, data or credentials. Run from this project root with the locked SDK and Docker Desktop. B uses an isolated source copy and a fresh HOME, DOTNET_CLI_HOME and TMPDIR under the task directory for each round. Exclude .env, personal settings and previous outputs. Never run both rounds together.

Choose N, DB and P from exactly one row. The last row requires separate authorization.

| | N | DB | P |
| --- | --- | --- | --- |
| B DEV | aiis-be024-dev | aiis_csharp_auth_check_dev | be024_dev |
| B QA | aiis-be024-qa | aiis_csharp_auth_check_qa | be024_qa |
| C | aiis-csharp-dev | aiis_csharp_dev | cs_dev |

### 1. Preflight and start

Use a local Unix socket or Windows named pipe only. In a separate Docker terminal with the confirmed local context, check names and listeners first. Stop for unknown ownership, a remote target or any collision. On Windows use Get-NetTCPConnection. Set N to the exact resource name. ROOT_FILE must be a fresh absolute path in a private directory outside the source tree. B uses its own task directory. Keep the file for restarts. Use independent secrets for each account.

```sh
docker context show
docker context inspect --format '{{.Endpoints.docker.Host}}'
docker ps -a --format '{{.Names}}'
docker volume ls
docker network ls
lsof -nP -iTCP:3310 -iTCP:18108 -iTCP:5192 -sTCP:LISTEN
docker image inspect mysql:8.4.6 --format '{{.RepoDigests}}'
```

```sh
umask 077
( set -C; openssl rand -hex 32 > "${ROOT_FILE:?}" ) || exit 1
docker volume create "${N:?}-data"
docker network create "$N-net"
docker run -d --name "$N" --network "$N-net" -p 127.0.0.1:3310:3306 \
  -v "$N-data:/var/lib/mysql" -v "$ROOT_FILE:/run/secrets/root:ro" \
  -e MYSQL_ROOT_PASSWORD_FILE=/run/secrets/root mysql:8.4.6 --default-time-zone=+08:00 --skip-log-bin
docker port "$N"
docker exec -i "$N" sh -c 'MYSQL_PWD=$(cat /run/secrets/root) mysql -N -e "SELECT VERSION(),@@server_uuid,@@global.time_zone; SHOW DATABASES"'
```

Record the digest, loopback mapping, instance UUID and +08:00. Wait for startup if necessary. Stop if DB already exists. Only the new instance initializer may provision it. Feed the following SQL to the command below through a secure input generator. Substitute DB and P everywhere, escape every underscore in DB as \_ only in the database-wide grant, and generate separate random hex passwords in memory for each placeholder. Never pass secrets in arguments, history or logs. Keep credentials in a private vault. Do not grant global privileges. Use SHOW GRANTS for each account to compare against these statements.

```sh
docker exec -i "$N" sh -c 'MYSQL_PWD=$(cat /run/secrets/root) exec mysql --default-character-set=utf8mb4'
```

```sql
CREATE DATABASE `DB` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
CREATE USER 'P_schema'@'%' IDENTIFIED BY '<schema>' REQUIRE SSL;
GRANT CREATE ON `DB_ESCAPED`.* TO 'P_schema'@'%';
GRANT CREATE,SELECT,INSERT ON `DB`.auth_history TO 'P_schema'@'%';
SHOW GRANTS FOR 'P_schema'@'%';
```

### 2. Apply 001

Each command reads the purpose-specific connection string (hidden), then the independently recorded UUID. Use only the five fields below. TLS is required, both timeouts are five seconds. Check must report the correct target and auth_pending 001. Apply asks again for the exact database name and UUID, on separate lines. Check again for auth_current 001. A mismatch, partial DDL or drift requires manual diagnosis. Do not drop, repair or retry blindly. Stop other DDL writers throughout. Every check or apply requires a separate confirmation by the new instance initializer. Confirm database and UUID first for apply. After acquiring the lock the command prints a multiline query starting with SELECT UPPER and ending with a semicolon. Keep it waiting. In a separate terminal the initializer verifies N, DB and UUID again, runs the command below, pastes the entire current query and presses Ctrl+D. Return only the single uppercase digest to the waiting process. Initial apply asks again after DDL and before writing history. Run the new query for that step.

```sh
docker exec -i "${N:?}" sh -c 'MYSQL_PWD=$(cat /run/secrets/root) exec mysql -N -B -D "$1"' sh "${DB:?}"
```

Only root@localhost on the container socket should execute this. The query binds the nonce, actual database, instance, lock holder, executor and counts of tables, views, triggers, routines and events. Expect all zero before installation and only four tables afterward. Missing, stale, wrong-target or extra-object results stop the command. The digest relies on honest execution by the trusted initializer and cannot attest against fabrication. Never supply initializer credentials to maintenance or Web.

```text
Server=127.0.0.1;Port=3310;Database=DB;User ID=P_schema;Password=<schema>
```

```sh
dotnet run -- auth-schema check
dotnet run -- auth-schema apply 001
dotnet run -- auth-schema check
```

Only after success, the initializer runs the next grants via the same secure channel. The final three statements are for B only. Never create a fixture account for C.

```sql
CREATE USER 'P_init'@'%' IDENTIFIED BY '<init>' REQUIRE SSL;
CREATE USER 'P_web'@'%' IDENTIFIED BY '<web>' REQUIRE SSL;
CREATE USER 'P_prune'@'%' IDENTIFIED BY '<prune>' REQUIRE SSL;
GRANT SELECT, INSERT (username,name,password_hash,role) ON DB.auth_users TO 'P_init'@'%';
GRANT INSERT ON DB.auth_initialization TO 'P_init'@'%';
GRANT SELECT ON DB.auth_users TO 'P_web'@'%';
GRANT SELECT,INSERT ON DB.auth_revocations TO 'P_web'@'%';
GRANT SELECT,DELETE ON DB.auth_revocations TO 'P_prune'@'%';

CREATE USER 'P_fixture'@'%' IDENTIFIED BY '<fixture>' REQUIRE SSL;
GRANT SELECT, DELETE, INSERT (username,name,password_hash,role,active,phone,email,created_at), UPDATE (role,active) ON DB.auth_users TO 'P_fixture'@'%';
GRANT SELECT,INSERT,DELETE ON DB.auth_revocations TO 'P_fixture'@'%';
```

For an existing validation database using the previous grants, stop Web and inspect SHOW GRANTS. Only if the earlier table-wide grants exist, run the revocations below and then repeat just the two column-specific auth_users grants above. Skip REVOKE for new installations. The second line is B only. Confirm neither account can supply or update id or identity_id. Both are database-generated. Preserve 001 and existing rows. Earlier tokens lack the numeric binding and require a fresh login.

```sql
REVOKE INSERT ON DB.auth_users FROM 'P_init'@'%';
REVOKE INSERT,UPDATE ON DB.auth_users FROM 'P_fixture'@'%';
```

### 3. Initialize and start

Run `dotnet run -- auth-admin init`. Supply the P_init connection and UUID, then username, display name and the same hidden password twice. No surrounding whitespace in the username. Use a random password of at most 72 UTF-8 bytes. The original JS requires 3–20 characters for usernames and 6–20 for passwords. Expect auth_maintenance_success init only once. The initializer can verify one row in auth_initialization and one active admin in auth_users using counts only. Deleting the user never reopens initialization.

With a fresh isolated HOME or after personal approval, use a private local generator to pipe this JSON to `dotnet user-secrets set --project AIIS.Backend.Api.csproj`. Replace placeholders before sending. Generate a fresh 32-byte random key per database and encode as Base64. Keep the same key and permission settings across instances. Check for key collisions privately first. Abort on any existing key. No list, command-line secrets, screenshots or commits. The store is unencrypted. Never include maintenance credentials or change Plan credentials.

```json
{
  "Modules:User:Enabled": "true",
  "Modules:Plan:Enabled": "false",
  "UserDatabase:InstanceId": "<server_uuid>",
  "UserDatabase:ConnectionString": "Server=127.0.0.1;Port=3310;Database=DB;User ID=P_web;Password=<web>",
  "Auth:SigningKeyBase64": "<base64>"
}
```

```sh
dotnet run
```

Development only. Open http://127.0.0.1:18108/docs. Check four User operations plus health. Login, authorize with the access value, call me, logout with an empty body, repeat me for 401 and clear authorization. Health indicates liveness only. Database outages return 503. Access lasts 900 seconds and refresh 86400. Logout without a body leaves refresh usable. Send refreshToken to revoke both. Default actions grants supervisor user.read and operator no permissions. Permission arrays are JSON strings. Restart all instances for changes. Legacy uses system. Both modules enabled exits 1. Disabling User prevents startup.

Periodically run `dotnet run -- auth-revocations prune` with P_prune and UUID. Expect auth_pruned with expired count in batches up to 500. Stop Web with Ctrl+C. For the assigned instance only, use `docker stop "$N"`. Preserve the volume and secrets until authorized cleanup. Remove temporary overrides to return to previous settings. Never switch Plan on automatically.

For B only, [the browser check](tests/scripts/persistent-auth-check.mjs) requires a synthetic operator named operator, the original isolated JS with its locked dependencies and no .env, AUTH_CHECK_ROUND=dev or qa, AUTH_PLAYWRIGHT and AUTH_CHROME as above. From JS run the following command. From the C# root feed the synthetic password privately via stdin to `node tests/scripts/persistent-auth-check.mjs`. Expect browser OK. Stop Vite with Ctrl+C. An unported observation-options request can return 404.

```sh
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["monitor.temperature"]' VITE_OPERATOR_PAGE_ACCESS_JSON='["monitor.temperature"]' \
VITE_FRONTEND_MOCK_ENABLED=false VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false \
VITE_APP_PORT=5192 VITE_PROXY_TARGET=http://127.0.0.1:18108 VITE_API_BASE_URL=/api/v1 \
pnpm dev --host 127.0.0.1 --strictPort
```

## SharedDev authentication (isolated development only)

[Scope](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md). With Task and PlanWorkflow off, the 025 mode registers just the four authentication operations above and health. Python owns users and Alembic schema changes. This mode has no shared maintenance, initialization, migration, cleanup or Plan route. Sign in separately on each backend and compare legacy/actions per role before adoption. Health checks only prove liveness. Remove shared settings before changing modes.

Use only the approved round's private HOME. Replace all placeholders privately and pipe JSON into `dotnet user-secrets set --project AIIS.Backend.Api.csproj`. Never copy existing configuration or pass secrets as arguments. Restrict permissions because User Secrets are unencrypted. Leave the old UserDatabase and Auth signing settings empty. No SharedDev environment, command-line or appsettings overrides. Generate two independent random keys of at least 32 bytes each, Base64 encoded, dedicated to this database and instance group. Never reuse them across modes. Logout writes default to false. Valid logout in read-only mode returns 503. Set AllowLogoutInsert to true in the same section only for the isolated append account check.

```json
{
  "Modules": {"User":{"Enabled":true,"Store":"SharedDev"},"Plan":{"Enabled":false}},
  "SharedDev": {
    "Isolation":"Development",
    "ConnectionString":"Server=127.0.0.1;Port=3325;Database=be025_dev;User ID=be025_dev_ro;Password=<random hex>",
    "Database":"be025_dev","Account":"be025_dev_ro","ServerUuid":"<server UUID>",
    "SigningKeyBase64":"<signing>","BindingKeyBase64":"<binding>"
  }
}
```

Verification uses Verification, 3326, be025_qa and be025_qa_ro. Switch the account suffix to _web for append. Use only the five canonical connection fields once each, with no semicolon in the password. Run `dotnet run` with the Development profile at 127.0.0.1:18108. Each checkout verifies encryption, instance, schema, login and matched account names, strict mode, Shanghai session offset and both table definitions. TLS Required does not authenticate the certificate or host. Use trusted loopback only. The DBA must separately verify grant hosts, effective privileges and triggers. Grant SELECT on users and token_blacklist, adding only INSERT on the latter for writes. Omitting Isolation restricts connections to 3307. Real reads and writes require separate approval.

Login uses column equality and tokens carry the stored spelling. Python UTF-8 bcrypt $2b$ (accepted cost 04–16) is limited to 72 bytes. The original JS also requires 6–20 characters. HS256 access lasts 900 seconds and refresh lasts 86400. Logout commits access first. No body leaves refresh valid. Only a valid same-identity refresh adds a second row. Second-step failure preserves the first commit. Only pw-cs- prefixed identifiers and Shanghai timestamps in seconds are stored. Recheck uncertain commits before assuming revocation.

Exact row reconstruction, backup restoration or reactivation may revive old credentials. Before restoring, resetting auto-increment or reimporting identities, stop all shared instances, rotate both keys and require login again. Block adoption if this cannot be guaranteed. Stay read-only until Python and external cleanup use Shanghai time without premature deletion. Retain active revocations and manage growth separately. To roll back, stop the service and remove shared activation settings. The Owner can revoke grants and rotate keys as needed. Never switch modes automatically.
