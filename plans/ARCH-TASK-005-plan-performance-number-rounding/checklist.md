Task ID: ARCH-TASK-005
Revision: r3
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification, Human Owner
Workflow Mode: STD
Handoff: Human Owner 已完成最终验收

# 独立验证记录

2026-11-26，fresh-context Verification。正式工作树为本仓 main，基线 HEAD `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`。逐一执行 `git hash-object`，13 个候选文件与 tasks.md 全部一致。按 spec 第 2 节检查候选差异，精度变更进入共享领域函数和两模块共用表单，候选未变更 HTTP 响应实现、迁移或目标配置。其他团队并行修改独立于本次结论。

| 验收 | 结果与证据 |
| --- | --- |
| AC01 | 通过。四条 POST 的原始 JSON 经 ASGI 入栈验证，十二位输入 384.087646484375 均保存为 384.08765。正负半值、指数、尾零和舍入归零符合合同。 |
| AC02 | 通过。四条入口对十三位 384.0876464843751、±9999999999.999995 及极端指数按字段返回 422，混合请求前后 GET 整行一致。类型错误和畸形 JSON 保持各自错误原因。 |
| AC03 | 通过。直接以 Decimal 解析写响应与 GET，核对 SQLite 槽值，覆盖 ±9999999999.99999 和相邻 9999999999.99998。另用种子 503 生成 3000 个 0–15 位小数样本，对照独立 Decimal 舍入、编码和 JSON 数值读回，退出 0。 |
| AC04 | 通过。后端回归核对计划／实绩新建、更新、本地字段、共享字段的同号回写、关闭回写、原值未变时补同步、权限与快照。 |
| AC05 | 通过。Chrome 验证列表、详情及编辑的 123.1 与 0、五位及负数写入、清空发送 null、键盘步进和计划新增。独立 QA 构建在原生 paste 事件中送入 9999999999.999991，校验提示可见，保存未产生写请求，重新录入合法值后发送 JSON 数字。组件回归同时覆盖补建表单、空草稿和未改字段。 |
| AC06 | 通过。计划／实绩各自运行 PC 1440×900、平板横屏 1024×768 的浅色／深色组合。验证标题与页脚位置、正文横向边界与纵向滚动条件、操作可达。详情和编辑点击遮罩关闭，写入计数不变。延迟保存返回后重开的编辑框保持独立，重新打开时调用 detail 取数。 |
| AC07 | 通过。双语合同和指南明确十二位输入、五位保存，共 14 个 JSON 示例可解析，18 条相对文件链接存在。13 个候选的定向 git diff --check 退出 0。审查中英文精度提示和示例；本次使用内存 SQLite 与浏览器合成 API。 |

## 命令与环境

macOS arm64，Python 3.13.3，Node 22.19.0，pnpm 11.11.0。

- backend 执行 `UV_NO_SYNC=1 PYTHONDONTWRITEBYTECODE=1 UV_CACHE_DIR=/private/tmp/arch005qa-uv uv run pytest -q -p no:cacheprovider tests/test_generic_task_flow.py tests/test_generic_task_source.py`，96 passed，退出 0。
- frontend-js 执行 `pnpm check:modules`、`node --test --test-reporter=dot tests/module-registry/generic-task.test.mjs`、`pnpm build --outDir /private/tmp/arch005qa-build`，均退出 0。模块检查为 32 路由、10 分组；组件 23 项；Vite 提示部分分块超过 500 kB。
- 审查 Development 合成入口与断言，`node /private/tmp/task005-browser.QgkaoG/check.cjs` 首次因沙盒无法启动 Chrome 退出 1。授权启动后 8 组通过，退出 0。在 QA 临时目录从正式源码用 `node_modules/.bin/vite build` 重建，JS 与 CSS 产物名一致；在 QA 脚本中以浏览器剪贴板、全选及粘贴快捷键替换 fill，并断言一次 paste 事件，运行 `node /private/tmp/arch005qa-browser.flH64g/check.cjs`，8 组通过，退出 0。
- Python 以任务记录的文件清单核对 blob，逐块执行 json.loads，逐条解析本地文件路径；`git diff --check HEAD -- <13 个候选文件>` 成功。

正式源码已整合，本结论适用于上述候选及隔离验证环境。现有 dev／生产采用状态未经验证。未执行数据库迁移、写入 dev、服务切换或真实设备操作。无 QA blocker，交 Human Owner 最终验收。

## 临时资源收尾

QA 的浏览器、独立夹具、uv 缓存与构建目录已回收。Development 夹具 `/private/tmp/task005-browser.QgkaoG` 的复核依赖已解除，按交接由协调者回收。

## ARCH-TASK-005 r3 最终验收

2026-12-10（Asia/Shanghai），Human Owner 明确验收通过 ARCH-TASK-005 r3，按已验证范围完成 STD 验收。验收依据为本清单逐项核验的正式源码及隔离环境结果。现有 dev 和生产采用状态未经验证。

协调者只读核查确认，本任务命名的 .local 目录及登记的 /private/tmp 路径均已不存在，未发现登记的任务监听端口或匹配任务名称的 Docker 容器、卷、网络，本轮无清理操作。
