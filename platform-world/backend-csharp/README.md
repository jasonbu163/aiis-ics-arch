# C# backend development and isolated verification

[Fresh installation without a proxy on Mac, Windows 11 and Linux](../deployment/docs/install.md)

Use this directory’s [Docker Dev](.env.dev.example) and [managed Prod](.env.prod.example) examples for optional `.env.dev` and `.env.prod` values. See [configuration](../deployment/docs/configuration.md).

[Chinese mirrors and official sources on Mac, Windows 11 and Linux](../deployment/docs/sources.md)

Production with external MySQL, select one pair with CRUD by default · [Win11](../deployment/windows/external.md) · [Linux](../deployment/docs/linux-prod.md)

[Windows 11 installation · Python + TS and C# + JS on one database](../deployment/windows/shared.md) · Install once and run one pair at a time. Both default to single-schema CRUD.

[JS and C# on Windows x64](../deployment/docs/windows-csharp.md) covers self-contained ZIP builds, integrity checks, external configuration and rollback. Native Windows validation needs separate approval.

[Python and C# backend configuration](../docs/backend-configuration-guide.md) is a reference for SharedDev field mapping only. Its anonymous Plan and standalone authentication instructions are obsolete. Follow the startup steps here.

[中文](README.zh-CN.md) · [ARCH-BE-028 r4](../plans/ARCH-BE-028-csharp-full-api-parity/spec.md)

The isolated C# candidate with all modules enabled covers 240 public operations in 54 groups, including 51 Integration operations. The development API uses SharedDev and refuses DDL when tables are missing. Owner acceptance is pending. The isolated candidate does not authorize field access.

Both backends use the same MySQL database and tables in each environment. Keep no permanent second database. Only explicitly approved Python Alembic migrations may change the shared schema. C# uses EF Core to map existing tables without automatic creation, migration or a separate migration chain. Plans use `taskNo` mapped to `plan_main.task_no`. Verify target identity, permissions and required module structures without pinning routine access to a global revision.

## Deployment entry point

The [same-origin Docker guide](../deployment/csharp-javascript/README.md) and [external configuration template](../deployment/csharp-javascript/runtime.example.json) share the following rules. Obtain approval for each target and operation before deployment.

- Set `AIIS_RUNTIME_CONFIG` to an absolute path to `runtime.json` outside the package with `ca.pem` alongside it. The deployment entry ignores User Secrets, .env, stdin and command-line configuration. Give the runtime read access to the private files and write access to a separate `logs/` under the application directory. On Windows restrict the private directory and files to the runtime identity, SYSTEM and Administrators. In Linux containers use the dedicated UID, directory mode 0700, file mode 0400 or 0600 and a read-only mount. Avoid links. Restart and sign in again after changes.
- Set `Runtime.Account` to the application user and an exact IP or canonical network, e.g. `pwapp@172.30.248.0/28`. Use only Server, Port, Database, User ID and Password in the connection string. The server certificate must match the host under VerifyFull. Every connection checks instance UUID, schema, account origin, direct grants and Shanghai session time. Production scripts specify Daily with single-schema SELECT, INSERT, UPDATE and DELETE. Explicit ReadOnly or an omitted mode in older configurations allows SELECT only. Escape underscores in schema grants. Roles, delegation and extra grants are prohibited. The key custodian should generate two independent random keys of at least 32 bytes each and Base64 encode them for signing and binding.
- Retain the module fields and set each boolean. User and Service are required. Use actions permissions for enabled modules and keep operator grants within supervisor grants. The local business route limits still apply. ReadOnly denies logout and business writes. If no administrator exists, use the approved initialization process and preserve existing users. Optional `"Profiles":{"Observation":"observation.json"}` selects a sibling [sanitized projection](Configuration/LocalObservationCatalog.cs) with schema, instance and read-scope checks. An empty object logs `catalog_unavailable` and limits catalog-dependent equipment, monitoring and energy queries. A missing or invalid explicitly configured file prevents startup.
- Both .NET environment names must agree. Only the container entry with the image marker and `--aiis-container` can bind HTTP 18108 on all container interfaces. Host deployment requires Production and loopback 18108. Deployment stdout and files use JSONL. Production disables Swagger UI and OpenAPI. Internal `GET /health` confirms liveness. Internal `GET /ready` checks target, grants, required columns and an active administrator through read-only queries. Expect 200 on success and 503 or startup refusal on failure. The probe is outside the business contract.

## Independent local startup (activation and cutover require separate approval)

For the verified macOS arm64 source host only. Keep the joint launcher until cutover. Stop the current instance before switching. This entry needs the SDK below and existing dedicated User Secrets. It runs without Python or a virtual environment.

1. In `platform-world/backend-csharp/`, confirm that `~/.local/share/aiis/ARCH-BE-025-r5/.microsoft/usersecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json` already exists. Use owner-only directories (0700 from ARCH-BE-025-r5), a 0600 file and no links. HOME stays unchanged. Stop on missing or conflicting settings. Never copy keys. Keep SharedDev, LocalBusinessDevelopment, separate SigningKeyBase64 and BindingKeyBase64 and AllowLogoutInsert disabled.
2. Once authorized, create `.local-business.json` here following the [non-secret example](.local-business.json.example). Run `chmod 600 .local-business.json`. Select one source. For native, supply verified boolean values for `schedulingAdopted`, `plcFactsV2Enabled` and `observationEnabled`, and both role action arrays. Empty lists and disabled flags illustrate the format and do not reflect current values. Base actions, order and adoption must match existing grants. For observation, optionally set `observationProfileFile` to a private, owner-held 0600 absolute file outside the repo with no links. Use only the [validated non-secret projection](Configuration/LocalObservationCatalog.cs). Exclude producer keys and digests.
3. For compatibility, use only `{"source":"compatibility"}`. Only API_PERMISSION_MODE, SUPERVISOR_API_PERMISSIONS_JSON, OPERATOR_API_PERMISSIONS_JSON, SCHEDULING_ADOPTED, PLC_FACTS_V2_ENABLED, OBSERVATION_ENABLED and OBSERVATION_PROFILE_FILE are parsed as single-line literals from the sibling backend-python/.env. Use actions and JSON arrays. No execution, interpolation, other settings or automatic fallback. Missing or mismatched catalogs report `catalog_unavailable` and leave independent reads available. Alternatively use only `{"source":"env"}` and the same seven keys in this directory’s [sample](.env.example) with `chmod 600 .env`. Missing input or conflicting sources fail. Dedicated Secrets remain mandatory.
4. Run `dotnet run` interactively. After read-only preflight, expect `local_read_only` and [health](http://127.0.0.1:18108/health). Start [JS](../frontend-javascript/README.md) separately. For authorized real submissions, stop the API with Ctrl+C and personally run `dotnet run -- --local-mode=daily`. Check for `local_daily`. Restart without arguments to restore read-only mode and sign in again. Logout and saves may commit changes. Restart cannot undo them. Never retry an unknown outcome.
5. Stop both processes and move both selectors outside the projects to restore the original entries. Do not mix stdin, reuse occupied ports or override protected keys. Ordinary settings follow CLI, process environment, dedicated Secrets, development JSON and base JSON in descending priority.

### Database selection for both source launchers

Keep one application account and the existing dedicated User Secrets. Set `SharedDev:ConnectionString` with exactly `Server`, `Port` (1–65535, including 3307), `Database`, `User ID` and `Password`. Match `SharedDev:Database`, `Account` and the independently verified `ServerUuid`. Keep the API on `127.0.0.1:18108`. Storage type does not affect the connection. No automatic fallback occurs.

- Only literal `127.0.0.1` without a CA uses TLS Required. It encrypts traffic without authenticating the server. Use it only on a trusted host.
- For one canonical IPv4 address or DNS name (including `localhost`), set `SharedDev:SslCaPath` in the same Secrets to an absolute path to a trusted CA PEM outside the repository, owned by the current user, mode 0600, without links. Supplying it on loopback also selects VerifyFull. Do not add TLS options to the connection string or override these fields through environment variables or CLI. IPv6 literals are rejected. AAAA-only hosts remain unverified.
- Before external use, separately verify reachability, the actual driver handshake, chain, validity and matching IP or DNS SAN, including rejection of the wrong identity. Stop if verification fails. Each connection checks TLS, instance, schema, both usernames, strict SQL, Shanghai time and transaction state. Daily mode requires a writable instance.
- Each process checks `users` and `token_blacklist` once in a read-only transaction and rolls back. The launcher's separate check returns `target_schema_catalog_ok` or `catalog_unavailable` (exit 4 for restricted catalog access). Modules check dependencies on use. Startup does not certify grants or all database objects. Before adoption have the DBA verify allowed origins, effective role grants and triggers. Limit SELECT to the target schema and add only necessary INSERT, UPDATE and DELETE for daily use. After planned changes, recheck affected paths before resuming writes.

## Shared local development (original joint launcher)

Use this entry only on the approved macOS development host. Run from the repository root with the SDK below, the existing uv-synced Python environment, Node 22 and the official JS dependencies installed with the pnpm lockfile. The dedicated HOME at `~/.local/share/aiis/ARCH-BE-025-r5` must already have private Development User Secrets, independent signing material and LocalBusinessDevelopment isolation. Stop if missing. Never copy Python credentials or configuration. This entry is separate from the isolated test hosts below.

```sh
(cd platform-world/backend-csharp && dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config && dotnet build tests/AIIS.Backend.Tests -c Release --no-restore)
PY=platform-world/backend-python/.venv/bin/python
LOCAL=platform-world/backend-csharp/scripts/local_business.py
"$PY" -IB "$LOCAL" read-only
```

- No arguments prints help. Replace `read-only` with `check` for configuration and read-only database preflight alone. Use read-only by default. For real submissions the owner explicitly runs `"$PY" -IB "$LOCAL" daily` in an interactive terminal. Run one mode at a time and keep both ports exclusive.
- The launcher selects page and action settings and pipes a validated observation catalog projection to C#. Dependent features are restricted if unavailable. The official JS project runs through the Vite development API with Vue, page access validation and a fixed proxy. Automatic environment loading, mocks and demo accounts are disabled. Open [JS](http://127.0.0.1:5190/). Relative `/api/v1` goes only to the loopback Release API on 18108. Home and health 200 plus anonymous me 401 confirm connectivity only.
- Older accounts may still have broad grants. Daily actions and logout can write real data. Never dual-write, retry unknown outcomes or resubmit via another backend.
- Save work and wait for pending requests to finish. Press Ctrl+C in the owning terminal to stop both services. Once both ports are free, restore with `"$PY" -IB "$LOCAL" read-only`. Sign in again after every restart. Returning to read-only cannot undo committed data.

## Fixed toolchain

SDK **10.0.403**, net10.0, runtime **10.0.14**; FastEndpoints/OpenApi 8.3.0, FluentValidation 12.1.1, EF Core/Relational 10.0.14, Oracle MySql.EntityFrameworkCore 10.0.12 / MySql.Data 26.10.0, Serilog.AspNetCore 10.0.0 / File 7.0.0 / Compact 3.0.0. Tests use Test SDK 18.11.0, MSTest 4.5.2, MVC Testing 10.0.14. Direct versions are centralized in [Directory.Packages.props](Directory.Packages.props); all three projects retain lock files. `global.json` disables roll-forward and preview. `NuGet.Config` clears inherited sources and defaults to Huawei Cloud. Use --source to select nuget.org.

## Development startup

Missing User configuration exits with code 1. In an approved isolated HOME enable User and set `Modules:User:Store=SharedDev`. The Development User Secrets ID is `aiis-ics-arch-backend-dotnet-dev`. Never print, commit or reuse keys. Omit `Modules:Plan:Enabled`. The legacy value false has no effect and true prevents startup. Restart after changing module settings. This isolated entry ignores .env and never creates tables.

Use these dedicated loopback targets only in the corresponding authorized checks. TaskPlan requires `Modules:Task:Enabled=true` and optionally supports `Modules:PlanWorkflow:Enabled=true`. For FullApi, set `Urls` to the exact HTTP address shown.

| SharedDev:Isolation | MySQL | Database | Account | API |
| --- | --- | --- | --- | --- |
| TaskPlanDevelopment | 127.0.0.1:3327 | be026_dev | be026_dev_web | http://127.0.0.1:18108 |
| TaskPlanVerification | 127.0.0.1:3328 | be026_qa | be026_qa_web | http://127.0.0.1:18108 |
| FullApiDevelopment | 127.0.0.1:3329 | be028_dev | be028_dev_web | http://127.0.0.1:18128 |
| FullApiVerification | 127.0.0.1:3330 | be028_qa | be028_qa_web | http://127.0.0.1:18129 |

After locked restore run `dotnet run` here. Development only, HTTP on 127.0.0.1, default port 18108. [Swagger UI](http://127.0.0.1:18108/docs) uses /openapi.json, identical to /openapi/v1.json. GET /health only confirms liveness. Local stdout is compact text and logs/backend-*.jsonl contains JSON Lines. See [operations and access](../../contracts/pw-api-index.md).

Local source Development uses concise console text. Compact JSON Lines apply to other environments’ stdout and all `logs/backend-*.jsonl`, rolling at 10MiB with five retained files. `LoggingOptions__Directory` changes the explicit log directory. The host flushes the log on shutdown. Requests log method, route and status. After successful commits, audit events record the operation, identity and outcome without raw request bodies, SQL parameters, passwords or connection strings.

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
