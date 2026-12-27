# Permissions for Windows and Linux external MySQL deployments

[中文](permissions.zh-CN.md) · [Windows guide](windows/external.md) · [Linux guide](linux-prod.md)

## 1. Edit two files on the deployment host

Paths start at `platform-world`. Both `external.ps1` and `linux-prod.sh` follow these rules. Configure the selected pair and preserve existing branding. Create missing files with just the two settings shown below. Replace existing keys in place. Git ignores the local files.

| Pair | Page access | API actions |
|---|---|---|
| python-ts | `frontend-typescript/.env.production` | `backend-python/.env.docker.prod` |
| csharp-js | `frontend-javascript/.env.production` | `backend-csharp/.env.docker.prod` |

On Windows open the Python + TS files from `platform-world/deployment/windows`. Create missing files without a .txt suffix. On Linux edit the files above from `platform-world/deployment`.

```powershell
notepad ..\..\frontend-typescript\.env.production
notepad ..\..\backend-python\.env.docker.prod
```

**Frontend example**. Supervisors can open plans and performance. Operators can open performance only.

```dotenv
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list","performance.list"]'
VITE_OPERATOR_PAGE_ACCESS_JSON='["performance.list"]'
```

**Backend example**. Supervisors get plan and performance read/write actions. Operators get performance read access. External installers use `actions` and import only these two arrays from the backend file. For C# they populate Auth in private runtime.json. Leave database credentials, signing keys and module flags alone.

```dotenv
SUPERVISOR_API_PERMISSIONS_JSON='["plan.write","performance.write"]'
OPERATOR_API_PERMISSIONS_JSON='["performance.read"]'
```

Use single-line, case-sensitive JSON string arrays. Both roles default to empty grants on first deployment. Missing files or keys preserve the installed values on update. Use `[]` to revoke explicitly. For example set both operator entries to `'[]'` to remove all operator pages and actions. Before the first upgrade review existing files for old grants. Keep generated version files, base.env and Docker volumes untouched.

## 2. Apply or roll back

For first installation follow deploy and start in the guide. For an existing site, pause upstream traffic, drain writes and choose one row. Change both sides in one update to restore both in one rollback. Replace python-ts with csharp-js for C# + JS.

| Change | Win11 PowerShell | Linux Bash |
|---|---|---|
| Pages | `.\external.ps1 update-web python-ts` | `bash linux-prod.sh update-web python-ts` |
| Actions | `.\external.ps1 update-backend python-ts` | `bash linux-prod.sh update-backend python-ts` |
| Both | `.\external.ps1 update python-ts` | `bash linux-prod.sh update python-ts` |
| Previous release | `.\external.ps1 rollback python-ts` | `bash linux-prod.sh rollback python-ts` |

Updates build the selected components from the current checkout and apply pair .env.prod ports. Neither update-ports nor start reloads grants. A previously stopped pair stays stopped after checks. Start it when required. Check status, hard-refresh and sign in again. Verify menus and allowed reads using existing supervisor and operator accounts. Admin bypasses page checks. For 403 responses check actions, modules, role limits and business rules. Use existing user management for missing accounts.

Rollback restores the previous assets, runtime settings and ports. Review any permissions it might reinstate. Local env files, Git and data remain unchanged. Reconcile local files before the next update. Keep the site ca.pem for C# action changes. The installer creates a separate private configuration volume and reuses the log volume. Preserve previous dependencies.

## 3. Page IDs and action keys for both pairs

The table groups keys by domain. A dash means no dedicated counterpart. Page grants control navigation and routing. API requests still require authorization and can span domains. Page grants do not authorize acquisition writes, DAA, SMA, third-party credentials or admin-only APIs.

| Domain | Grantable page IDs | API actions |
|---|---|---|
| Plans | `plan.list` | `plan.read` · `plan.write` |
| Performance | `performance.list` | `performance.read` · `performance.write` |
| Monitoring | `monitor.temperature` · `monitor.drive` · `monitor.cleaning` | `monitor.read` |
| Equipment | `equipment.production-parameters` · `equipment.drive` · `equipment.temperature` · `equipment.cleaning` | `equipment.read` |
| Consumption | `monitor.energy` | `energy.consumption.read` |
| Energy prices | `auxiliary.price` | `energy.pricing.read` · `energy.pricing.write` |
| Shifts | `auxiliary.shift` | — |
| Scheduling (requires adoption) | `scheduling.calendar` · `scheduling.records` · `scheduling.config` | `scheduling.read` · `scheduling.write` · `scheduling.config` |
| Quality | `quality.list` · `quality.spc` · `quality.control` | `quality.read` · `quality.write` |
| Stops | `auxiliary.stop` | `maintenance.stop_records.read` · `maintenance.stop_records.write` |
| Maintenance | `maintenance.fault` · `maintenance.log` | `maintenance.records.read` · `maintenance.records.write` |
| Acquisition | `acquisition-data.realtime` · `acquisition-data.history` | — |
| Users | `system.user` | `user.read` · `user.write` |
| Projects | — | `project.read` · `project.write` |
| Dictionary | — | `system.dictionary.read` · `system.dictionary.write` |
| Control scopes (Python only) | — | `control_agent.scopes.read` |

**Administrator-only pages**. Keep these out of role arrays.

`plan.shared-fields` · `plan.local-fields` · `performance.shared-fields` · `performance.local-fields` · `quality.local-fields` · `maintenance.fields` · `maintenance.types` · `acquisition-data.sources` · `monitor.observations.admin` · `monitor.observations.data` · `equipment.observations.admin` · `equipment.observations.data` · `energy.observations.admin` · `energy.observations.data`

- `admin` can open enabled pages. Operator pages must be a subset of supervisor pages. Scheduling requires adoption. Grants never activate modules.
- `.write` and `.config` each imply `.read` in the same domain, independently. After expansion operator actions must be a subset of supervisor actions. Operators cannot receive effective `plan.write` or `user.write`.
- C# external runtime disables ControlAgent. Existing read-only mode, Daily write limits and admin-only rules still apply. For example user.write cannot enable user management writes on the C# production runtime.
