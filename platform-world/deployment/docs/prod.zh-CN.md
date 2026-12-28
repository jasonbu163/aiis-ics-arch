# 选择生产部署入口

[English](prod.md) · [部署总览](../README.zh-CN.md) · [配置](configuration.zh-CN.md) · [排障](troubleshooting.zh-CN.md)

已有站先辨认原版本、安装入口、数据库和私有文件，回原手册执行日常启停与更新。禁止重复初始化。新站只选一行。开放 Python 前先看[换版检查](configuration.zh-CN.md#python-换版前检查)。

| 主机和数据库 | 入口 |
| --- | --- |
| Linux 终端或 Win11 PowerShell，外置 MySQL | [Linux](linux-prod.zh-CN.md) 或 [Windows](../windows/external.zh-CN.md)，选 Python + TS 或 C# + JS。新主机接入已完整初始化的外置库时，直接用 `attach` 核对获批 UUID 和有效管理员。仅获批全新空库先用 `check`，再由 DBA 配合执行 `init-db`。初始化中断或归属不明即停。核验通过后部署和启动所选应用。 |
| Windows 新建独占 MySQL | [Python 配 TS 或 JS 单站](windows.zh-CN.md)或[托管安装](../windows/README.zh-CN.md)。两者凭据和操作分开。托管分时使用见[共库手册](../windows/shared.zh-CN.md)。 |
| Mac Docker Desktop 已登记 bind | [手工 Python + TS](../python-typescript/README.zh-CN.md#mac-接入已迁移的-database-only-bind)。先核对原挂载，通过双网探测再启动。 |
| 已有库或现场包 | [C# + JS Compose](../csharp-javascript/README.zh-CN.md)、[Windows x64 原生 ZIP](windows-csharp.zh-CN.md)、[TS 离线包](../standalone/python-typescript/README.zh-CN.md)或[JS 兼容交付](../python-javascript/README.zh-CN.md#独立现场交付)。沿用配套制品和运行配置。 |

手册未指定交付目录时从 `platform-world/deployment/` 开始。核对健康、端口、登录和获准样本。有差异即停。写入结果未知时先停写对账再评估回退。

## 单机部署

按[Windows 首装手册](windows.zh-CN.md)选择 TS 或 JS，依次准备配置、构建、核对 MySQL UUID、初始化、启动和登录。两个生产 Compose 都叠加[应用内网配置](../docker-compose.app-private.yml)。旧 JS 的固定 `.env.docker.prod` 挂载、直接发布 8000 和裸跑 Alembic 的命令已退出本流程。已有站点不要直接套用新文件。

需要 DBA 逐项手工执行时，另见 [TS 详细流程](../python-typescript/README.zh-CN.md#生产部署)。两条路径选一条。

## 生产和独立现场

| 手头有什么 | 使用哪份手册 | 默认入口 |
| --- | --- | --- |
| Windows 新建独占实例 | [Windows 首装与日常启停 · Python + TS / JS](windows.zh-CN.md) | Web `127.0.0.1:18081` |
| 仓库外的交付目录 | [打包、传输和离线启动](../standalone/python-typescript/README.zh-CN.md) | 仅 Web `127.0.0.1:18080` |
| 正在使用的系统 | [日常检查、排障和回退](../../docs/python-typescript-operations.zh-CN.md) | 按实际发布端口 |

Python + TS 的 Docker 开发、生产和独立包已做过本机隔离启动验证。具体版本、目标主机、原生 Nginx、IIS 和现场恢复仍需分别核验。
