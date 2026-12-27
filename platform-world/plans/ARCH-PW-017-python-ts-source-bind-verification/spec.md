Task ID: ARCH-PW-017
Revision: r1
Status: owner_accepted
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已验收 r1 源码只读验证，按归属清退临时资源。组名与日常配置另案送审。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac 宿主机 Python + TS 源码连接已恢复的 bind 开发库
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-011

# 用源码登录一次，核对新库的计划列表

Human Owner 指示「接下来用 Python + TS 源码版本验证新库，控制好测试范围，先给我看看验证方案，C# 暂缓。」[011 QA28](../ARCH-PW-011-mac-database-only-bind-migration/checklist.md#r13-qa28) 已核恢复及重启，未验证业务接入。本次只建议临时连接，原库全程停机。不开 Docker Dev，不动外置库、C#、Prod、既有配置或用户密码。

## 1. 建议一次批准的范围

1. **只启新库。** 按[现有管理器](../../deployment/database-only.mjs)核登记与归属后仅对已恢复实例执行 up，禁止 create 或 rebuild。核唯一 bind、回环 3307、原库名、新 UUID、模式 1、上海偏移及持续停写。端口占用、身份冲突或无法确认隔离即停。只用容器内本地 DBA 管理一个临时 MySQL 账号。限制为 Docker 实际所见的本机来源，随机独立口令，不用通配 Host。仅授本库 `users`、`token_blacklist`、`task_field_config_state`、`task_field_definitions`、`plan_main` 五表 SELECT，禁写、角色和转授。应用不用 root 或触发器定义者。
2. **隔离配置。** 使用已备依赖及[日常入口](../../docs/python-typescript-development.zh-CN.md)，只为本次子进程提供临时环境。按 [Settings](../../backend-python/settings.py) 明确主库 MySQL、127.0.0.1、3307、核准库名和临时账号，测试、模拟、初始化、采集和观测关闭。必填 root 配置使用无效占位，JWT 用临时独立随机密钥。保留正常权限策略。源码会读取本地环境文件，先离线核最终生效配置，禁止旧连接、旧模块绑定或外部地址回退。`PW_TARGET_JSON` 属于[模块绑定](../../backend-python/app/equipment_observation/profile.py)，不作为主库选择器。启动前以同一应用连接参数只读核 `DATABASE()`、`@@server_uuid`、实际账号与权限，须与新目标登记一致，完成后复核。
3. **一条真实链路。** 后端 `uv run run.py` 仅监听 127.0.0.1:8000。前端 `pnpm dev --host 127.0.0.1 --strictPort` 固定 5191，[Vite](../../frontend-typescript/vite.config.ts) 明确 `VITE_API_BASE_URL=/api/v1`、`VITE_PROXY_TARGET=http://127.0.0.1:8000`，关闭 mock、演示账号和自动开页。Owner 在本机临时独立浏览器会话使用已有计划读取权限的 Web 账号登录一次，不在聊天传密码。只打开 [计划列表](http://127.0.0.1:5191/plan/list)，核 [字段配置及列表请求](../../frontend-typescript/src/app/plan/components/TaskPage.vue) 经 5191 到真实 API 成功。按同一筛选条件对照新库只读结果，核总数及首条任务号、状态和页面可见时间。若确为空，仅报告空结果一致，不造单。无权、异常请求或不一致即停，不扩大授权。

## 2. 副作用、验收和收尾

[启动生命周期](../../backend-python/core/registrar.py) 不自动建表或建号，健康接口不能证明连库。[登录](../../backend-python/app/user/api/v1/auth.py) 查用户并签发令牌，[前端](../../frontend-typescript/src/store/user.ts) 将登录态存入本地存储，登录后可能自动加载默认页。优先使用已有默认进入计划页的账号，禁止为验证改权限或浏览其他模块。退出接口会写黑名单，[过期令牌清理](../../backend-python/app/user/services/async_token_blacklist.py) 也可能删除记录。只用全新会话，不点退出、不刷新令牌。应用会产生日志及缓存，不承诺零本机写入。

通过须同时满足目标身份、最小权限、真实登录及列表核对。成功或异常均关闭临时浏览器并销毁会话，依次正常停本次 TS、Python，确认连接释放，删除并核销本次临时数据库账号，正常停回新库并核端口释放。身份不明不得猜测删除或停服，报告未收尾项。保留两端资产及回退条件。临时日志、记录限 `.local/ARCH-PW-017/`，不留凭据、令牌、业务内容或原始响应，验收后定向清理。Development 仅记录脱敏证据，独立 QA 不重跑。未授权写业务数据、改源码、长期切端或恢复旧服务。

## 3. r1 批准记录

送审稿 SHA-256 为 `4b613f8a509da799ec2f337635ac70182b1a6f56fd168c76a6d05a8f48854b2d`。

Human Owner 原话「批准 ARCH-PW-017 r1，按你的建议用 Python + TS 源码验证新库，控制好测试范围。原库保持停机，C# 暂缓，需要我登录的时候通知我。两个组的命名等验证完成后再处理。」

## 4. r1 终验记录

[QA3](checklist.md#r1-qa3) 通过后，Human Owner 原话「验收 ARCH-PW-017 r1，清理本次临时资源。接下来让 PM 出一版两个 Docker 组的命名调整和日常使用配置方案，我先看看。保留原库和回退条件，C# 暂缓。」

仅验收 Mac 上 Python + TS 的只读登录、默认计划列表总数和首项核对。不包含日常切换、写入或组名调整。

据协调方 2026-12-27 清退回执，核 tasks、QA3 和 6 份脱敏记录摘要、归属及无可见占用后，定向清退 `.local/ARCH-PW-017/` 中 8 个普通文件（含计时记录）、4 个输出链接本身及 8 个目录，逐项确认不存在。原库、新库和回退资产未动。
