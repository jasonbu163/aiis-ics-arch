Task ID: ARCH-TASK-005
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development, Human Owner
Workflow Mode: STD
Handoff: r3 候选已进入正式工作树并完成 Development 自检，等待 fresh-context Verification

# Development 执行和交接

## 范围与交付

按 owner_approved r3 实施，由 r2 尚未交接的候选定向继承。正式工作树为本仓根目录的 `main`，基础 HEAD `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`，交付为下列文件的未提交修改。保留 Energy、DS、索引和其他会话修改。ARCH-DOC-002 是独立手册任务，本次对交互指南只做数值精度定向更新。

- 计划与实绩四条写入入口继续共用 Decimal 编码。按数值语义忽略尾随零后接收最多 12 位小数，HALF_UP 至 5 位，校验 10 位整数边界。沿用事务、JSON 数字读回、字段归属和回写逻辑，没有改 HTTP／响应层。
- 计划／实绩使用同一 TaskPage，列表、详情、数值编辑不固定补零。仍用已有数值控件，另用原始输入判定超 5 位并提示、阻止提交，避免二进制转换掩盖第六位。使用无原型表单项字典和 Map，避免合法字段键 `constructor` 在新建草稿中从原型产生意外值。清空／重新打开可恢复，保留步进和已有权限。受触达弹窗遮罩复用关闭及 intent 隔离，不提交动作。
- 双语合同和交互指南补上 12 位入／5 位存、422 整包拒绝、JSON 数字示例及页面口径。四份现有 locale 各追加精度提示。

## 自检记录

| 检查命令或方式 | 环境与结果 |
| --- | --- |
| `cd backend && UV_NO_SYNC=1 UV_CACHE_DIR=/private/tmp/task005-uv uv run pytest -q -p no:cacheprovider tests/test_generic_task_flow.py tests/test_generic_task_source.py` | 退出 0，96 通过。任务自有 SQLite／ASGI fixture，不访问现有 dev 库。四条入口直接写原始 JSON，验证 12/13 位、原截图值存为 384.08765、极值按 Decimal 解析响应及 GET、存储、回写开关、同值／补同步、权限及失败原子性。首轮未通过的一条旧断言要求拒绝第 5 位，按 r3 更新后通过。 |
| `cd frontend-js && pnpm check:modules` 与 `node --test --test-reporter=dot tests/module-registry/generic-task.test.mjs` | 均退出 0。32 个路由、10 个分组，23 项组件回归。覆盖原始六位输入隐藏精度、合法原型同名字段、五位合法值、清空及空草稿。 |
| `cd frontend-js && pnpm build --outDir <临时目录>` | 最终候选退出 0，有已有产物分块大小提示。构建目录经 shell trap 回收。 |
| Vite 合成表单构建，再执行 `node /private/tmp/task005-browser.QgkaoG/check.cjs` | Chrome 退出 0。计划与实绩 × PC 1440×900、平板横屏 1024×768 × 浅色／深色共 8 组通过。真实 TaskPage、Element Plus、主题样式和双语资源，注入合成 API 行及拦截写入。覆盖列表／详情／编辑无补零、零、五位和负数写入、六位粘贴在 JS 转换后仍警告且不写、重输／清空恢复、键盘步进、计划新建、遮罩不写、在途结果不污染重新打开的表单，以及弹窗标题脚栏可达、正文溢出和横向边界。默认沙盒 Chrome 启动失败，隔离文件页使用本机工具授权后成功。最终几何判断等待入场动画结束。 |
| Python 解析四份 Markdown 的 JSON 与存在性检查，以及定向 `git diff --check` | 退出 0，14 个 JSON 块、18 条相对本地文件链接通过，四份精度示例同值并舍入为 384.08765。 |

实际目标状态：正式源码已整合；本次仅隔离验证，未向现有 dev 或生产写入、未重启／切换服务、未连 PLC 、SMA 或 DS。没有 DB／Alembic 迁移要求。目标现有服务是否加载这份候选未主张。

## 精确候选文件

以下为 `git hash-object` 的 SHA-1 blob；基线 HEAD 以及这些文件内容共同定义交给 Verification 的正式候选。

- `91213ecb8d634b25831f93f9385456eebd9104be` `backend/app/task/domain.py`
- `920ed69530fcfcde6fc6dec1aaeca2836531d215` `backend/tests/test_generic_task_flow.py`
- `15e7c2b37948daa8f5128efe24468cd868c7211b` `backend/tests/test_generic_task_source.py`
- `67aa35b58f7059900bc30735a9cc83f99c53b752` `frontend-js/src/app/plan/components/TaskPage.vue`
- `4072f82acd0bd95ba2a56a65682e9d090ff8e03a` `frontend-js/src/app/plan/locales/en-US.json`
- `e446060ec0d9a5672c9f6e38f80bd0a2b5570657` `frontend-js/src/app/plan/locales/zh-CN.json`
- `9b77013633b6ee46029a33bef5d038a25a63d808` `frontend-js/src/app/performance/locales/en-US.json`
- `bd76bc303246349e65464ff2b5bfb55051d39437` `frontend-js/src/app/performance/locales/zh-CN.json`
- `ad41931edbe852f9fa99c4fd55092fc8a0be4504` `frontend-js/tests/module-registry/generic-task.test.mjs`
- `8a2dea31e2a4bf3f121f684011ac7e0c5fb10f63` `contracts/published/http-api/generic-task-workflow-v2/README.md`
- `acb640bd308ede13b3f4ae16789f49aba0286b06` `contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md`
- `51c94a233b06fc37477358419a4549f364462302` `docs/generic-plan-performance-guide.md`
- `ccbcbf9714cab2abbf5c0b4f698888a2b5d27d83` `docs/generic-plan-performance-guide.zh-CN.md`

## 临时资源收尾

- 已回收：Development 的项目规则阅读转储、临时 uv cache、两次临时正式前端构建目录。Chrome 已关闭。
- 保留：`/private/tmp/task005-browser.QgkaoG` 是本任务唯一合成浏览器夹具，供交接核对测试操作和日志。它不连真实服务、不含业务数据或凭证，Verification 应使用独立检查，核对交接证据结束后由协调者回收。
