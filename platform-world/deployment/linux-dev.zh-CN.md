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

仅限已健康运行的 Python + TS Dev 命名卷站点。以原用户进入 `platform-world/deployment`，先确认工作树和内网可信。登录会执行这里的代码，恢复原端口的访问范围。两个功能默认关闭。先在 Docker Desktop 中开启登录启动，保持 `desktop-linux`。无人登录时不会启动。

| 操作 | 命令 | 预期 |
| --- | --- | --- |
| 一次启用 | `node dev.mjs recovery enable --auto-start` | 登记原三容器并安装个人登录项，服务不中断 |
| 重启并登录桌面后 | `node dev.mjs recovery status` | 查看 auto、运行意图、登录项和最近结果 |
| 待 Desktop 就绪后核验 | `node dev.mjs status` | MySQL、后端、前端均 healthy，再用原地址登录并核对已有数据 |
| 主动停用 | `node dev.mjs stop` | 先记为停用，再停止服务。即使停止失败，下次登录也不拉起 |
| 手动恢复 | `node dev.mjs recover python-ts` | 原容器依次健康，重新记为希望运行 |
| 仅保留手动恢复 | `node dev.mjs recovery enable` | 移除登录项，保留停启意图 |
| 完全注销 | `node dev.mjs recovery disable` | 关闭两项能力，服务与数据保留 |

日常更新仍用 `node dev.mjs up python-ts`，可能构建或替换应用。恢复不构建。仅引擎 ID 变化或原 MySQL 退出 255 时，未启用恢复的完整站点可按[日常操作](docs/dev.zh-CN.md#日常操作)尝试一次原启动命令。未通过或缺 Compose V1 时看[排障](docs/troubleshooting.zh-CN.md#登录恢复排障)，勿重做首装。

若状态显示 `autoBlocked: true`，登录启动曾失败或中断。后续登录不会自动重试。先按[排障](docs/troubleshooting.zh-CN.md#登录恢复排障)核查，再执行 `node dev.mjs recover python-ts`。三项恢复成功后自动解除暂停。
