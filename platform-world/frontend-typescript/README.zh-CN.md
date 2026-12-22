# PW TypeScript 前端

[English](README.md) · [模块手册](src/app/README.zh-CN.md) · [源码索引](CODE_INDEX.md) · [计划](PLAN.zh-CN.md)

独立的 Vue 3、TypeScript、Vite 和 Ant Design Vue 平台界面。开发入口为 `http://127.0.0.1:5191`，默认通过现有 Python 服务访问业务。无需给前端配置数据库。JS 工程和现用部署保持原有入口。

## 首次运行

使用 Node 22.19.0 和 pnpm 11.11.0，在本目录执行。已有本地配置时保留原文件。

```sh
pnpm install --frozen-lockfile
test -f .env || cp .env.example .env
pnpm dev --host 127.0.0.1 --strictPort
```

打开 [登录页](http://127.0.0.1:5191/login)。使用后端已授权的账号。默认 `VITE_API_BASE_URL=/api/v1`，Vite 将 `/api` 代理到 `VITE_PROXY_TARGET=http://127.0.0.1:8000`。服务不可用时页面可加载，登录和业务请求无法完成。所有真实保存、编辑和删除均影响该后端的数据。不同端口有独立的浏览器登录状态。

## 项目页面配置

- `VITE_SUPERVISOR_PAGE_ACCESS_JSON` 和 `VITE_OPERATOR_PAGE_ACCESS_JSON` 必须是有效的 pageId JSON 数组。示例均为 `[]`，非管理员默认无页面。可给两者设置 `'["plan.list"]'` 以开放计划列表。操作员范围须包含在主管范围内，不能授予仅管理员页面。业务动作仍受后端权限约束。
- `VITE_SCHEDULING_ADOPTED=true` 仅在后端和授权均准备好后启用排班。旧班次入口和质量详情书签沿用权限与跳转逻辑。示例与旧首页模块默认关闭。
- [配置示例](.env.example)列出端口、超时、系统名称、副标题、Logo 和光晕设置。品牌文件放在 `src/assets/brand/`。Vite 变量会暴露给客户端，勿填写密钥。修改后重启服务或重新构建。
- 仅在隔离环境使用 `VITE_FRONTEND_MOCK_ENABLED=true` 诊断指定的 API 门面。其他请求仍会访问真实服务。开发专用的 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=true` 仅控制登录提示。两者互相独立，默认和交付均关闭。
- 用户界面支持中英文和深浅色。业务时间使用上海时区。小屏可通过左上角菜单收起侧栏，宽表格在表格区域滚动。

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

模块检查在 Node 中包含排班候选。以实际运行开关决定是否注册。构建先验证模块、TS 及 Vue 模板，再生成 `dist/`。交付目录内容至站点根目录，配置 SPA 未命中路由回退至 `/index.html`，静态资源缺失保持 404。将 `/api/v1/` 原路径转发给 Python，生产不使用 Vite 代理。[Nginx 模板](nginx.conf)中的容器主机名 `backend` 须与目标环境匹配。Dockerfile 供独立交付参考，现有 Compose 入口未切换。仅静态文件可预览不代表已完成后端联调。
