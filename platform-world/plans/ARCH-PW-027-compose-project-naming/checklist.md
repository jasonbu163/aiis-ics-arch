Task ID: ARCH-PW-027
Revision: r2
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: QA2 → Human Owner，等待 ARCH-PW-027 r2 最终验收
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: PW Docker Compose 项目分组命名
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

## QA1 独立离线复核

**qa_failed**。新建 Dev 会漏检与 Python 后端日志卷同名且无项目标签的孤立卷。其余已核项目见下表。未作 Human Owner 最终验收。

收到 [r2 开发交接](tasks.md) 后以 fresh context 对照 [获批规格](spec.md#r2-review) 及正式工作树复核。环境为 Darwin arm64、Node v22.19.0、HEAD `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。候选已整合至正式工作树，未提交。工作树已有并行改动，按本次前态分离增量。

| 项目 | 结果 | 独立证据 |
| --- | --- | --- |
| AC01 | 通过 | 两个启动包装脚本均透传参数。合成日常、022、026、078、999、轮次及存储选项与非法、重复参数检查通过。命名只在 Dev create 和单站 prepare 解析，后续操作不接收改名选项。 |
| AC02 | 通过，限离线 | 核对 dev.mjs 的 create 前置顺序、两套组合共用的 `-p`、切换及重建路径和按原对象控制的逻辑。两套 Prod prepare 合成文件的应用、私有库 `-db`、网络与随机业务 ID 一致。对照 init-db.mjs、Dev、独立库、bind、volume、两套 Python Prod 及 app-private 的 Compose 引用和手工示例。独立库两种模式的合成创建、UUID 登记、启停、状态和重建通过。Dev 测试在准备写入、模型查询或控制边界拦截，后续调用按源码核对。 |
| AC03 | **失败** | F-R2-QA1-001。其余定向模拟涵盖旧随机名、018 固定 bind、固定 volume、同站二次创建拒绝、端口冲突、模式交叉、pending、已停项目、同名网络及部分孤立卷、镜像冲突、缺卷、标签与 token、额外使用者、UUID 和挂载异常。旧手工、自定义及托管控制器未纳入本次增量。 |
| AC04 | 通过 | 6 个 Node 语法检查、原定 9 个测试、正式文件摘要、相对链接及差异检查均通过。原测试没有列出 Python 日志卷。 |

### F-R2-QA1-001 · 无标签的同名后端日志卷未阻断新建

[Python Dev Compose](../../deployment/python-typescript/docker-compose.dev.yml) 第 34、80 行声明 `backend_logs:/app/logs`。预期卷名为 `<project>_backend_logs`。[项目检查](../../deployment/project.mjs) 第 30–45 行按项目标签枚举后，逐名检查了 MySQL、C# 和随机 ID 派生的卷，漏掉该卷。若只有 `aiis-ics-arch-dev_backend_logs` 被无标签卷占用，检查返回成功，[Dev 入口](../../deployment/dev.mjs) 第 190–194 行可继续准备镜像和写入站点，违反规格 §3.1 的冲突即停要求。未实测 Docker 是否最终复用该卷。

在 `platform-world/deployment/` 用与原冲突测试相同的注入方式复核 AC03 的孤立卷分支。以下命令退出 1，报 `AssertionError [ERR_ASSERTION]: Missing expected exception.`。预期应在准备和写入前抛出占用错误。

```sh
node --input-type=module <<'JS'
import {unusedProject} from './project.mjs'
import assert from 'node:assert/strict'
const project='aiis-ics-arch-dev',id='pw123456abcdef'
const conflict=project+'_backend_logs'
assert.throws(()=>unusedProject(project,id,()=>'',(kind,key)=>{if(kind==='volume' && key===conflict)throw Error('occupied')}),/occupied/)
JS
```

交回 Development 在 r2 内补齐该预期卷名的检查和对应冲突断言。重新交接后由新的独立 QA 复核。

### 其他命令和交付核对

以下命令均退出 0。部署目录执行：

```sh
set -e
for f in {dev,init-db,database-only,project,storage,dev.test}.mjs; do node --check "$f"; done
node --test --test-name-pattern='ARCH-PW-027|Dev rejects invalid inputs|ARCH-PW-012|database-only checks the actual|new volumes reject|Mac manual Prod' dev.test.mjs
git diff --check -- {dev,init-db,database-only,storage,dev.test}.mjs {README,storage,linux-dev,windows}{,.zh-CN}.md python-{typescript,javascript}/{README{,.zh-CN}.md,.env.prod.example}
shasum -a 256 -c ../../.local/ARCH-PW-027/dev.sha256
```

- 9/9 与 Development 的 TAP 一致。20 个文件摘要一致。任务临时目录执行 `shasum -a 256 dev.patch dev.sha256`，分别得到 `0fce17bbfcbaa918d42b8b4cb0ddaa033ba7c1079f66d00071359fc3f6df25fc` 和 `061330dfc7c910b231727070555958fd772b6b38bb1e5d1bc6c96f031e91d31f`。本轮 project.mjs 摘要为 `16bfa3567da2bd058ee8d70e95860cb423c4020cab6786ecec85ae0f8b64e5d8`。
- 根目录执行 `python3 -`，用 pathlib、difflib 和 re 从 19 个前态文件及新增 project.mjs 重算差异，与交接补丁逐字一致。增量无行尾空白，12 份部署文档 316 处相对路径存在。另核对 CODE_INDEX.md 新链接与实际文件、PW 双语 PLAN 及目录的 r2 行和规格锚点。未检查外链和正文全部锚点。
- 未读取真实配置，未调用 Docker、网络、数据库或既有实例，未改动实现、测试、其他任务或托管 Prod。Desktop 组名实显、三平台及业务运行未验证，目标环境可用性未确认。

### 临时资源

本轮测试产生的 `.local/ARCH-PW-027/names-*` 由用例自行回收，已核无残留。保留同目录的 `before/`、`dev.patch`、`dev.sha256`、`dev.tap` 和协调者的 `r2/notifier/`，供返工、复核和执行窗口收尾使用。Owner 验收且无依赖后由协调者核对归属并定向清理。本轮无其他临时资源。

## QA2 独立离线复核

**qa_passed**。收到 r2 第二次 developer_handoff 后，在新的独立上下文复核正式工作树，环境与 QA1 相同。F-R2-QA1-001 已关闭，AC03 通过。AC01、AC02、AC03 其他分支及 AC04 未变部分沿用 QA1 证据。无未决 QA 阻塞，交 Human Owner 最终验收。

- 交接目录执行 `shasum -a 256 dev{,2}.{patch,sha256}` 退出 0。首轮摘要与 QA1 一致，第二轮补丁及清单分别为 `d18a89ffed5e6c08619704d5288bd7b71bceac06009f027a8e4005db54dad31f`、`bbcfd7dd2ea93ca05d861466c0f6f9caac5ef790d8a0c7915bb1e98f465865a6`。`diff dev.patch dev2.patch` 和 `diff dev.sha256 dev2.sha256` 均退出 1，仅两行、两个文件有差异。
- 在部署目录执行 `shasum -a 256 -c ../../.local/ARCH-PW-027/dev2.sha256`，20/20 一致。`python3 -` 在内存中仅移除 project.mjs:41、dev.test.mjs:827 各一处新增的 `project+'_backend_logs',` 后，全部文件均匹配 QA1 摘要，新增行无尾随空白。两项均退出 0。候选已整合，未提交。
- 两套 Dev 在 dev.mjs:190 调用同一检查，先按卷名核对 Python 日志卷，再准备镜像和写站点。复核 dev2-red.tap 的缺失异常与 dev2.tap 的通过结果。独立执行上文 QA1 原样复现命令，模拟无标签且仅该卷名被占用时已捕获预期异常，退出 0。`node --test --test-name-pattern='ARCH-PW-027 reject stopped' dev.test.mjs` 通过 1/1，`node --check project.mjs`、`node --check dev.test.mjs`、`git diff --check -- dev.test.mjs` 均退出 0。
- 仅离线验证，未读取真实配置、调用 Docker、联网、连库或操作实例。沿用 QA1 实机限制，未确认目标环境可用性。

临时资源：QA2 无临时资源。保留 QA1 所列材料及同目录的 `dev2.patch`、`dev2.sha256`、`dev2-red.tap`、`dev2.tap` 供验收核对，Owner 验收且无依赖后由协调者定向清理。
