Task ID: ARCH-PW-033
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification QA3，ARCH-PW-033 r1 仅离线
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Docker Dev 本机引擎、国内镜像与本地复用
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

## 交接对象

Human Owner 已批准 r1 实施及离线验证。基线 `ab096e22bac019e742fbfe2d9bacdc2f3a0cddef`，已整合至正式工作树，未提交。下方 SHA-256 清单含本次实现、文档和测试，路径相对 platform-world/deployment。本文件另计。主会话维护 PW PLAN 和 plans/README 双语索引。未改 spec、checklist、Compose、策略、锁文件、业务或真实配置。

## DEV 自检

- AC1。Dev 验证所选本机端点、Linux 容器、Desktop 身份、引擎 ID、平台与覆盖变量。共享 docker/vacant 和准备命令显式使用选定 context，直接子进程继承当前进程的 DOCKER_CONTEXT，init-dev 重新验证私有 engine.json。原生 Linux 仍按原路径比对，只有经过 Dev 验证的 Linux Desktop 识别 Desktop 挂载前缀。原有 bind 权限、卷、实例和旧站点归属检查保留。按操作检查 Compose 参数、docker driver、Buildx 端点和平台、加载能力，未切换全局 context。
- AC2–3。cn 未加载镜像加速时优先 DaoCloud library，已有加速时优先 Hub，限定基础仓库连接错误可改用另一条等价路径。官方源、uv、MCR、包源和代理保留。check 将 Hub 和直接镜像站视为可选路径，401 只对 registry 作为认证挑战。按 Dockerfile 原摘要、完整 ID 和平台核对 Python、Node、uv，MySQL 按策略版本、镜像环境与平台核对。日常应用重建与首装共用真实 Buildx 输入，未重建原维护镜像或库。prepare 不运行容器、不建站和卷。
- AC4。四平台、两组合、两种来源通过替身按实际 CLI 参数检查冷、暖及日常重建。额外覆盖四镜像预热、部分缺失、错误平台和摘要、标签冲突、Mac 已配代理和加速、Hub 超时、元数据回退、无服务、错误 builder、同名资源及切换引擎拒绝。原有 VM、离线 Compose 模型和 Windows 测试覆盖 bind、volume、旧站点、初始化、database-only、Prod 和独立部署。组合按层验证，未模拟每种平台完整服务生命周期。
- 首轮回归暴露旧替身未模拟前移的应用镜像查询，补齐后通过。负例发现 --wait-timeout 误当 --wait，已限定完整参数。宿主 HTTPS 测试的 Linux 假端点与 Mac 宿主不符，已按测试宿主选择合成端点。最终结果如下。

在 Darwin arm64、Node v22.19.0，从 platform-world/deployment 执行，以下均退出 0。

```sh
export PW006_TEST_DIR="$(cd ../../.local/ARCH-PW-033 && pwd)"
for f in dev.mjs sources.mjs init-db.mjs lib/{bind,engine,images,prepare}.mjs windows/common.mjs tests/*.test.mjs; do node --check "$f" || exit 1; done
node --test tests/*.test.mjs windows/checks.test.mjs
git diff --check
```

首次运行前用 `mkdir -p ../../.local/ARCH-PW-033` 建隔离目录。109 项中 108 通过、0 失败、1 跳过，本机无 pwsh，无法运行 Windows Public help and invalid arguments。仅本地 docker compose config 解析合成模型，其他 Docker 和 HTTPS 调用均为离线替身。另以 `python3 -` 配合 pathlib、re 提取五对 README 和 docs/{install,dev,sources,troubleshooting} 的 Markdown 相对链接检查目标文件，并比较两种语言 node dev.mjs、node sources.mjs 命令排序结果，退出 0，五组一致。

## 限制与现场待验

方德 Linux Desktop、Linux 原生、Mac Desktop、Windows Desktop 均仅模拟本次运行行为，全部实机待验。尤其是旧 Desktop 4.8、Buildx 0.8.2、Engine 20.10 的实际能力和挂载权限，镜像站可达性、MySQL 镜像版本字段和 BuildKit 元数据请求均需另验。缓存命中仍可能下载依赖。未联网拉取、真实构建、建库、迁移、启动或停止服务，未发布。目标环境可用性未确认。获独立授权后先在方德保留四镜像执行 check 和两次 prepare，另用隔离环境验冷缓存。新站点建库、登录读库及 stop/up 保留数据另批。禁止清缓存或重复初始化。

## 实现清单

```
7b7e28e9017c253779babd3e5088876798e6a8b0d476eed33ea6dcc3bcba940b  ../backend-python/Dockerfile
5d4f9ff30c947183ca28375ffe94599d2573e84aab23534085d9c91cf51a740b  ../backend-python/Dockerfile.dev
6b5808acce939db1b4c277baa6ab530df89191ce2efc8bd5262f8e44c3cbf5a4  ../frontend-javascript/Dockerfile.dev
45470fe1907f2cca28df1c4b02742fe2851ee8d170793c228be38bf2993fd725  ../frontend-typescript/Dockerfile.dev
6b625d82a55924489c0d9c1b651b24560e5bc2b4e405cc8a59fb7e033d31c2da  README.md
04fc92d1a52f90bc48a232c3d918521d0ddafa69c48c7dbb2467ce30b6aa6eeb  README.zh-CN.md
bca7b18b437bb52d4d526076b6391dd2d6468ca0600003ec58118114f8582031  docs/dev.md
581e8950d00470637a48204dcb11d8411bd36f239bde16a989672d7f1902955d  docs/dev.zh-CN.md
6ca78e3a229f25a87f87d656bce9e7a17f7d094d4a671a2967a0f95625f666f5  docs/install.md
6f3539715ed2b888d6445283abec6edb16b7092b026957a556e5be8966bfc6b6  docs/install.zh-CN.md
62ad56e8893d97c6e0d96eb2cdf9dba1dbca227ddfe4380cdf0b9bc8c82a230e  docs/sources.md
b6d7a168970e2df5f57ddf48f7b20c4caf5b324f980054a02c6e16631edf252d  docs/sources.zh-CN.md
d39d3b2dba8c6c3afe55ad9f8b57cf2e624ffb1a4333da05cb732c691e5fd2a0  docs/troubleshooting.md
a9f00715f1c2d78a5ed3784b73f3f23addaec3d7b04942a15b53e6d4194ad2e5  docs/troubleshooting.zh-CN.md
f233e71944b381aafc8538704271f28b4027ab0f7b56d2dc191f99782bc7c441  dev.mjs
8dccbc90a4b2b8d74334e45069a6b1bb66e29768ce4f996f9a73ce1aec9256dc  init-db.mjs
db05f5ecb8415cd750e8ebf73dca5d4be44c544ebfaa1bd61d2391d112da4e7a  sources.mjs
8f6fc93820defd9b4f2bac120b9ea7b67677f44092d6d19e74aa82457b99d9c8  lib/bind.mjs
3cf3d1fea6fe14279cd5f7ce7f0e5affef1093bb122de106986fe76454e064a4  lib/engine.mjs
27d8251482c413bf5d5a0aa69f2ee551493d3627f04a6010c1b9ecdb14b6e404  lib/images.mjs
2486df8becb04573b098218fd5278c9c6d1972bf6544731487d16a9eb327b0e2  lib/prepare.mjs
df19bb28e70c9a9ace8d6bbbb650885fb8ac5f0522889504b026bc7d25f5b83d  windows/common.mjs
503004e9512c052218e5974d0e2b19f5ac6190286d9d390b55faca7a7bceaf90  tests/bootstrap.test.mjs
552657f3f833011cb08a8de9bdc5c1d8fbbca1ad8a4aee5f61f9371149a2eb03  tests/dev.test.mjs
c4b6554bbfc1dfa5500aa489d84cda2ae85067a1d0096ba2b81e95ad5e572fa8  tests/engine.test.mjs
b7eed763ef7b422e12b831d52d4cee183f76bdd643148fc5a19e0f6024dbcb3f  tests/images.test.mjs
a3297368973ff41126a38ebee247dbfa0081f8c6fd8fd495d9fe02f2cac590b0  tests/sources.test.mjs

```

临时资源已回收。测试用例清理了合成站点，已移除本次 .local/ARCH-PW-033 下的 images.log 和 test.log 及空目录。无保留资源。

## QA1 返工后的第二次 developer_handoff

正式工作树仍基于 `ab096e22bac019e742fbfe2d9bacdc2f3a0cddef`，未提交。上方 27 项清单已刷新为本次交接。首次交接版本和失败证据见 checklist.md 的 QA1。返工仅改 dev.mjs、lib/engine.mjs、lib/prepare.mjs、tests/engine.test.mjs、tests/images.test.mjs 及本记录。

- F-R1-QA1-001。完整输出中的摘要、完整性或平台异常优先于暂时网络故障，诊断保留脱敏域名并阻止切源。加入五组超时混合异常的一次拉取断言及单独超时允许等价切源的对照。
- F-R1-QA1-002。dev.mjs 将目标组合和动作一同传入。仅首建要求 up --pull，仅已建站要求 start --wait，仅 C# 组合要求 create --no-build 和 --no-recreate。两组合四动作逐项去掉各参数，验证无关能力不阻断、必要能力缺失即停止。
- 先用 `node --test tests/{engine,images}.test.mjs` 复现，退出 1，6 项失败。首次全量复跑退出 1，发现提前返回丢失脱敏域名，已修复。Darwin arm64、Node v22.19.0，仍在 platform-world/deployment 下执行如下命令，最终均退出 0。

```sh
export PW006_TEST_DIR="$(pwd)/../../.local/ARCH-PW-033"
for f in dev.mjs sources.mjs init-db.mjs lib/{bind,engine,images,prepare}.mjs windows/common.mjs tests/*.test.mjs windows/checks.test.mjs; do node --check "$f" || exit 1; done
node --test tests/*.test.mjs windows/checks.test.mjs
git diff --check
sed -n '/^[0-9a-f]\{64\}  /p' ../plans/ARCH-PW-033*/tasks.md | shasum -a 256 -c -
```

116 项，115 通过、0 失败、1 项仍因缺少 pwsh 跳过。上述 python3 双语链接和命令检查也复跑退出 0。实机和环境限制同首次交接。没有真实网络拉取、Docker 构建或启停、数据库或现场操作。待 fresh-context Verification 独立复验。

返工日志 retest.log 已回收。QA1 留下的空目录 `.local/ARCH-PW-033/` 供复验，交协调方在验收后清理。无其他保留资源。

## QA2 返工后的第三次 developer_handoff

ARCH-PW-033 r1，正式工作树仍基于 `ab096e22bac019e742fbfe2d9bacdc2f3a0cddef`，已整合，未提交。上方清单 27 项已刷新。相对第二次交接仅修改 `lib/prepare.mjs`、`tests/images.test.mjs` 和本记录。

- F-R1-QA2-001。平台错配和层大小校验错误单独诊断。将切源判断与日志摘要分开，要求 Docker 命令明确退出 1、无进程异常、输出流终态唯一，且最后一行符合基础镜像拉取或特定 BuildKit 元数据请求的网络故障形式。完整性和平台异常仍优先停止。未知终态、无法确定 stdout/stderr 先后顺序、缺包、认证和限流不自动换源。较少见的网络诊断格式可能需要手工排查。
- `node --test tests/images.test.mjs` 首次退出 1，复现 QA2 两例、两个未知拉取终态和一个未知构建终态。修正后退出 0，44 项通过。另补双流顺序不明时只拉取一次的测试。纯超时、DNS、拒绝连接与 Hub 元数据超时仍按限制回退。
- 在 Darwin arm64、Node v22.19.0、platform-world/deployment 逐条复跑第二次交接命令块及上述 `python3 -` 五对双语文件链接和命令检查，均退出 0。全套 125 项中 124 通过、0 失败、1 项因无 pwsh 跳过。27 项 SHA-256 均匹配。等待独立复验。未联网下载、实际构建、启停服务或操作数据库，四平台实机可用性仍待授权验证。

返工日志 round3.log 已回收。保留 QA1 空目录 `.local/ARCH-PW-033/` 供复测，验收后由协调方清理。无其他保留资源。
