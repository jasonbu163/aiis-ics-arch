# Python + TS 运维与故障排查

[English](python-typescript-operations.md) · [本地开发](python-typescript-development.zh-CN.md) · [Docker](../deployment/python-typescript/README.zh-CN.md) · [独立交付](../deployment/standalone/python-typescript/README.zh-CN.md)

## 检查运行中的环境

先确认项目、版本、实际发布端口和目标库，在授权范围内检查。打开登录页只能证明静态页面可用。

| 环境 | 浏览器 | 健康检查 | Python 访问的数据库 |
| --- | --- | --- | --- |
| 宿主机开发 | `http://127.0.0.1:5191/login` | `http://127.0.0.1:8000/health` | `127.0.0.1:3307` |
| Docker 开发 | 同上，默认占用相同端口 | 直连后端 `/health` | `host.docker.internal:3307` |
| 源码生产部署 | `http://127.0.0.1/login` | Web `/api/v1/health` 或后端 `:8000/health` | 独立生产库地址 |
| 独立交付容器 Web | `http://127.0.0.1:18080/login` | Web `/api/v1/health` | 现场 `backend/.env` 指定的地址 |

1. 核对访问地址。使用 Nginx 时刷新深层路由，再请求 `/assets/` 下确定不存在的文件。前者应正常打开单页应用，后者应返回 404 和 `Cache-Control: no-store`。
2. 健康接口应返回 HTTP 200。容器 Nginx 模板将 `/api/v1/health` 转到 `/health`。Vite 环境直接检查后端健康地址。健康接口不查 MySQL。
3. 使用目标角色登录。对照 HTTP 状态、业务 `code` 和 `errorCode` 或 `error_code`。在获权模块核对一条已知记录、站点和时间范围。避免向共享库写入测试数据。
4. 已采用采集接入时，分别检查 PLC 和 DB 选项、实时列表、历史摘要、完整详情。管理员可另查来源配置。

## 定位故障

| 现象 | 下一步 |
| --- | --- |
| 拒绝连接或 502 | 检查进程和端口、Vite 的 `VITE_PROXY_TARGET` 或 Nginx 的 `backend:8000`。替换后端后复核上游解析。 |
| 登录后缺菜单 | 核对当前角色、实际构建中的页面授权和模块开关。开发改配置后重启 Vite，生产公开参数变化后重建静态文件。 |
| 401 或 403 | 401 先看当前登录地址和账号，403 核对权限与 PLC 范围。不得公开凭据。 |
| 健康正常但大量查询失败 | 从 **Python 所在环境**核对库身份、连通性、账号权限及适用迁移。检查容器是否覆盖了宿主机配置。 |
| 仅采集某页返回 503 | 按[读取依赖表](../backend-python/app/plc_facts/README.zh-CN.md#读取依赖)确定失败请求，再判断是否涉及迁移。 |
| 列表为空或响应格式异常 | 成功空集表示当前条件没有匹配项。查询失败时条数未知。检查筛选条件、过期时间、服务版本与响应完整性。 |
| 保存中断或回执矛盾 | 来源配置使用[核对来源登记](../../docs/acquisition-data-guide.zh-CN.md#网页异常恢复)，保留输入，避免重复提交。 |

[Docker 开发模板](../deployment/python-typescript/docker-compose.dev.yml)明确关闭任务集成、观测、PLC 事实和投影运行器，并清空宿主机配置及消费凭据路径。需要已启用的采集功能时使用配置好的宿主机 Python。生产采用前先核对[容器配置路径限制](../deployment/README.zh-CN.md#组装现场目录)。

## 日志

宿主机开发先看 API 终端和 `backend-python/logs/api.log`、`api-error.log`，实际目录以日志配置为准。源码 Docker 环境从 `platform-world/deployment/` 选择对应的两条命令，沿用启动时的端口变量。

```sh
docker compose -f python-typescript/docker-compose.dev.yml ps
docker compose -f python-typescript/docker-compose.dev.yml logs --tail 50 backend frontend
```

```sh
docker compose -f python-typescript/docker-compose.prod.yml ps
docker compose -f python-typescript/docker-compose.prod.yml logs --tail 50 backend frontend
```

独立交付检查 `logs/backend/` 和[现场命令](../deployment/standalone/python-typescript/README.zh-CN.md#离线启动)。按上海时间、请求路径和状态关联 `acquisition_read_failed`、`plc_facts_target_not_ready`，记录可用的操作、阶段和脱敏原因。反馈时排除令牌、数据库标识、原始 SQL、样本和完整配置。

## 更新与恢复

- **前端**。保留可用版本和构建参数，先发布新哈希资源，最后更新 `index.html`。保留旧资源供已打开的页面和回退使用。保持挂载目录本身不变。若已整体替换目录，按正确挂载重建 Web 容器。复查深层路由和缓存头。
- **后端或配置**。安全保存现有镜像标识及私有配置。核对 API 和结构兼容性，更新配套版本，检查代理并重复只读检查。独立包沿用 `--no-build --pull never`。替换挂载文件或变更映射时重建受影响服务。检查失败时恢复兼容的上一套版本。
- **数据库**。获批迁移前先备份，在隔离环境演练恢复。涉及采集表时按[采集维护手册](../backend-python/scripts/plc_facts_maintenance/README.zh-CN.md)操作。保护备份后的新增写入，兼容性不明时暂停切换并交维护人员核对。禁止用 `down -v`、修改版本行或覆盖现有数据来消除错误。
