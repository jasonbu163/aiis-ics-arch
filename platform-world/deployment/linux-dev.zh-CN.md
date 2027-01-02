# Mac、Win11、Linux 的 Docker Dev

[English](linux-dev.md) · [部署总览](README.zh-CN.md) · [配置](docs/configuration.zh-CN.md) · [排障](docs/troubleshooting.zh-CN.md)

[打开三平台 Docker Dev 主手册](docs/dev.zh-CN.md)

## 首次启动

[前往首次启动](docs/dev.zh-CN.md#首次启动)

## 配置与更新

### 方德 Linux 已有站点日常更新

适用于已部署的 Python + TS Docker Dev。用原用户进入原仓库的 `platform-world/deployment/`。先用 `git status --short --branch` 确认当前为 `main` 且工作树干净，核对 `origin` 和本次更新范围。暂停写入后逐条执行，任一步失败就停下核查。

```sh
./dev.sh stop
git pull --ff-only origin main
./dev.sh up python-ts
node dev.mjs status
```

确认 MySQL、后端和前端都显示 `running healthy`。同一组合的配置和镜像未变时，`up` 可复用原容器和数据库，无需再次 `create`。改了依赖或 Dockerfile 时按[配置与更新](docs/dev.zh-CN.md#配置与更新)改用 `./dev.sh rebuild python-ts`。若涉及数据库结构变更，先单独评估迁移，`up` 不会升级原库。

## 日常操作

[前往日常操作](docs/dev.zh-CN.md#日常操作)

## 已有环境

[前往已有环境](docs/dev.zh-CN.md#已有环境)

在 Mac、Windows 或 Linux 手动启动已有 Python + TS 站点时，在 `platform-world/deployment` 执行下面两条命令。原库和存储匹配时，Engine ID 变化或关机后退出 255 不需要重新首装。若在验证登录自启，直接看下一节，先保留最近一次登录结果。

```sh
node dev.mjs up python-ts
node dev.mjs status
```

确认三项均为 healthy，在部署机打开 http://localhost:5191 并登录。改标题和 Logo 时，先保存 `../frontend-typescript/.env.dev` 的 `VITE_SYSTEM_NAME_ZH_CN`、`VITE_SYSTEM_NAME_EN_US` 和 `VITE_BRAND_LOGO_FILE`。图片放在 `../frontend-typescript/src/assets/brand/`，配置只填文件名。再执行上面两条命令，无需重新登记自启。

## Linux Desktop 登录恢复

**可选的登录自启**仅适用于 Linux Docker Desktop 的 Python + TS 命名卷站点。确认工作树和内网可信，登录将执行本地代码并重新开放原端口。

1. 三项健康后，以原用户执行一次 `node dev.mjs recovery enable --auto-start`。已开启的站点沿用原登记。
2. 保持运行，重启并登录原用户图形桌面。登录项会尝试启动 Docker Desktop 并等待约两分钟就绪。无人登录时不会触发。
3. 登录后先在原部署目录执行以下两条命令，再决定是否需要手动启动。

```sh
node dev.mjs recovery status
node dev.mjs status
```

第一条显示登记状态和最近一次操作。核对 `last.time` 属于本次登录，且 `last.action=login`、`last.stage=complete`、`last.ok=true`。第二条显示三个容器的实时状态。见[方德重启实测](docs/troubleshooting.zh-CN.md#fangde)。

`node dev.mjs stop` 会暂停下次登录启动。用 `node dev.mjs up python-ts` 恢复。只想注销登录项并保留服务时执行 `node dev.mjs recovery disable`。异常见[排障](docs/troubleshooting.zh-CN.md#登录恢复排障)。
