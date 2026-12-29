# Mac、Win11、Linux 的 Docker Dev

[English](linux-dev.md) · [部署总览](README.zh-CN.md) · [配置](docs/configuration.zh-CN.md) · [排障](docs/troubleshooting.zh-CN.md)

[打开三平台 Docker Dev 主手册](docs/dev.zh-CN.md)

## 首次启动

[前往首次启动](docs/dev.zh-CN.md#首次启动)

## 配置与更新

[前往配置与更新](docs/dev.zh-CN.md#配置与更新)

## 日常操作

[前往日常操作](docs/dev.zh-CN.md#日常操作)

## 已有环境

[前往已有环境](docs/dev.zh-CN.md#已有环境)

## Linux Desktop 登录恢复

已部署的 Mac、Windows 和 Linux 都在 `platform-world/deployment` 执行下面两条命令。原库和存储匹配时，Engine ID 变化或关机后退出 255 不需要重新首装。

```sh
node dev.mjs up python-ts
node dev.mjs status
```

确认三项均为 healthy，在部署机打开 http://localhost:5191 并登录。改标题和 Logo 时，先保存 `../frontend-typescript/.env.docker.dev` 的 `VITE_SYSTEM_NAME_ZH_CN`、`VITE_SYSTEM_NAME_EN_US` 和 `VITE_BRAND_LOGO_FILE`。图片放在 `../frontend-typescript/src/assets/brand/`，配置只填文件名。再执行上面两条命令，无需重新登记自启。

**可选的登录自启**仅适用于 Linux Docker Desktop 的 Python + TS 命名卷站点。确认工作树和内网可信，登录将执行本地代码并重新开放原端口。

1. 三项健康后，以原用户执行一次 `node dev.mjs recovery enable --auto-start`。已开启的站点沿用原登记。
2. 保持运行，重启并登录原用户图形桌面。登录项会尝试启动 Docker Desktop 并等待约两分钟就绪。无人登录时不会触发。
3. 执行 `node dev.mjs recovery status` 查看最近登录结果，再执行 `node dev.mjs status` 核对三项健康。

`node dev.mjs stop` 会暂停下次登录启动。用 `node dev.mjs up python-ts` 恢复。只想注销登录项并保留服务时执行 `node dev.mjs recovery disable`。异常见[排障](docs/troubleshooting.zh-CN.md#登录恢复排障)。
