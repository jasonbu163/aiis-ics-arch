# 按现象排障

[English](troubleshooting.md) · [部署总览](../README.zh-CN.md) · [配置](configuration.zh-CN.md) · [存储](storage.zh-CN.md)

只记录阶段、退出码和脱敏错误。勿公开完整配置、凭据、令牌或业务记录。

| 现象 | 首查项和返回入口 |
| --- | --- |
| 下载失败 | 分开核对包源、代理和引擎镜像源。确认后再回[准备步骤](sources.zh-CN.md)，不得绕过校验。 |
| 端口占用或内网不可达 | 对照 [Dev](dev.zh-CN.md) 或 [Prod](prod.zh-CN.md) 核实实际发布地址和端口，再查路由与防火墙。浏览器填可达宿主 IP，勿填 `0.0.0.0`。端口归属未知即停。 |
| 项目冲突 | 对照[归属检查](storage.zh-CN.md#手工-compose-首次构建与启动)核实上下文、标签和停机资源，禁止改名接管。 |
| 挂载异常或缺失 | 按[登记](storage.zh-CN.md)核对原目录或卷、UUID 和版本。停止操作，不启动替代实例。 |
| 数据库未就绪 | 依次查[目标](database-only.zh-CN.md)、健康、网络、TLS、账号及结构。勿凭 HTTP 状态推断数据丢失。 |
| 初始化中断 | 保留阶段和迁移证据，回 [Dev](dev.zh-CN.md) 或[原安装入口](prod.zh-CN.md)。禁止重复初始化或删卷。 |
| 登录失败 | 查[管理员创建](configuration.zh-CN.md#首装管理员)、API 目标和会话。401 不能单独证明缺账号。 |
| 权限拒绝 | 分别对照当前角色的[页面可见性和 API 动作](permissions.zh-CN.md)，再查数据库授权。禁止放宽权限绕过。 |

更多见[运行期运维](../../docs/python-typescript-operations.zh-CN.md)。写入结果未知先停写对账。恢复、迁移或清退须核实目标、授权、备份和回退方案。禁止全局清理和反复重试。
