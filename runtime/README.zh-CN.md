# 本机运行数据

[English](README.md) · [PW 存储与恢复](../platform-world/deployment/docs/storage.zh-CN.md)

本目录只将两份 README 纳入 Git。请让 PW 部署脚本在 `runtime/` 下创建站点私有目录。

| 目录 | 用途 |
| --- | --- |
| `platform-world/dev/` | 开发环境的配置、凭据和存储登记 |
| `platform-world/database-only/` | 独立数据库的配置、凭据和存储登记 |

新站点默认通过 bind mount 将各自的 `mysql/` 目录挂载到容器内的 `/var/lib/mysql`。
使用命名卷的站点将 MySQL 数据保存在 Docker 卷中。重新克隆仓库不会迁移已有数据库。

macOS 和 Linux 上，顶层 `runtime/` 可以使用 `0755`，仅属主可写。私有目录保持 `0700`。
Windows 上仅允许运维账号、SYSTEM 和管理员访问。禁止提交凭据、密钥、日志或数据。

删除工作树或执行 `git clean -fdx` 可能清除本机数据。清理前请制作数据库一致性备份，
同时保存私有配置、存储登记和所需的 Docker 卷。备份应加密、异机保存并验证可恢复性。
不要直接复制运行中的 MySQL 数据文件。
