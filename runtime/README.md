# Local runtime data

[中文](README.zh-CN.md) · [PW storage and recovery](../platform-world/deployment/docs/storage.md)

Keep only these two README files in Git. Let the PW launcher create the private
site directories under `runtime/`.

| Directory | Purpose |
| --- | --- |
| `platform-world/dev/` | Development stack configuration, credentials and storage registration |
| `platform-world/database-only/` | Standalone database configuration, credentials and storage registration |

New sites default to a bind mount from the site's `mysql/` directory to
`/var/lib/mysql` inside the container. Sites using a named volume keep their
MySQL data in Docker. A fresh checkout does not migrate an existing database.

On macOS and Linux, the top-level `runtime/` may be `0755`. Only its owner may
write to it. Keep private directories at `0700`. On Windows, restrict access to
the operator, SYSTEM and Administrators. Never commit credentials, keys, logs or data.

Deleting the checkout or running `git clean -fdx` can erase local state. Before
cleanup, make a consistent database backup and save the private configuration,
registration and required Docker volumes. Encrypt the backups, store them off
the host and verify recovery. Avoid copying live MySQL files.
