Task ID: ARCH-ENERGY-009
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Handoff: fresh-context Verification 复验 rework2

# ARCH-ENERGY-009 r1 实施与 Development 交接

Human Owner 于 2026-11-28 批准 [r1 规格](spec.md)。获批规格 SHA-256 为 `3ac04eda8caaaef47e052d6443b47367469784763d92dc03cef6919157e77d28`。本轮使用后端架构、前端 UI、国际化和源码索引规范。真实库迁移、正式进程采用和调用方切换由 Human Owner 另行批准。

## 初次交接对象

| 项目 | 已核对的交接事实 |
| --- | --- |
| 正式源码 | `/Users/jason/Desktop/DreamCode/aiis-ics-arch`。冻结时 HEAD 为 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`，8000 与 5190 从正式树运行，候选待采用。 |
| 私有候选 | `/private/tmp/arch-energy-009-r1.kwo8yzh4/candidate`。私有基线 `8ea9af524a814fe32da700f6c8cf7974035e214b` 冻结了正式工作树上已采用的能耗修改和 Alembic 前驱。 |
| 可恢复补丁 | `/private/tmp/arch-energy-009-r1.kwo8yzh4/ARCH-ENERGY-009-r1.patch`。SHA-256 `8bf700491e1f6cae6f49a95987f3fb4146af86c573de9759aede5cdedd0990b9`。 |
| 文件摘要 | `/private/tmp/arch-energy-009-r1.kwo8yzh4/ARCH-ENERGY-009-r1-files.json`。40 个 preimage／postimage SHA-256。清单 SHA-256 `2094f927e0dae61e95439fae0d51cff2d7254cb765dda8a6ecc1d3a90fab0e97`。 |
| Diff 审计 | 候选 `git diff --check HEAD` 通过，正式 40 个前像全部匹配，正式树 `git apply --check` 通过。归档冻结前像后重放补丁，40 个后像逐字节匹配。 |
| Alembic | 唯一 head 为 `2acfa1b798e4`，直接前驱为 `b5a134be681f`。执行时设置 `ENERGY_SAMPLING_GROUP_EXPECTED_SCHEMA` 与 `ENERGY_SAMPLING_GROUP_EXPECTED_SERVER_UUID`。 |

## 实际范围

- `backend/app/equipment_observation/` 新增目录模型、目录服务及管理合同，更新模型汇总、路由、组优先 Swagger、指标和曲线新引用事务校验，以及登记正文的换序。现有规范摘要、存储身份、回执版本和激活来源检查由两条写入路由共享。
- `backend/alembic/versions/20261128_1600_2acfa1b798e4_energy_sampling_groups.py` 按 bytes 去重，核对表结构和存量后回填。保留旧表，回退应用时保留目录。
- `frontend-js/src/app/energy/` 新增目录维护、配置页顺序与默认项，接入表计指标与曲线的分组选择、目录错误提示及重试。旧引用保留原键，新增配置仅可选启用组。
- 新增 `contracts/published/http-api/energy-registered-ingest-v2/` 的双语文档、OpenAPI 和五组七表示例。同步前后端及合同 README 和 `CODE_INDEX.md`。
- 新增后端普通、MySQL 和前端模块测试各一份。既有回归只更新必需的目录 fixture、采样组错误的预期、迁移图、Energy Swagger 分类和已批准的前端默认顺序。完整 40 项见交接摘要。

## Development 自检

| 规格 | 实际证据 |
| --- | --- |
| AC01、AC07 | MySQL 8.4.6 独占容器，回环 51314，READ COMMITTED，+08:00。Alembic 在与前驱相关表布局一致的合成库执行。校验空库、错服务器拒绝、同形空表及已有目录行恢复，带尾空格的旧键触发回填前拒绝，分大小写、仅样本／仅曲线引用和旧事实四表全行保留。通过合成无关后继验证运行兼容和目录降级保护。 |
| AC02 | API 核对管理员与无权限调用，精确更新 Unicode、点段、字面百分号和带斜杠的键。校验重键、数值边界、缺字段和显式 null。实际 MySQL 同步目录行锁验证停用先提交后新增引用被拒绝。停用前已有指标、曲线和重复写入仍可用。 |
| AC03 | 用现有 Chrome 和 Playwright 在 1440×900、1024×768 核对明暗主题和双语，另测 800×768。六项按顺序打开对应内容，初始、刷新、回到配置页均展示采样组。1024 深色英文及 800 英文观测两行换行顺序。实际填写后点击遮罩取消，完成新增、编辑含斜杠的键、筛选、重置和列宽拖动／持久化／清除。操作列固定于右侧。 |
| AC04、AC05 | 候选 `run.py` 使用 57019 和真实 MySQL，五组七表完整写入两个时刻，每次各七行。Vite 57029 代理至该候选。较旧冻结 `run.py` 在 57018 使用同一合成库，按 v1 重放返回原回执和记录 ID，历史两行完全一致。MySQL 回归先在无目录的前驱通过原 v1 路由形成有／无任务的回执，迁移后 v2 等价重放。同步校验公开最新值、历史和带单位的七项任务用量。 |
| AC06 | 普通接口回归核对组优先载荷形状、严格 JSON、重复键、空子映射、媒体类型、大小上限、时区、数字表示及默认质量等价、无效表计原子回滚和同刻正文冲突。MySQL 验证并发 v1／v2 等价提交、停用目录后的合法采样以及提交未知后等价重试。 |
| AC08 | 受控工具链执行编译、聚焦回归、构建、浏览器及合同检查。运行时 Energy OpenAPI 的 v2 操作和发布快照一致，所改文档链接通过。 |

### 命令结果

- `uv --no-cache run --offline --no-sync alembic heads` 返回唯一后继 `2acfa1b798e4`。
- `uv --no-cache run --offline --no-sync python -m compileall -q` 检查能耗后端改动、迁移与新测试。
- 后端聚焦 pytest 77 passed，2 deselected。两条外部 Core 约束单独核对。总标签集合断言与 C2 的历史后端缺前置条件在冻结基线上均失败。以原仓库 Git 对象只读辅助 C2 时，缺少 `ARCH_ACQ002_HISTORICAL_BACKEND`。
- MySQL 5 个既有聚焦回归通过，2 个新回归在最终候选通过。第一次执行新用例发现测试自身对现有最新值信封和任务汇总计量单位的预期错误，修正 fixture 与断言后重跑通过。
- `pnpm --config.verify-deps-before-run=false --config.update-notifier=false run build` 成功，模块装配预检通过。离线存储缺包后使用本机项目依赖的隔离拷贝，保持 lockfile。前端模块 129 通过，维护模块排序的两条全局断言在冻结基线复现。
- 真实旧版／候选回放、合成库 Alembic、本地链接检查、前后像审计和 Chrome 自检完成。真实目标的数据扫描时间待批准的维护前核对。隔离 MySQL 的前驱 fixture 按相关表真实结构构造。

## 资源与下一关

正式运行仍使用既有源码和数据库。候选交独立 Verification，后续正式整合、Alembic 和服务切换等待独立授权。

已关闭 57018／57019 后端、57029 前端和 51314 专属 MySQL，核对四个监听和容器均已释放。已清理 DEV 冻结运行副本、补丁重放树、临时环境配置、合成 profile、依赖拷贝、构建产物和日志。候选、补丁及 40 项摘要保存在上列工作根目录，供独立验证及正式整合核对。该目录下的 `bootstrap_browser.py` 和 `browser-selfcheck.mjs` 作为临时合成辅助材料，读取独立的端口、库、UUID 和合成凭据环境变量。改成可复用参数后执行了 Python AST 与 Node 语法检查。正式整合、逐文件核对与必要证据持久化后，再回收工作根目录。


## R1 返工一 · 精确键编辑

[初次独立验证](checklist.md)在 `QA/电力` 停用后的已有指标编辑复现 404。路径段中的编码斜杠被 HTTP 路由拆段。返工沿用获批的 R01、R03、AC02，在 `PATCH /energy/metric-configs` 提供查询参数 `meterId`、`groupKey`、`metricKey`，管理页据此传原始键。两个路径共用原编辑处理和授权，旧路径的 OpenAPI operation 逐字节一致。

- 复核 40 项正式前像全部相符，`git apply --check` 和 `git diff --check HEAD` 通过。返工只改变 `backend/app/equipment_observation/api/routes.py`、`backend/tests/test_energy_sampling_groups.py`、`frontend-js/src/app/energy/api/observations.js` 及 `frontend-js/tests/module-registry/energy-sampling-groups.test.mjs` 的后像。
- 39 项聚焦后端测试、34 项聚焦前端测试和生产构建通过。后端验证未登录、非管理员和原编辑接口。Chrome 通过真实 Vite 与 `run.py`、隔离 MySQL 先新增并停用 `.`、`..`、`%2e`、`QA/电力`，再分别从指标弹窗编辑。4 个实际 PATCH 均返回 200，查询参数保持各自字面键，重载列表后显示更新值。正常旧路径同样返回 200。
- 新复验对象使用同一私有候选根。补丁 `/private/tmp/arch-energy-009-r1.kwo8yzh4/ARCH-ENERGY-009-r1-rework1.patch` 的 SHA-256 为 `54d7c45f4f2f66f2f845069fbce5c22d238577732ee09a9dc66e17ee3c16b911`。摘要 `/private/tmp/arch-energy-009-r1.kwo8yzh4/ARCH-ENERGY-009-r1-rework1-files.json` 的 SHA-256 为 `7911d5a5b385c3232bc94968450ef4108f50a316b7ce98e23a9df12064c3ade2`。初次验证的补丁与摘要原样保留。
- 返工已回收 56712 的专属容器及库、57039 与 57049 的隔离服务、两份回放树、合成配置、依赖拷贝及构建产物。重放返工补丁后 40 个后像全部匹配。工作根下的 `browser-rework.mjs` 使用调用方提供的独立端口及合成凭据，可用于复核。候选、两轮补丁与摘要保留至后续正式整合及验证证据固化。正式目标等待采用授权。


## R1 返工二 · 采样组 Unicode 长度

[第二轮独立验证](checklist.md)发现采样组弹窗使用原生 `maxlength`，在 UTF-16 下截短符合 R01 长度的补充平面字符。依据 R01、R04、AC03，移除三个输入的原生裁剪。组键按原值计算最多 64 个码点，双语名称先按服务端 Unicode 空白规则去除首尾再各计算最多 128 个码点。输入保留原值，超限时显示本地化提示、禁用按钮且阻止表单提交。仅变更采样组组件、中英 locale 与聚焦测试。

- Chrome 800×768 通过独立 Vite、`run.py` 和 MySQL 实测。原始键／双语名为 33／65／65 和 64／128／128 个补充平面码点时，正常输入和保存后精确匹配。名称含首尾 ASCII、U+0085 和 U+3000 空白时，在表单保留输入，提交值与服务端规则一致。将组键、任一名称分别超过上限一个码点，输入仍完整，显示提示。禁用保存且触发表单 submit 也无 POST 或 PATCH，重新读取目录无新增。
- 35 项前端聚焦测试通过，生产构建退出 0，模块装配通过。36 个文件后像与 QA2 完全一致，包括所有后端、Alembic、发布合同及后端测试。后端复验范围沿用 QA2，返工在正常入口验证配置页真实读写。
- 当前复验仍使用同一私有候选根。完整补丁 `/private/tmp/arch-energy-009-r1.kwo8yzh4/ARCH-ENERGY-009-r1-rework2.patch` 的 SHA-256 为 `fff1999b84f7972ae0fb892e82b3b4f4045644e5f056488b89cc54615c1b4f45`。摘要 `/private/tmp/arch-energy-009-r1.kwo8yzh4/ARCH-ENERGY-009-r1-rework2-files.json` 的 SHA-256 为 `69ee9c43fc8ea1822d391c48cef4bfab46a45b4e928f1e6a63a36da02f612c1c`。正式 40 个前像全部匹配，`git apply --check` 和 `git diff --check HEAD` 通过。前两轮补丁、摘要和 QA 记录保留。
- DEV 已释放 60734／57059／57069，回收专属容器、合成库、依赖拷贝、重放树、构建产物及运行配置。返工补丁重放后 40 个后像全匹配。工作根留存 `browser-unicode.mjs` 作为使用独立端口与合成凭据环境变量的复核辅助材料。候选、补丁和摘要随前两轮留至正式整合核对及证据固化。


## 2026-11-30 本机 dev 采用

按 Human Owner 本次授权，协调者核对了 `127.0.0.1:3307` 的目标库、Alembic 前驱 `b5a134be681f` 和补丁前像，短暂停止 `8000`。迁移前备份在无网络 MySQL 实例恢复，核对 71 张表、3,711 行、3 个触发器及既有能耗数据。真实 dev 升级至 `2acfa1b798e4`，精确回填 1 个采样组。既有 2 条样本和 2 条回执保持原样，样本、回执、指标、曲线四表的结构及数据摘要均一致。

正式工作树已整合并核对 40 个文件后像，`8000` 从停止到恢复健康约 13 秒。`5190` 实际 Chrome 核对了六个配置页签，首次进入、刷新和重新进入均默认显示「采样组配置」。14 项 GET 均返回 200，业务写入为 0。待 Human Owner 手工验收。[采用证据](evidence/r1-dev-adoption.json)

已回收原 `/private/tmp/arch-energy-009-r1.kwo8yzh4` 候选、恢复实例及浏览器临时资源。正式源码、迁移前备份和运行日志继续留存，备份及日志路径见采用证据。[可重放补丁](evidence/r1-candidate/ARCH-ENERGY-009-r1-rework2.patch)
