# Docker Dev on Mac, Windows 11 and Linux

[中文](linux-dev.zh-CN.md) · [Deployment](README.md) · [Configuration](docs/configuration.md) · [Troubleshooting](docs/troubleshooting.md)

[Open the current guide for all three platforms](docs/dev.md)

## First start

[Go to First start](docs/dev.md#first-start)

## Settings and updates

### Routine updates on an existing Fangde Linux site

For an installed Python + TS Docker Dev site, use the original account and checkout. In `platform-world/deployment/`, run `git status --short --branch` to confirm a clean `main` branch. Check `origin` and the scope of the update. Pause writes, run each command in order and stop on any failure.

```sh
./dev.sh stop
git pull --ff-only origin main
./dev.sh up python-ts
node dev.mjs status
```

Expect `running healthy` for MySQL, backend and frontend. For the same pair with unchanged settings and images, `up` can reuse the original containers and database. Do not repeat `create`. For dependency or Dockerfile changes, use `./dev.sh rebuild python-ts` in place of the startup command as described in [settings and updates](docs/dev.md#settings-and-updates). Review any schema migration separately first. `up` leaves the existing schema unchanged.

## Daily use

[Go to Daily use](docs/dev.md#daily-use)

## Existing environments

[Go to Existing environments](docs/dev.md#existing-environments)

To start an existing Python + TS site manually on Mac, Windows or Linux, run these commands in `platform-world/deployment`. A changed Engine ID or exit 255 after shutdown does not require a fresh install when the database and storage match. When verifying login recovery, skip to the next section to preserve the latest login result.

```sh
node dev.mjs up python-ts
node dev.mjs status
```

Check that all three services are healthy and sign in at http://localhost:5191 on the host. For branding, save `VITE_SYSTEM_NAME_ZH_CN`, `VITE_SYSTEM_NAME_EN_US` and `VITE_BRAND_LOGO_FILE` in `../frontend-typescript/.env.dev`. Put the image in `../frontend-typescript/src/assets/brand/` and specify only its filename. Run the same commands again. Enrollment persists.

## Linux Desktop login recovery

**Optional login startup** is available for Linux Docker Desktop Python + TS named-volume sites. Trust the checkout and LAN first. Login runs local code and restores published ports.

1. Once all three services are healthy, run `node dev.mjs recovery enable --auto-start` once as the original user. Existing enrollment carries over.
2. Leave the services running, reboot and sign in to the same graphical desktop. The login item tries to start Desktop and waits about two minutes for readiness. It requires a user login.
3. After login, run these checks in the original deployment directory before attempting any manual start.

```sh
node dev.mjs recovery status
node dev.mjs status
```

The first command reports enrollment and the most recent operation. Check that `last.time` matches this login and that `last.action=login`, `last.stage=complete` and `last.ok=true`. The second command reports live status for all three containers. See the [Fangde reboot results](docs/troubleshooting.md#fangde).

`node dev.mjs stop` suspends login startup. Resume with `node dev.mjs up python-ts`. Run `node dev.mjs recovery disable` to unregister without stopping services. See [troubleshooting](docs/troubleshooting.md#login-recovery-troubleshooting).
