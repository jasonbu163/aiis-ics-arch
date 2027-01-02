# PW TypeScript 前端

[新机器无代理安装指南 · Mac、Win11、Linux](../deployment/docs/install.zh-CN.md)

使用本目录的 [Docker Dev](.env.dev.example) 和[托管 Prod](.env.prod.example) 示例，按需填写 `.env.dev` 和 `.env.prod`。参见[配置归属](../deployment/docs/configuration.zh-CN.md)。 自定义 Vite `--mode dev/prod` 会读同名文件，禁止放秘密。

[Mac、Win11、Linux 国内源与官方源切换](../deployment/docs/sources.zh-CN.md)

[Windows 单机运维入口 · Python + TS / JS](../deployment/windows/README.zh-CN.md) 适用于新建独占实例。原手动部署流程独立保留，Windows 实机验证待完成。

[English](README.md) · [模块手册](src/app/README.zh-CN.md) · [源码索引](CODE_INDEX.md) · [计划](PLAN.zh-CN.md)

独立的 Vue 3、TypeScript、Vite 和 Ant Design Vue 平台界面。开发入口为 `http://127.0.0.1:5191`，默认通过现有 Python 服务访问业务。无需给前端配置数据库。JS 工程和现用部署保持原有入口。

[日常启动](../docs/python-typescript-development.zh-CN.md) · [Docker 部署](../deployment/python-typescript/README.zh-CN.md) · [独立打包](../deployment/standalone/python-typescript/README.zh-CN.md) · [故障排查](../docs/python-typescript-operations.zh-CN.md)

## 首次运行

使用 Node 22.19.0 和 pnpm 11.11.0，在本目录执行。已有本地配置时保留原文件。

```sh
pnpm install --frozen-lockfile
test -f .env || cp .env.example .env
pnpm dev --host 127.0.0.1 --strictPort
```

打开 [登录页](http://127.0.0.1:5191/login)。使用后端已授权的账号。默认 `VITE_API_BASE_URL=/api/v1`，Vite 将 `/api` 代理到 `VITE_PROXY_TARGET=http://127.0.0.1:8000`。服务不可用时页面可加载，登录和业务请求无法完成。所有真实保存、编辑和删除均影响该后端的数据。不同端口有独立的浏览器登录状态。

登录页可打开但请求失败时，先查实际代理和 `http://127.0.0.1:8000/health`，再核对一条已知记录。采集查询失败或来源修改结果未确认时按[网页异常恢复](../../docs/acquisition-data-guide.zh-CN.md#网页异常恢复)处理。结果未确认前不要重复提交。

## 项目页面配置

- `VITE_SUPERVISOR_PAGE_ACCESS_JSON` 和 `VITE_OPERATOR_PAGE_ACCESS_JSON` 必须是有效的 pageId JSON 数组。示例均为 `[]`，非管理员默认无页面。可给两者设置 `'["plan.list"]'` 以开放计划列表。操作员范围须包含在主管范围内，不能授予仅管理员页面。业务动作仍受后端权限约束。
- `VITE_SCHEDULING_ADOPTED=true` 仅在后端和授权均准备好后启用排班。旧班次入口和质量详情书签沿用权限与跳转逻辑。示例与旧首页模块默认关闭。
- [配置示例](.env.example)列出端口、超时、系统名称、副标题、Logo 和光晕设置。品牌文件放在 `src/assets/brand/`。Vite 变量会暴露给客户端，勿填写密钥。修改后重启服务或重新构建。
- 仅在隔离环境使用 `VITE_FRONTEND_MOCK_ENABLED=true` 诊断指定的 API 门面。其他请求仍会访问真实服务。开发专用的 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=true` 仅控制登录提示。两者互相独立，默认和交付均关闭。
- 用户界面支持中英文和深浅色。业务时间使用上海时区。小屏可通过左上角菜单收起侧栏，宽表格在表格区域滚动。

## 环境文件

| 用途 | 文件与配置 |
| --- | --- |
| 宿主机开发 | 复制 [.env.example](.env.example) 为 `.env`。默认 5191 代理到 `127.0.0.1:8000`。 |
| Docker 开发 | 本目录可选 `.env.dev`，容器代理到 `backend:8000`。 |
| 生产静态构建 | 复制 [.env.production.example](.env.production.example) 为 `.env.production`，覆盖 `.env` 中的 API 前缀、演示和 Mock 设置。复核继承的角色、品牌和排班配置。 |

进程环境变量优先于文件。切换前检查启动命令是否覆盖 Vite 变量。两份开发配置独立维护，修改 JS 配置不会自动同步。独立 Dockerfile 源码构建只接收显式的公开构建参数，不复制本地环境文件。

## 验证与交付

```sh
pnpm typecheck
pnpm check:modules
pnpm check:access --mode development
pnpm check:access --mode production
pnpm test:modules
pnpm build
```

模块测试会单独编译[错误调用和事件监听器](tests/type-contract/invalid.vue)，逐行核对类型诊断。可用 `node --test tests/type-contract.test.mjs` 单独复测。

模块检查在 Node 中包含排班候选。以实际运行开关决定是否注册。构建先验证模块、TS 及 Vue 模板，再生成 `dist/`。交付目录内容至站点根目录，配置 SPA 未命中路由回退至 `/index.html`，静态资源缺失保持 404。将 `/api/v1/` 原路径转发给 Python，生产不使用 Vite 代理。[Nginx 模板](nginx.conf)中的容器主机名 `backend` 须与目标环境匹配。[Python + TS 部署指南](../deployment/README.zh-CN.md#python-与-typescript)提供开发、生产和独立现场的 Compose 入口。仅静态文件可预览不代表已完成后端联调。

[Windows 生产部署](../deployment/docs/windows.zh-CN.md)将 Nginx 的容器端口 80 映射到本机 18081，代理到 `backend:8000`。缺失的 `/assets/` 文件返回 404 和 `no-store`，正常带哈希的资源缓存一年。数据库由 Python 连接，前端只配置 `/api/v1`，不要在 Vite 变量中填写数据库凭据。[生产部署步骤](../deployment/README.zh-CN.md#生产和独立现场)涵盖独立 database-only、同机并行端口和上线检查。
