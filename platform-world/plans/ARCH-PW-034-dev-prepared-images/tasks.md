Task ID: ARCH-PW-034
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification QA3，ARCH-PW-034 r1，仅离线
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python + TS Dev 首建复用应用镜像与可选构建参数
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 批准范围 → Development → fresh-context Verification → Human Owner 最终验收

## 实施顺序

1. 核对原回执、提交、源码和镜像，贯穿首次登记与初始化，验证无拉取或重建。
2. 隔离构建选项与运行配置，检查默认和混合源。
3. 双语排障与离线回归，记录正式工作树与限制。

## Developer handoff

Human Owner 已批准 [ARCH-PW-034 r1](spec.md)。基线 `db364983dc9e489420823a6ed0533b99afbe5f9e`，正式工作树已整合，未提交。以下 SHA-256 清单为 Development 实现、文档与测试，路径相对 platform-world/deployment。本文件另计。主会话独立维护 PW PLAN 与 plans/README 双语索引。未改 spec、checklist、业务、锁、Compose、迁移策略或现场配置。

## DEV 自检

- AC1。仅首次 create python-ts 可用开关。按原回执、候选标签、完整 ID、引擎、Git 原提交及其祖先关系、暂存和实际文件、三份镜像配置及隔离文件哈希核验。维护镜像按 COPY 范围检查，两个 Dev 镜像仅核实依赖输入。原版和本次下载选项版 Dockerfile 使用逐文件摘要白名单。无 Buildx、依赖下载或构建回退。依据原管理策略核实本地 MySQL。新项目标签绑定 ID，设置与 TLS 使用 ID，在 init-dev 重查身份，Compose 只创建容器、校验实际 Image 后再启动并检查健康。
- AC2–3。host 仅影响显式选定的 Python + TS Dev Buildx 命令。分源及正安全整数校验覆盖 Python 两镜像、前端及补建。npm 安装 pnpm 与 pnpm install 共享选源，仅后者接受并发和超时。默认构建选择与既有代理路径保留。check 区分宿主元数据与构建网络、实际压缩包。补充不支持 host 时的脱敏阶段和恢复提示。
- AC4。三组双语手册、中央方德排障表与根代码索引已同步。隔离 Git/CLI 替身模拟 Linux Desktop amd64、默认 bind 与显式 volume，执行实际 create、init-dev、stop、up 控制流。断言三次隔离核验、零 build/pull、一次迁移与初始化、失败不覆盖站点。覆盖引擎、标签及容器替换、缺 MySQL、角色/命令错配、源码/暂存/锁变化、迁移中断、项目冲突、混合源与恢复提示。用合成 ID、Git 内容和 CLI 回应隔离现场回执。另从真实本地 Git 对照原基线和更新后工作树，核实维护、Python、TS 输入分别为 487、2、3 个。四种引擎、amd64/arm64、两组合、旧站、database-only、Prod、独立部署按既有分层替身和合成模型回归，未在四台实机运行全生命周期。
- 首轮命令退出 1，三个旧 VM 缺新增的构建选项验证绑定，已补齐。新替身初版错误沿用 Mac 的默认 socket，改为显式模拟 Linux。暂存路径测试暴露相对路径问题，已显式使用 --relative，并按目录过滤替身输出。最终以下检查在 Darwin arm64、Node v22.19.0 的 platform-world/deployment 下退出 0。

```sh
mkdir -p ../../.local/ARCH-PW-034
export PW006_TEST_DIR="$(cd ../../.local/ARCH-PW-034 && pwd)"
for f in *.mjs lib/*.mjs windows/*.mjs tests/*.test.mjs; do node --check "$f" || exit 1; done
node --test tests/prepared.test.mjs
node --test tests/images.test.mjs
node --test tests/*.test.mjs windows/checks.test.mjs
node --input-type=module -e "import {manifests} from './lib/prepared.mjs'; console.log(Object.values(manifests('db364983dc9e489420823a6ed0533b99afbe5f9e')).map(s=>Object.keys(s).length))"
git diff --check
```

全量 141 项，140 通过、0 失败、1 跳过。缺少 pwsh，未运行 Windows Public help and invalid arguments。prepared 单跑 13 项，images 单跑 47 项。仅本地 docker compose config 解析合成模型和 docker compose create --help，其他 Docker、网络及 SQL 由替身响应。另用 `python3 -` 内联 pathlib、re 验证部署 README 和 docs/{dev,sources,install,troubleshooting} 五对相对链接、方德锚点和双语 node dev.mjs、node sources.mjs 命令列表，再以 `sh -n -c` 校验三份 Dockerfile 的 RUN 脚本，均退出 0。

## 限制与风险

原始完整 ID 由操作者信任，无法独立还原 stdin 参数、来源或构建签名。未来变更构建配方或维护 .dockerignore 后需重新审阅兼容范围。校验依赖 Linux 容器内已有 sh、find、sha256sum、uv 和前端工具，真实镜像内容、旧 Desktop 能力、bind 映射、TLS 与健康状态均待验证。检查与引擎操作分步执行，操作期间仍须独占现场，禁止并发替换标签、容器或工作树。未进行外网下载、真实镜像构建、容器启停、迁移、写库、现场接入或推送。目标机未更新，能否在原机成功启动尚未确认。另批后先核对现场原回执和本地目标，按 spec 的方德命令执行一次，验证服务健康、登录读库和 stop/up 数据持久性。

临时资源仅限测试夹具和日志。夹具已自动回收，旧回归中的既有任务临时目录参数已统一调整到本任务。保留 `.local/ARCH-PW-034/{pre.log,suite.log}` 供独立复核，验收且证据不再依赖后由主会话定向清理。无 Docker 或数据库资源。

## QA1 回修与第二次 Developer handoff

[QA1 记录](checklist.md) 的 F-001、F-002 按同一批准 r1 回修。基线仍为 `db364983dc9e489420823a6ed0533b99afbe5f9e`，正式工作树已整合，未提交。下表替换前次清单，本轮仅改变 dev.mjs、init-db.mjs、lib/prepared.mjs、tests/prepared.test.mjs 与本记录。前次 tasks 摘要为 `2a07daf019f4c9e3b52fa1442037c0c7e0a1236c23d0c9e24d9460ab04014494`。

- F-001。Compose create MySQL 后即固定容器 ID。启动后、初始化前、init-dev 子进程各关键阶段、写 ready 前后及应用创建与启动前后均重查同名容器的实际 ID、Image、运行和健康状态。子进程沿用父进程选定的 ID，SQL 仍按已确认容器 ID 操作，保留失败后回收临时授权逻辑。若在 ready 写入后才发生漂移，留存原初始化证据和数据，停止后续步骤。
- F-002。三角色探针启动前拒绝冲突的 PYTHON_VERSION 或 NODE_VERSION。对已核准全 ID 的只读隔离探针增加实际解释器版本检查，限定 Python 3.11、Node 22，不要求原镜像附加自定义标签或重新构建。实际解释器仍需现场另验。
- 测试。六个阶段分别单独替换 MySQL 容器 ID 或 Image，另对三个角色各注入一个冲突版本。开发自检先在原实现执行 `node --test tests/prepared.test.mjs`，退出 1，原 13 项通过、新 15 项失败。修复后同命令退出 0，28 项通过。从 tests 目录复跑 checklist 所列首段 stdin 复现命令，8 项通过，退出 0。按上文相同环境和命令重跑所有脚本语法、全套测试、真实 Git 清单和 git diff --check，均退出 0。156 项中 155 通过、0 失败、1 跳过，仍因缺 pwsh。真实 Git 清单仍为 487、2、3。无文档和配方变化。未联网，未操作真实容器或数据库，现场及授权边界同前。
- 临时资源。夹具自动回收，新增保留 `.local/ARCH-PW-034/qa1-{red,green,repro,suite}.log` 与上轮日志供复核，验收后证据不再依赖时由主会话定向清理。无 Docker 或数据库资源。

## QA2 回修与第三次 Developer handoff

[QA2](checklist.md) 续报 F-002。仍按批准的 ARCH-PW-034 r1，基线 `db364983dc9e489420823a6ed0533b99afbe5f9e`，正式工作树已整合，未提交。第二轮 tasks SHA-256 为 `35cd54a40dac74eec223095f8aa5ac554e9ca037856cd283fc081564dcabced5`。本轮只修改 lib/prepared.mjs、tests/prepared.test.mjs 和本记录。下表为当前 23 个文件的交接清单。

- 同时执行 [项目 Node 最低要求](../../frontend-typescript/package.json) 和 Node 22 镜像约束。元数据与解释器探针共用同一条版本表达式。拒绝 22.18.x、其他主版本、缺段、多行、前导零及预发布等输入。22.19.0 及后续 22.x 稳定版本可通过。保留旧成品无附加标签时的只读探针。
- 维护和 Python Dev 在隔离探针设置 UV_OFFLINE=1 查询 uv 0.7.8。TS 通过 Node 只读核实 npm 全局安装的 pnpm 11.11.0 包与实际命令指向，不启动 pnpm 及其自动版本下载。测试用本地临时模拟安装目录、错误版本、被替换的命令和 uv 版本输出，未运行真实镜像。
- 在 platform-world/deployment 执行 `node --test tests/prepared.test.mjs`。首次退出 1，既有 28 项通过、新增版本边界用例失败。回修并补齐工具验证后退出 0，30 项通过。进入 tests 目录以 awk 分别提取 checklist 的 QA1 和 QA2 原始复现块交由 sh 执行，退出 0，分别 8 项和 6 项通过。以 `sed "s/cp.execFileSync('sh'/cp.execFileSync('dash'/g" prepared.test.mjs | node --input-type=module` 再验证另一种 POSIX shell，退出 0，30 项通过。未安装 BusyBox，无法直接跑 Alpine ash。探针使用 POSIX sh 与 grep -E，真实镜像中解释器、全局 npm 安装布局与命令仍需另批实测。
- 按首轮同一环境和命令重跑全部脚本语法、全套测试、真实 Git 清单和 git diff --check，退出 0。全量 158 项中 157 通过，0 失败，缺少 pwsh 跳过 1 项。真实 Git 输入数仍为 487、2、3。本轮未修改 Dockerfile、双语说明、其他部署入口或任何现场状态。未联网、操作真实容器或数据库，目标机尚未确认可用。
- 临时夹具已回收，新增保留 `.local/ARCH-PW-034/qa2-{red,green,repro,dash,suite}.log` 与前轮日志供复核，验收且证据不再依赖时由主会话清理。无 Docker 或数据库资源。

## SHA-256

```text
01258e7698a595735fec7f44f991964b9597396769813cc83317272e897a593b  ../../CODE_INDEX.md
05185d68b4118c6dfae87992955623371ece99d667c34a9b60c583c297fe4640  ../backend-python/Dockerfile
eb229bcdfea3a9578b0752e75f3151a7ec8e37e4129de0466f0992c1a1e13a67  ../backend-python/Dockerfile.dev
2fd95cf58899bab511e9ea4b618144533c5317e9057cadc339cd9b934ae6dd18  ../frontend-typescript/Dockerfile.dev
d8fb5b2d1f6e436573f73f34e60e6d8bc2706b375bdab02071f3cfca50009cb9  dev.mjs
4814a7ee9c18725fb73c71e81ebdb1fde636ac304b5e691a181bbf34188698c7  init-db.mjs
08ffe0d424a8b6cc42e3237dbf388a6ad0971426c5182079add6bcefd1ddd93f  sources.mjs
073bafddcd365f95e185ed4200b6a4a814c55c93d3b8bb4bd83f8bc8c5ab0a9f  lib/prepare.mjs
7e61074734cbb6dca9366ffee3b9a28d2c0a6de8482311f6798791b95b8ba2a4  lib/prepared.mjs
de6f88b535c28e6219f5f2ed13d50f84e9bdc2dcf57b8c2f8ff4d27a40ff6590  lib/engine.mjs
424da570003e78e2835becbd572c5db15a5fe6287e7c1f5aeb37f7e75076232a  lib/project.mjs
9eeaab4436d655d4a85e98e1e2686145899419a63ebb6530e559ad887ee93689  tests/bootstrap.test.mjs
722b6d76d9245bd351fa87efe2edaaed47701588df9bd365bc3c942aaa02c3f3  tests/dev.test.mjs
585e32f44350140c5c322d48e4a4135e352b3f7a5b8cf812adfc870901be3b3b  tests/engine.test.mjs
f73fd7282006490efa7fa2c652512c60ad2bbcb0f6b18b9529ffd45b6f81f64d  tests/images.test.mjs
8b7aa1cb2d79599df80a240e8ac29626352994a09ecb294c4123be1dc0aa889b  tests/prepared.test.mjs
4705011d1295b66ba60da35daeb87a4da5c703dd2a7604c4429f4aa449be614a  tests/sources.test.mjs
8380344d70bb3ae9b1d0189ed18078c2f3844f24f584a98c7d879409a80a065f  docs/dev.md
8c084bab2379509c0fffd332334c3822b10871a83f3b9d45312b640d3462264a  docs/dev.zh-CN.md
2909b4f840bd250c193e0d3ccd3b98572169663500c2b55375b2392b3b491f53  docs/sources.md
7ef9be282ed17ac427c83d525cb7f43b590c4057f4693575faf0bb9d83753ad2  docs/sources.zh-CN.md
887da9d1c4cf9b385dba134a5cd334ce0619f2f41d5abb04a921847ab5e7d659  docs/troubleshooting.md
7f4390387225fe9feb2466ac3d3b4ebd18a64903c5bab2b81099b2e1ac93c414  docs/troubleshooting.zh-CN.md
```
