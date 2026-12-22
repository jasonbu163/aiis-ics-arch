<!--
  File Path: /platform-world/backend-python/app/README.zh-CN.md
  Description: 后端应用模块中文说明
  Main Features:
    - 解释 backend app 模块归属
    - 记录受控 package-aware manifest 自发现用法
    - 定义安全的模块注册边界
-->
# 后端 App 业务模块

[English version](README.md)

`platform-world/backend-python/app/` 承载 FastAPI 业务模块，以及后端组合根使用的受控 manifest 自发现。本目录 README 是结构说明，不是任务跟踪文件。后端工作状态继续归属 [../PLAN.zh-CN.md](../PLAN.zh-CN.md)，模块注册历史依据见 [MODULE_CONTRACT.md](MODULE_CONTRACT.md)。

公共模块允许包含可复用领域 Model / Schema / Service / CRUD 与业务 API。[energy](energy/README.zh-CN.md) 唯一归属能源价，[auxiliary](auxiliary/README.zh-CN.md) 归属班次业务，[maintenance](maintenance/README.zh-CN.md) 归属停机、故障与保养三类记录；已批准公共切片遵循[v1合同](MODULE_CONTRACT.zh-CN.md)；客户专属规则、页面、真实数据与资源仍归消费项目。

## 注册模型

后端使用受控 package-aware 自发现，而不是无边界扫描整个目录：

- [module_registry.py](module_registry.py) 只枚举已导入 `app` package 的直接子 package。
- 只有 `app.<module>.manifest` 直接导出类型为 `ModuleManifest` 且 `name` 严格匹配 package 名的 `manifest` 才 opt in。
- 没有 `manifest.py` 的 package 会被跳过，不提供 route 或 model；manifest 内部 import、导出类型错误和名称错误都会显式失败。
- [router.py](router.py) 继续集中负责 router 创建和路由汇总。
- enabled manifest 进入普通 router；disabled manifest 不进入 router，但仍导入其 model package 供 SQLAlchemy metadata 与 migration 检查。
- 导入 model 不执行 DDL 或迁移。共享 MySQL 表的变更须提交显式获批的 Python Alembic revision，EF Core 只映射已有表。补建缺表的 [schema-maintenance](../README.zh-CN.md) 不适用于共享库迁移。

安全与现场 runtime 边界保持显式：

- `user` 路由在 [router.py](router.py) 中直接挂载，因为认证和用户管理是安全边界入口。
- `control_agent` 路由直接挂载，因为它是现场 runtime 与授权边界 API。
- 已退役的 Worker-control 基础设施不再属于 `app/` 或普通自发现。

## 标准业务模块结构

```text
platform-world/backend-python/app/<module>/
├── __init__.py                  # 很薄的包入口；不做注册副作用
├── manifest.py                  # 只放 registry 元数据
├── api/
│   └── routes.py                # FastAPI APIRouter 定义
├── models/                      # SQLAlchemy 模型
├── schemas/                     # Pydantic 契约
├── crud/                        # 数据库访问 helper
├── services/                    # 业务编排与事务边界
├── mocks/                       # 业务 mock provider 包；无实现时也保留无副作用入口
└── seeds/                       # seed provider 包；导入时绝不执行写入
```

少数历史模块或特殊模块可能包含额外文件，但新增普通业务模块应向这个结构收敛。

## 项目本地参考源

当新模块需要对照当前 package 结构时，优先使用项目本地的
[`aiis_demo/`](aiis_demo/README.zh-CN.md)。它只作 reference，且固定为
`enabled=False`；因此正常组合不会暴露其 route。它的空 models package
会为 metadata discovery 导入，但不声明任何 table。不要把它当作业务模板、授权授予或 AIIS
shared skill/template。复制它时必须有意识地替换所有 demo 名称和 payload，重新设计业务权限；
一旦引入真实持久化，必须另行新增 Alembic migration。

## Manifest 规则

`manifest.py` 只声明元数据：

```python
from app.module_registry import ModuleManifest

manifest = ModuleManifest(
    name="equipment",
    order=50,
    routers=("app.equipment.api.routes:router",),
    models_package="app.equipment.models",
    permissions=("equipment",),
)
```

规则：

- `manifest.py` 必须可安全导入、无副作用。
- 导入 manifest 时不得打开数据库、消息 broker、PLC、摄像头、ERP 或网络连接。
- 导入 manifest 时不得启动线程、loop、timer、worker 或 migration。
- 路由字符串使用显式 `module:attribute` 导入路径。
- 显式声明 model package，确保 Alembic metadata 和测试能看到预期表。
- 合规 manifest 本身就是模块 opt-in；不再维护第二份中央模块清单。

## 新增普通业务模块

1. 创建 `platform-world/backend-python/app/<module>/`，固定包含 `__init__.py`、`manifest.py`、`api/`、`models/`、`schemas/`、`crud/`、`services/`、`mocks/` 和 `seeds/`。
2. 在 `api/routes.py` 中实现 `APIRouter`。
3. SQLAlchemy model 放在 `models/` 下，并在 `models/__init__.py` 中导入 Alembic 需要看到的模型。
4. 新增只包含元数据的 `manifest.py`。
5. 如果需要后端诊断 mock 数据，将 provider 放入 `mocks/`，并且只在 `settings.BACKEND_MOCK_ENABLED` 为 true 时由 Service 调用。
6. 保持 manifest 可安全导入，并新增或更新聚焦测试，覆盖 route、metadata 以及 enabled/disabled 语义。
7. 数据库结构变化必须新增 Alembic migration。registry model import 不替代 migration。

认证、高危控制、现场 runtime 这类边界模块，在没有明确架构决策前不要 opt in 普通自发现；它们必须保持显式边界。

## 离线自建模块 SOP

无法联网、没有生成器或只想手工新增普通后端业务模块时，使用这条路径。优先复制结构最接近的 registry-backed 模块，再有意识地改名。

1. 选择相近源模块。先用项目本地 [`aiis_demo/`](aiis_demo/README.zh-CN.md) 对照 package 与
   disabled 组合机制；已有业务行为可参考 `plan`、`monitor`、`equipment` 或 `quality`。不要用
   `user` 或 `control_agent` 作为普通模块模板。
2. 将目录复制为 `platform-world/backend-python/app/<new-module>/`。
3. 保持 `__init__.py` 很薄。它可以暴露包元信息，但不得注册 router、为了副作用导入 service，或启动运行时工作。
4. 将 Python 模块、类名、schema、service 函数和表名从旧业务含义改为新业务含义。
5. 更新 `api/routes.py`：route prefix、tags、endpoint 名称、依赖注入和 service 调用。
6. 更新 `schemas/`：请求、查询、响应和分页契约。后端内部保持 `snake_case`；前端输出 JSON 的 alias 由 schema / response 序列化负责。
7. 更新 `models/`：表名、索引、约束和关系。确保 `models/__init__.py` 导入 Alembic 必须看到的全部 model class。
8. 更新 `crud/`：只放持久化 helper。CRUD 函数不得提交或回滚事务。
9. 更新 `services/`：业务动作、事务边界、状态流转、审计 / 日志事件和外部集成处理。
10. 诊断 mock 固定放在 `mocks/`，seed provider 固定放在 `seeds/`；两个 package 都必须可安全导入，mock 使用仍由 `settings.BACKEND_MOCK_ENABLED` 保护。
11. 更新 `manifest.py`：`name`、`order`、`routers`、`models_package` 和 `permissions`。
12. 保持 manifest package 导入有效，由受控 immediate-child 自发现自动 opt in。
13. 任何数据库结构变化都必须新增 Alembic revision。registry model import 不替代 migration。
14. 新增或更新聚焦测试，覆盖 route 暴露、metadata 注册、响应契约和关键业务失败。

执行这条 SOP 时不要新增依赖。优先复用项目内 common response helper、schema base、日志工具和既有数据库 / session 模式。

## 复制 / 改名检查清单

复制已有后端模块后，从仓库根运行以下搜索。将 `aiis_demo` 换成新模块的目录名。

```bash
new_module=aiis_demo
module_path="platform-world/backend-python/app/$new_module"
rg -n "OldModule|OldBusinessName|old_business_table" "$module_path"
rg -n "$new_module|app\\.$new_module" "$module_path/manifest.py"
rg -n --glob '!**/*.md' 'api/mock\.py' "$module_path"
```

期望结果：

- 不再残留旧模块 import path，除非明确复用。
- `manifest.name` 与目录名完全一致。
- `manifest.routers` 指向新模块的 route 对象。
- 模块拥有数据表时，`manifest.models_package` 指向新模块 `models` 包。
- manifest 名称与直接 package 名完全一致，且没有把显式边界模块加入普通自发现。
- route prefix 和 tags 与新模块一致。
- 表名、schema 名、service 名、错误 / 状态 key 与新业务含义一致。
- 后端业务 mock 没有放在 `api/mock.py` 下。
- 任何 table、index、enum 或 constraint 变化都有 Alembic revision。

如果模块没有公开 HTTP API，则省略 `routers` 并说明原因。如果模块没有数据库表，则省略 `models_package`，并用测试证明该 registry 行为是有意的。

## Restart 与 no-hot-unload 语义

修改 manifest 的 `enabled` 可能触发开发 source watcher 对整个 backend 进程 autoreload；若 watcher
未重载，必须手动重启。新增、删除或改名模块/package，或改变 router/models/services 拓扑时，必须
重启 backend 进程或对应容器，使 discovery 与 composition 从零重建。正式/生产环境源码或 package
变化必须 restart/redeploy。已经组合的 FastAPI 应用不会 hot-unload 已挂载 router：运行中把 manifest
从 enabled 改为 disabled 只有重启后才生效。

## 分层边界

- API handler 保持很薄：鉴权、校验、依赖注入、调用 Service、返回 response model。
- Service 承载业务编排和事务边界。
- Service 负责在 `BACKEND_MOCK_ENABLED=true` 时选择模块内 mock provider；真实集成检查必须使用 `BACKEND_MOCK_ENABLED=false`。
- CRUD 只放持久化 helper，不提交或回滚事务。
- Domain 规则不导入 FastAPI 对象或数据库 Session。
- 后端内部使用 `snake_case`；前端输出 JSON 命名由后端 schema 和响应序列化负责。
- 设备与 PLC 仿真归 Control Agent 或 PLC 开发工具；后端业务 API mock 数据使用 `BACKEND_MOCK_ENABLED`。

## 验证

修改 registry-backed 模块后，从仓库根运行以下检查。

```bash
cd platform-world/backend-python
uv run pytest -m no_db -k 'not test_project_business_module_directories_are_absent_in_c2' \
  tests/test_module_structure.py tests/test_module_registry.py tests/test_core_migration_baseline.py
rg -n -P --glob '!**/*.md' "\\bMOCK_ENABLE\\b" app settings.py .env*.example
rg -n --glob '!**/*.md' "api/mock\\.py" app
```

冻结的 C2 用例需通过 `ARCH_ACQ002_HISTORICAL_BACKEND` 指定清退前的源码。按 [ARCH-ACQ-002 的验证记录](../../../plans/ARCH-ACQ-002-legacy-projection-retirement/checklist.md) 准备独立夹具后再运行该用例。

更大范围后端变更应运行对应聚焦测试，必要时再执行：

```bash
uv run python -m compileall -q app core database scripts tests
```

## 独立完整温控样本

[equipment](equipment/README.zh-CN.md)管理新async POST/GET temperature-samples、独立read/ingest权限及空值拒绝的模块本地设备scope。两表由d2后继e4f6a8b0c2d4显式增加；旧温控行和Projection descriptor不改，旧前端temperature-control仍用旧源。公开settings.resolve_env_file只计算共享dotenv路径，其他私有Settings不开放。源码检查不能替代另批数据库/运行采用。


## HTTP映射业务观测

equipment、performance与monitor分别拥有HTTP观测域，每个模块仅接受一个精确且区分大小写的业务设备键：
`EQUIPMENT_MAPPING_INGEST_ID`、`PERFORMANCE_MAPPING_INGEST_ID`、`MONITOR_MAPPING_INGEST_ID`。
空scope拒绝包括admin在内的全部caller，公开示例保持为空。POST须active admin及独立ingest权限，GET用对应read权限；
`equipment-mapping-ingest/read`、`performance-mapping-ingest/read`、`monitor-curve-ingest/read`不互授，不授予旧模块CRUD或页面权限。
BE003温控继续使用独立温控scope与权限。

显式后继`f6a8c0e2b4d6`增加三个模块回执、一个生产观察水位及七个业务表的nullable HTTP键，完整fixture为64表。
旧行设备键保持NULL，既有值/default/秒精度保留，不回填身份、不清理、seed或自动DDL。卷/zone精确键使用完整`VARBINARY(200)`比较。
原五条迁移及sync Services保留。数据库采用、可丢弃MySQL与浏览器运行证明仍需另行具体批准；源码检查不代表运行采用。
downgrade遇到HTTP数据、旧非空指标的NULL或不能无损恢复的非零毫秒即拒绝；业务回退保留全部已接收数据并选择旧来源。

HTTP采用带时区的UTC毫秒来源时间、严格camelCase JSON和稳定sampleId。省略观测保存NULL，显式null拒绝。
Numeric保持声明的小数位；FLOAT采用有界binary32规范化，相对误差≤1e-6、绝对误差≤max(1e-6,abs(input)×1e-6)，非零下溢拒绝。
回执与业务同事务提交，仅命名unique竞争有界恢复；提交未知返回可重试失败，客户端保持同sampleId。不伪造PLC来源。


## 匿名业务集成准备

[ARCH-BE-010 r1 A0](../../../plans/ARCH-BE-010-anonymous-business-integration/spec.md)新增 `/integration/` 下八条 typed 匿名 POST 准备及有限[公共原语](MODULE_CONTRACT.zh-CN.md#匿名集成原语)。旧认证接口和权限保持。三个模块开关默认关闭、设备和 producer scope 默认空、storage profile 默认 `unadopted`。关闭/越界请求403；A0准入合格仍在数据库依赖或业务访问前503。任何profile值均不能在本准备阶段接通业务写入。模块 `enabled=False` 经重组统一移除新旧整组路由。

四个新Model声明描述三张模块永久最小回执和生产观察事件索引，不执行DDL、不代表结构已迁移。共享表上海时间采用、精确Alembic接链、业务接线和可丢弃MySQL验证仍分别有gate。匿名producer/来源声明可被冒用，scope仅数据准入而非认证。[任务记录](../../../plans/ARCH-BE-010-anonymous-business-integration/tasks.md)保存待确认的源码时区/迁移提案。

## PLC事实owner

[plc_facts](plc_facts/README.zh-CN.md)是仅 API 的普通模块（order=36），提供 v2 样本上报和查询路由。当前开发阶段，调用者可免 Bearer 按登记来源上报，并按配置的 PLC/DB 范围读取。历史 v1 provider 和旧快照/Projection runtime 按 [ARCH-ACQ-002 r2](../../../plans/ARCH-ACQ-002-legacy-projection-retirement/spec.md)退出当前源码。


## BE010 r2源码边界

八路owner本地async业务入口已具备[闭合provider](../../../contracts/published/http-api/business-integration-v1/README.zh-CN.md)、永久最小回执及接BE009 0a2的显式1b3后继。默认仍未采用；13表41列旧时间adapter与外部凭据须在实际写入前具备真实目标证据。旧认证入口与保留的 owner 本地时间适配行为保持。源码/fixture计数及纯公共原语、owner维护export见[MODULE_CONTRACT](MODULE_CONTRACT.zh-CN.md)。数据库/Docker/B、历史转换及实际采用仍分别受gate约束。
