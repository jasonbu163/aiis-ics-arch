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

For a healthy Python + TS Dev site with named volumes only. Open `platform-world/deployment` as the original user. Trust the checkout and LAN first. Login executes checkout code and restores existing port exposure. Both features default to off. Enable Docker Desktop startup at sign-in and keep `desktop-linux` selected. No unattended boot.

| Action | Command | Expected result |
| --- | --- | --- |
| Enroll once | `node dev.mjs recovery enable --auto-start` | Record three original containers and install a personal login item without interruption |
| After reboot and desktop login | `node dev.mjs recovery status` | Check auto mode, intent, login item and last result |
| Verify once Desktop is ready | `node dev.mjs status` | MySQL, backend and frontend healthy. Sign in at the original address and check existing data |
| Stop deliberately | `node dev.mjs stop` | Save stopped intent before stopping. Even a failed stop blocks login startup |
| Restore manually | `node dev.mjs recover python-ts` | Original containers become healthy in order and running intent resumes |
| Manual mode only | `node dev.mjs recovery enable` | Remove login item and keep intent |
| Turn both off | `node dev.mjs recovery disable` | Keep services and data unchanged |

For updates use `node dev.mjs up python-ts`, which can build or replace applications. Recovery never builds. For an engine ID change alone or MySQL exit 255 on an initialized site without recovery, try the usual startup command once as described in [daily use](docs/dev.md#daily-use). On failure or missing Compose V1 see [troubleshooting](docs/troubleshooting.md#login-recovery-troubleshooting). Avoid repeating installation.

If status shows `autoBlocked: true`, login startup failed or was interrupted. Later logins skip automatic retries. Review [troubleshooting](docs/troubleshooting.md#login-recovery-troubleshooting) before running `node dev.mjs recover python-ts`. Recovery of all three services clears the block.
