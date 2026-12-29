# Docker Dev on Mac, Windows 11 and Linux

[中文](linux-dev.zh-CN.md) · [Deployment](README.md) · [Configuration](docs/configuration.md) · [Troubleshooting](docs/troubleshooting.md)

[Open the current guide for all three platforms](docs/dev.md)

## First start

[Go to First start](docs/dev.md#first-start)

## Settings and updates

[Go to Settings and updates](docs/dev.md#settings-and-updates)

## Daily use

[Go to Daily use](docs/dev.md#daily-use)

## Existing environments

[Go to Existing environments](docs/dev.md#existing-environments)

## Linux Desktop login recovery

For existing Mac, Windows and Linux sites, run these commands in `platform-world/deployment`. A changed Engine ID or exit 255 after shutdown does not require a fresh install when the database and storage match.

```sh
node dev.mjs up python-ts
node dev.mjs status
```

Check that all three services are healthy and sign in at http://localhost:5191 on the host. For branding, save `VITE_SYSTEM_NAME_ZH_CN`, `VITE_SYSTEM_NAME_EN_US` and `VITE_BRAND_LOGO_FILE` in `../frontend-typescript/.env.docker.dev`. Put the image in `../frontend-typescript/src/assets/brand/` and specify only its filename. Run the same commands again. Enrollment persists.

**Optional login startup** is available for Linux Docker Desktop Python + TS named-volume sites. Trust the checkout and LAN first. Login runs local code and restores published ports.

1. Once all three services are healthy, run `node dev.mjs recovery enable --auto-start` once as the original user. Existing enrollment carries over.
2. Leave the services running, reboot and sign in to the same graphical desktop. The login item tries to start Desktop and waits about two minutes for readiness. It requires a user login.
3. Check the latest login result with `node dev.mjs recovery status` and live health with `node dev.mjs status`.

`node dev.mjs stop` suspends login startup. Resume with `node dev.mjs up python-ts`. Run `node dev.mjs recovery disable` to unregister without stopping services. See [troubleshooting](docs/troubleshooting.md#login-recovery-troubleshooting).
