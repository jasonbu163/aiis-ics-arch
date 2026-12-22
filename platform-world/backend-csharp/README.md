# C# Plan learning slice

Chinese: [README.zh-CN.md](README.zh-CN.md). Task authority: [ARCH-BE-008 r1](../../plans/ARCH-BE-008-csharp-backend-plan-slice/spec.md); Development evidence: [tasks](../../plans/ARCH-BE-008-csharp-backend-plan-slice/tasks.md).

This independent ASP.NET Core API writes MySQL directly through EF Core. It is a first learning slice, with three Plan operations and no login. Python remains the existing delivery path. This does not replace the authenticated frontend/backend or authorize shared databases, deployment, MES or PLC access.

## Fixed toolchain

SDK **10.0.403**, net10.0, runtime **10.0.14**; FastEndpoints/OpenApi 8.3.0, FluentValidation 12.1.1, EF Core/Relational 10.0.14, Oracle MySql.EntityFrameworkCore 10.0.12 / MySql.Data 26.10.0, Serilog.AspNetCore 10.0.0 / File 7.0.0 / Compact 3.0.0. Tests use Test SDK 18.11.0, MSTest 4.5.2, MVC Testing 10.0.14. Direct versions are centralized in [Directory.Packages.props](Directory.Packages.props); all three projects retain lock files. `global.json` disables roll-forward and preview. `NuGet.Config` clears inherited sources and uses only official nuget.org.

## One-time setup and local development

After the locked restores below, work in `platform-world/backend-csharp/` and check that 127.0.0.1:65534 is unused. This macOS zsh example uses synthetic credentials for Swagger without database access. It leaves User Secrets unchanged.

```sh
Database__ConnectionString='Server=127.0.0.1;Port=65534;Database=docs_demo;User ID=demo;Password=demo_only' dotnet run
```

If you used only .env, switch to the process variable above or save once below. The service ignores old files and Python keys and never migrates or deletes existing settings. With valid User Secrets, just run `dotnet run`. Save demo values only when there is no existing key to preserve.

Use the pinned SDK in `platform-world/backend-csharp/`. The project fixes ID `aiis-ics-arch-backend-dotnet-dev`. Skip init. Substitute values only for an authorized isolated development database.

```sh
dotnet user-secrets set 'Database:ConnectionString' 'Server=127.0.0.1;Port=65534;Database=docs_demo;User ID=demo;Password=demo_only' --project AIIS.Backend.Api.csproj
dotnet run
```

Expect EnvironmentVariables for the one-off command and UserSecrets after saving. Open the logged /docs URL. For conflicts, preserve existing services and use `dotnet run -- --urls http://127.0.0.1:28108` or `URLS=http://127.0.0.1:28108 dotnet run` with a configured connection. Application Urls can override host ASPNETCORE_URLS. Only HTTP 127.0.0.1 ports 1–65535 are allowed. Future Docker deployment will inject DOTNET_ENVIRONMENT, URLS and Database__ConnectionString at runtime. Never package credentials or mount developer Secrets. Container binding remains separate.

Follow MySql.Data quoting rules for semicolons, quotes and other special characters. Commands may enter shell history. Prefer a secure local input tool piping JSON to `dotnet user-secrets set --project AIIS.Backend.Api.csproj` via stdin. Never share values or print them with list. The per-user project store is unencrypted and stays outside source and deployment artifacts. Save once, then use `dotnet run` in new terminals. Let the first run rebuild to embed the ID.

The sole HTTP profile overrides DOTNET_ENVIRONMENT and ASPNETCORE_ENVIRONMENT with Development. Use `dotnet run --no-launch-profile` or the DLL to retain external environment selection, defaulting to Production when unset. Production and Staging skip development secrets. Supply deployed credentials through deployment configuration. Precedence from highest to lowest is command line, environment (e.g. `Database__ConnectionString`), Development User Secrets, appsettings.{Environment}.json, appsettings.json, host fallback. Explicit empty values win.

The default connection is empty. For `configuration_invalid` / `database_configuration_invalid` and exit 1, check the reported key, environment, overrides, Server, Database, User ID and Password. Connection and command timeouts must both be five seconds. Binding is loopback HTTP only, default `http://127.0.0.1:18108`. Startup and the checks below do not verify database connectivity.

```bash
curl --fail http://127.0.0.1:18108/health
curl --fail http://127.0.0.1:18108/openapi/v1.json
```

See [historical read-only observations and current differences](../../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md#5-历史数据库核对与当前差异). Never directly reuse the Python database or SQLAlchemy URL. First reconcile plans.coil_no and plan_main.task_no, authentication, writer ownership and historical time semantics. Business time uses Asia/Shanghai. Creation requires both session and global zones to be +08:00 or Asia/Shanghai with a 28800-second offset. SYSTEM may cause 503 plan_database_unavailable.

`Modules__Plan__Enabled=false` removes all three actual routes and their OpenAPI entries after restart. Static manifest assembly rejects duplicate IDs, missing dependencies and route collisions; registration opens no connection. FastEndpoints caches registration within a process, so the disabled test uses a separate real process, matching the restart contract. `/health` is liveness only.

Development uses concise console text. Compact JSON Lines apply to other environments’ stdout and all `logs/backend-*.jsonl`, rolling at 10MiB with five retained files. `LoggingOptions__Directory` changes the explicit log directory. Host shutdown disposes/flushed sinks. Stable events include request ID, validation/transaction/commit outcomes and created plan ID, without DTO bodies, SQL parameters, passwords or connection strings. Reads are quiet except failures.

## Locked restore and database-free tests

```bash
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --configfile NuGet.Config --locked-mode
dotnet build AIIS.Backend.Api.csproj --no-restore
dotnet build tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --no-restore
dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
```

## Explore without a database

C# serves [Swagger UI](http://127.0.0.1:18108/docs) only in Development. In all environments `GET /openapi.json` and `GET /openapi/v1.json` return the same v1 document. These operations are anonymous. Disabling Plan and restarting leaves only Service.

| Tag | HTTP | operationId |
| --- | --- | --- |
| Plan | GET `/api/v1/plans` | `AIISBackendappPlanEndpointsListPlansEndpoint` |
| Plan | GET `/api/v1/plans/{id}` | `AIISBackendappPlanEndpointsGetPlanEndpoint` |
| Plan | POST `/api/v1/plans` | `AIISBackendappPlanEndpointsCreatePlanEndpoint` |
| Service | GET `/health` | `GetServiceHealth` |

1. Run the locked restores and build above. With existing valid development settings use `dotnet run`. For a database-free demo in Bash or zsh in this directory, replace the placeholder with an unused local TCP port verified to have no listener. This override applies to one command and leaves User Secrets intact.

   ```bash
   Database__ConnectionString='Server=127.0.0.1;Port=<unused-port>;Database=docs_demo;User ID=demo;Password=demo_only' dotnet run --no-restore
   ```

2. Open `http://127.0.0.1:18108/docs`. Swashbuckle.AspNetCore.SwaggerUI 11.0.1 serves local assets. For 404 check the Development launch profile. If only Service appears, check the Plan switch and restart. Expand Service to see the GET /health example `{"status":"alive"}`.
3. Expand the Plan list GET, click Try it out, change pageSize from 20 to 101 and click Execute. Expect HTTP 422, code 422, errorCode `plan_invalid_request` and errors containing pageSize and pagination_range. This fails before database access. Invalid nonpositive IDs also return 422. Valid IDs and normal pagination require a database.
4. **POST writes to the database. Inspect its example only during this demo.** Coil conflicts return 409. For 503 with `plan_write_outcome_unknown`, search by coilNo and verify exact matches before retrying. Stop with Ctrl+C.

## API contract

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

## Persistence and known differences

A scoped DbContext maps only the25-column `plans` table and its four named indexes. Service owns SaveChanges/commit/rollback; persistence helpers never commit. Create performs a parameterized canonical precheck, obtains one database CURRENT_TIMESTAMP and sets both time columns explicitly, then inserts and confirms commit. There are no EF migrations, startup DDL, schema creation or seeds. Alembic remains the existing schema authority; [plans.sql](tests/infra/plans.sql) is only the explicitly applied disposable test fixture.

Same raw coil concurrent requests produce one success/one conflict under `ix_plans_coil_no`. Sequential ASCII case/outer-space variants conflict through database lower(trim(...)). Non-ASCII casefold/collation equivalence is limited to the fixed test collation; different raw strings with equal canonical form are **not** guaranteed atomic uniqueness when the existing unique key does not cover them. No canonical column/index, advisory lock, new table or exactly-once claim is added. Cross-request pagination is not a snapshot.

Python differences are deliberate: no authentication; strict camelCase/unknown/null/type/storage validation; semantic HTTP statuses and unified errors; `success` message; Shanghai offset output; stable ID tie-breaker. Existing Python authentication, schema and UTC domains remain untouched. C# is not a drop-in wire replacement.

Commit acknowledgement loss is not simulated or claimed proven. A failure after commit was attempted returns `plan_write_outcome_unknown`, never blindly retries or promises rollback. A caller that loses the response must query the coil/content before creating another plan. Reliable idempotency/receipt handling is a future task.

## Disposable MySQL B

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

[ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) enables login, current identity, refresh and logout only in the [test host](tests/AIIS.Backend.AuthHost/Program.cs). Normal `dotnet run` still exposes anonymous Plan operations. Changing frontend environment variables alone cannot enable authentication. Leave 5190 untouched and do not share databases or mix in Python. The host uses in-memory users, standard bcrypt and a fresh HS256 key per process. Access lasts 15 minutes and refresh lasts one day. Refresh tokens remain reusable. The original JS logout revokes only the current access token. Restarting clears accounts and revocations. Persistence, cross-instance revocation and shared identities are outside this check.

Prepare two private copies under the repository's `.local/ARCH-BE-023/`. Copy C# sources, projects, locks, NuGet.Config, global.json, the default empty-connection appsettings.json and launch profile. Use pnpm with the original lock for the JS copy. Exclude .env and user configuration. In the C# copy, run the locked restores, builds and database-free tests above with isolated HOME, DOTNET_CLI_HOME, TMPDIR, NUGET_PACKAGES and a minimal PATH. The macOS checks also need Node 22, lsof, Playwright and Chrome. Set AUTH_JS to the JS copy, AUTH_PLAYWRIGHT to the installed Playwright module directory and AUTH_CHROME to the Chrome executable. Keep automation dependencies outside the project.

```sh
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
node tests/scripts/auth-check.mjs browser
```

The [script](tests/scripts/auth-check.mjs) checks HTTP contracts, the normal API without database access, then the original browser flow. It chooses free loopback ports, pipes four random passwords to each fixture, supplies isolated legacy or actions settings and stops its processes on exit. The browser run grants only temperature chart access and disables mocks and demo accounts. The chart cannot load until device options are implemented. Verify the authentication flow only. Never retain HAR files, tokens or passwords.
