# Python + TS operations and troubleshooting

[中文](python-typescript-operations.zh-CN.md) · [Development](python-typescript-development.md) · [Docker](../deployment/python-typescript/README.md) · [Standalone](../deployment/standalone/python-typescript/README.md)

## Check a running deployment

Identify the active project, release, published ports and database first. Perform only authorized checks. A working login page alone verifies static delivery.

| Environment | Browser | Health | Database from Python |
| --- | --- | --- | --- |
| Host development | `http://127.0.0.1:5191/login` | `http://127.0.0.1:8000/health` | `127.0.0.1:3307` |
| Docker development | Same default browser and API ports | Direct backend `/health` | `host.docker.internal:3307` |
| Production from source | `http://127.0.0.1/login` | Web `/api/v1/health` or backend `:8000/health` | Separate production endpoint |
| Standalone container Web | `http://127.0.0.1:18080/login` | Web `/api/v1/health` | Site endpoint in `backend/.env` |

1. Check the configured address. With Nginx, refresh a nested route and request a deliberately absent file under `/assets/`. Expect a working SPA and a 404 with `Cache-Control: no-store` respectively.
2. Confirm HTTP 200 from health. The container Nginx template rewrites `/api/v1/health` to `/health`. Use the direct API health address with Vite. Health does not query MySQL.
3. Sign in as the intended role. Compare the HTTP status, business `code` and `errorCode` or `error_code`. Check a known record in an authorized module and verify the site and time range. Avoid test writes to a shared database.
4. For acquisition, check the PLC and DB selectors, realtime list, history summary and a full detail separately. An administrator can also check Source Configuration. Only test an adopted integration.

## Locate the fault

| Symptom | Next check |
| --- | --- |
| Refused connection or 502 | Check process and port, Vite `VITE_PROXY_TARGET` or Nginx `backend:8000`. After backend replacement check upstream resolution. |
| Login works but menus are missing | Check the role, page grants and adopted modules in the actual build. Restart Vite after env changes. Rebuild static assets after public input changes. |
| 401 or 403 | Check the active login origin and account for 401. For 403 check permissions and PLC scope. Keep credentials private. |
| Health succeeds but many queries fail | Verify database identity and reachability **from Python**, current account grants and the latest applicable migration. Check whether container settings override the host profile. |
| Only one acquisition view returns 503 | Use the [read dependency table](../backend-python/app/plc_facts/README.md#read-dependencies). Check which request failed before planning a migration. |
| Empty list or malformed response | A successful empty result means no matches for the current filters. A failed request gives no count. Check filters, expiry, server version and payload completeness. |
| Save interrupted or receipt inconsistent | For source registration use [Check registry](../../docs/acquisition-data-guide.md#web-recovery). Keep the input and avoid another submission. |

The [Docker dev template](../deployment/python-typescript/docker-compose.dev.yml) explicitly disables task integration, observation, PLC facts and the projection runner. It clears host profile and consumption credential paths. For enabled acquisition use the configured host Python service. Review [container profile limitations](../deployment/README.md#assemble-the-site-directory) before adopting an integration in production.

## Logs

For host development use the API terminal and `backend-python/logs/api.log` or `api-error.log` under the configured log directory. For source Docker run the relevant pair from `platform-world/deployment/`. Keep any port overrides used at startup.

```sh
docker compose -f python-typescript/docker-compose.dev.yml ps
docker compose -f python-typescript/docker-compose.dev.yml logs --tail 50 backend frontend
```

```sh
docker compose -f python-typescript/docker-compose.prod.yml ps
docker compose -f python-typescript/docker-compose.prod.yml logs --tail 50 backend frontend
```

For standalone check `logs/backend/` and the [site commands](../deployment/standalone/python-typescript/README.md#start-offline). Correlate Shanghai time, endpoint and status with `acquisition_read_failed` and `plc_facts_target_not_ready`. Record operation, stage and sanitized reason where available. Exclude tokens, database identifiers, raw SQL, samples and full configuration from support messages.

## Update and recover

- **Frontend**. Save the working files and build inputs. Publish new hashed assets first and `index.html` last. Retain the old assets for open sessions and rollback. Keep the mounted directory in place. If its identity changes, recreate the Web container with the correct mount. Verify deep links and cache headers again.
- **Backend or configuration**. Save the current image reference and private settings securely. Verify API and schema compatibility, roll out the matching version, check the proxy and repeat the read checks. For standalone keep `--no-build --pull never`. Recreate services when replacing mounted files or changing mappings. Restore the previous compatible set if the checks fail.
- **Database**. Back up before the approved migration and rehearse recovery in isolation. Follow the [acquisition maintenance guide](../backend-python/scripts/plc_facts_maintenance/README.md) for affected tables. Preserve writes made after the backup. If compatibility is unclear stop the cutover and escalate. Never use `down -v`, edit revision rows or restore over live data to clear an error.
