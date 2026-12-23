# C# backend development and isolated verification

[Python and C# backend configuration](../docs/backend-configuration-guide.md) is a reference for SharedDev field mapping only. Its anonymous Plan and standalone authentication instructions are obsolete. Follow the startup steps here.

[中文](README.zh-CN.md) · [ARCH-BE-028 r4](../plans/ARCH-BE-028-csharp-full-api-parity/spec.md)

The isolated C# candidate with all modules enabled covers 240 public operations in 54 groups, including 51 Integration operations. The API uses SharedDev exclusively and refuses DDL when tables are missing. Owner acceptance is pending. Frontends, live databases and field devices remain unchanged.

Both backends use the same MySQL database and tables in each environment. Keep no permanent second database. Only explicitly approved Python Alembic migrations may change the shared schema. C# uses EF Core to map existing tables without automatic creation, migration or a separate migration chain. Plans use `taskNo` mapped to `plan_main.task_no`. Verify target identity, permissions and required module structures without pinning routine access to a global revision.

## Fixed toolchain

SDK **10.0.403**, net10.0, runtime **10.0.14**; FastEndpoints/OpenApi 8.3.0, FluentValidation 12.1.1, EF Core/Relational 10.0.14, Oracle MySql.EntityFrameworkCore 10.0.12 / MySql.Data 26.10.0, Serilog.AspNetCore 10.0.0 / File 7.0.0 / Compact 3.0.0. Tests use Test SDK 18.11.0, MSTest 4.5.2, MVC Testing 10.0.14. Direct versions are centralized in [Directory.Packages.props](Directory.Packages.props); all three projects retain lock files. `global.json` disables roll-forward and preview. `NuGet.Config` clears inherited sources and uses only official nuget.org.

## Development startup

Missing User configuration exits with code 1. In an approved isolated HOME enable User and set `Modules:User:Store=SharedDev`. The Development User Secrets ID is `aiis-ics-arch-backend-dotnet-dev`. Never print, commit or reuse keys. Omit `Modules:Plan:Enabled`. The legacy value false has no effect and true prevents startup. Restart after changing module settings. The API ignores .env and never creates tables.

Use these dedicated loopback targets only in the corresponding authorized checks. TaskPlan requires `Modules:Task:Enabled=true` and optionally supports `Modules:PlanWorkflow:Enabled=true`. For FullApi, set `Urls` to the exact HTTP address shown.

| SharedDev:Isolation | MySQL | Database | Account | API |
| --- | --- | --- | --- | --- |
| TaskPlanDevelopment | 127.0.0.1:3327 | be026_dev | be026_dev_web | http://127.0.0.1:18108 |
| TaskPlanVerification | 127.0.0.1:3328 | be026_qa | be026_qa_web | http://127.0.0.1:18108 |
| FullApiDevelopment | 127.0.0.1:3329 | be028_dev | be028_dev_web | http://127.0.0.1:18128 |
| FullApiVerification | 127.0.0.1:3330 | be028_qa | be028_qa_web | http://127.0.0.1:18129 |

After locked restore run `dotnet run` here. Development only, HTTP on 127.0.0.1, default port 18108. [Swagger UI](http://127.0.0.1:18108/docs) uses /openapi.json, identical to /openapi/v1.json. GET /health only confirms liveness. Local stdout is compact text and logs/backend-*.jsonl contains JSON Lines. See [operations and access](../../contracts/pw-api-index.md).

Development uses concise console text. Compact JSON Lines apply to other environments’ stdout and all `logs/backend-*.jsonl`, rolling at 10MiB with five retained files. `LoggingOptions__Directory` changes the explicit log directory. The host flushes the log on shutdown. Requests log method, route and status. After successful commits, audit events record the operation, identity and outcome without raw request bodies, SQL parameters, passwords or connection strings.

## Full API isolation

1. Replace the isolation mode, target, account, server UUID and keys together in the SharedDev example below. Set `Urls` to the matching address in the table. Use only the dedicated database and account for this round and verify least privilege for each case. `SharedDev:AllowLogoutInsert` controls logout revocation inserts only. It does not restrict business writes.
2. Under `Modules`, set `Enabled=true` for each required module. In addition to User, the full set includes `Task`, `PlanWorkflow`, `Performance`, `Service`, `UserManagement`, `Project`, `SystemDictionary`, `Scheduling`, `Quality`, `Maintenance`, `Acquisition`, `Observation`, `Energy`, `ControlAgent` and `SchemaMaintenance`. PlanWorkflow requires Task, Performance requires PlanWorkflow and Energy requires Observation. Omitted flags leave modules off. Verify registration and request access separately.
3. Scheduling and acquisition also require their respective `Modules:Scheduling:Adopted` and `Modules:Acquisition:Adopted` settings. Requests are refused without adoption. Set `Modules:Acquisition:CredentialsFile` to a private absolute path for grants by consumer, PLC, DB and operation. For observation and energy, point `Observation:ProfileFile` to a private file outside the application directory. Its server and schema must match. Keep credential files out of source control and publish output.
4. Restart and inspect `/docs` and `/openapi.json` on the selected host. Use the [operation index](../../contracts/pw-api-index.md) to check 189 ordinary and 51 Integration operations. Verify session, role, source registration, lease and service credentials per operation. Tags do not grant access. Sessions are backend-specific. Submit each write once to one backend. Reconcile uncertain results by business key without retrying or switching backends.

PW209 reads schema status. PW210 and PW211 can report zero creations when every model table exists. The C# runtime refuses missing-table creation. Only a test double exercises successful creation. No setting grants DDL. Control agent, PLC and external integration checks use isolated synthetic inputs. They establish no field execution, production adoption or release approval. Business times use Shanghai time at their original precision. Control agent authorization expiries use UTC `Z`.

## Locked restore and database-free tests

```bash
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --configfile NuGet.Config --locked-mode
dotnet build AIIS.Backend.Api.csproj --no-restore
dotnet build tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --no-restore
dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
```

For Plan regression checks, verify that `GET /api/v1/plans` rejects unauthenticated requests and returns `taskNo` for authorized readers. Use `POST /api/v1/plans/upsert` for writes. The old `POST /api/v1/plans` is unavailable.

## Isolated authentication checks

[ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) enables login, current identity, refresh and logout only in the [test host](tests/AIIS.Backend.AuthHost/Program.cs). The API never loads the fixture. Changing frontend environment variables alone cannot enable authentication. Leave 5190 untouched and do not share databases or mix in Python. The host uses in-memory users, standard bcrypt and a fresh HS256 key per process. Access lasts 15 minutes and refresh lasts one day. Refresh tokens remain reusable. The original JS logout revokes only the current access token. Restarting clears accounts and revocations. Persistence, cross-instance revocation and shared identities are outside this check.

Prepare two private copies under the repository's `.local/<current-task>/`. Copy C# sources, projects, locks, NuGet.Config, global.json, the default appsettings.json without secrets and launch profile. Use pnpm with the original lock for the JS copy. Exclude .env and user configuration. In the C# copy, run the locked restores, builds and database-free tests above with isolated HOME, DOTNET_CLI_HOME, TMPDIR, NUGET_PACKAGES and a minimal PATH. The macOS checks also need Node 22, lsof, Playwright and Chrome. Set AUTH_JS to the JS copy, AUTH_PLAYWRIGHT to the installed Playwright module directory and AUTH_CHROME to the Chrome executable. Keep automation dependencies outside the project.

```sh
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
node tests/scripts/auth-check.mjs browser
```

The [script](tests/scripts/auth-check.mjs) checks HTTP contracts, the normal API without database access, then the original browser flow. It chooses free loopback ports, pipes four random passwords to each fixture, supplies isolated legacy or actions settings and stops its processes on exit. The browser run grants only temperature chart access and disables mocks and demo accounts. The test host exposes no device business endpoints. Verify the authentication flow only. Never retain HAR files, tokens or passwords.

## SharedDev authentication (isolated development only)

With only User enabled, the business routes are login, current identity, refresh and logout. Sign in separately on each backend and check legacy/actions grants per role. The standalone authentication store and its maintenance commands are retired. There is no fallback if SharedDev is missing.

Use only the approved round's private HOME. Replace all placeholders privately and pipe JSON into `dotnet user-secrets set --project AIIS.Backend.Api.csproj`. Never copy existing configuration or pass secrets as arguments. Restrict permissions because User Secrets are unencrypted. Leave the old UserDatabase and Auth signing settings empty. No SharedDev environment, command-line or appsettings overrides. Generate two independent random keys of at least 32 bytes each, Base64 encoded, dedicated to this database and instance group. Never reuse them across modes. Logout writes default to false. Valid logout in read-only mode returns 503. Set AllowLogoutInsert to true in the same section only for the isolated append account check.

```json
{
  "Modules": {"User":{"Enabled":true,"Store":"SharedDev"}},
  "SharedDev": {
    "Isolation":"Development",
    "ConnectionString":"Server=127.0.0.1;Port=3325;Database=be025_dev;User ID=be025_dev_ro;Password=<random hex>",
    "Database":"be025_dev","Account":"be025_dev_ro","ServerUuid":"<server UUID>",
    "SigningKeyBase64":"<signing>","BindingKeyBase64":"<binding>"
  }
}
```

The example above covers authentication only. Its verification round uses Verification, 3326, be025_qa and be025_qa_ro. Switch the account suffix to _web for append. Use only the five canonical connection fields once each, with no semicolon in the password. Run `dotnet run` with the Development profile at 127.0.0.1:18108. Each checkout verifies encryption, instance, schema, login and matched account names, strict mode, Shanghai session offset and both table definitions. TLS Required does not authenticate the certificate or host. Use trusted loopback only. The DBA must separately verify grant hosts, effective privileges and triggers. For authentication alone, grant SELECT on users and token_blacklist and add INSERT only on the latter for logout. Omitting Isolation restricts connections to 3307. Real reads and writes require separate approval.

Login uses column equality and tokens carry the stored spelling. Python UTF-8 bcrypt $2b$ (accepted cost 04–16) is limited to 72 bytes. The original JS also requires 6–20 characters. HS256 access lasts 900 seconds and refresh lasts 86400. Logout commits access first. No body leaves refresh valid. Only a valid same-identity refresh adds a second row. Second-step failure preserves the first commit. Only pw-cs- prefixed identifiers and Shanghai timestamps in seconds are stored. Recheck uncertain commits before assuming revocation.

Exact row reconstruction, backup restoration or reactivation may revive old credentials. Before restoring, resetting auto-increment or reimporting identities, stop all shared instances, rotate both keys and require login again. Block adoption if this cannot be guaranteed. Stay read-only until Python and external cleanup use Shanghai time without premature deletion. Retain active revocations and manage growth separately. To roll back, stop the service and remove shared activation settings. The Owner can revoke grants and rotate keys as needed. Never switch modes automatically.
