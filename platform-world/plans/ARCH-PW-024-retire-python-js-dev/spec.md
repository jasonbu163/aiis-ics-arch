Task ID: ARCH-PW-024
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 r1 实施和离线验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署入口与安装说明
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-023, ARCH-PW-022

# 退役 Python + JS 独立 Docker Dev，保留 Prod 兼容部署

[统一 Dev 启动器](../../deployment/dev.mjs)只支持 Python + TS 和 C# + JS，[部署总览](../../deployment/README.zh-CN.md)仍把旧 Python + JS 开发栈列为现行。两套主力组合继续优先推荐。Python + JS 可在宿主机源码联调，也保留生产交付。

## 范围与顺序

以下路径相对 `platform-world/`。以当前工作树含 [023](../ARCH-PW-023-python-env-and-deployment/spec.md) 的改动为基线。

1. **退役旧入口。** 先核对引用，只删除 `deployment/python-javascript/` 下的 `docker-compose.dev.yml` 和 `.env.docker.dev.example`。清理部署脚本、帮助和测试中只服务于该栈的分支。保留 `frontend-javascript`、两端共享的 Dockerfile、前端 Dev 示例、`init-db.mjs` 的 JS 生产路径及旧权限迁移核对。
2. **统一安装说明。** 同步 `deployment/` 的中英文总览、安装、Dev、Prod 和组合手册及相关 env 示例。按场景列出首装、已有站启动、必填与可选项、自动生成文件和验证步骤。同步根及 PW 相关 README、`docs/backend-configuration-guide.*`、仓根 `CODE_INDEX.md` 和 `docs/multi-project-pm.md` 的现行指引。保留历史记录。
3. **不改变部署行为。** 脚本和示例限上述入口、引用及说明。保留两套主力现有端口、权限、密钥、存储和初始化规则。无新增开关、SQL 凭据输入或自动迁移。旧站保留原版本和数据，禁止用新 Dev 接管旧卷。

## 安装内容与离线验收

| 场景 | 开发自检与独立复核均须通过 |
| --- | --- |
| 主力 Dev | 用合成配置和命令替身分别核对 `python-ts`、`csharp-js` 的首次创建、日常启动、双向切换及重建。默认免填，`.env.dev` 仅按需改绑定和 Python 权限。首次自动生成 `db.env`、`app.env`，初始化配套库、应用账号和 admin。两套分时复用同一 Dev 库，默认 bind，不重置凭据。 |
| 主力 Prod | 两套分别核对 Win/Linux 外置库托管入口、授权与生成配置。区分新空库初始化和已初始化库接入。Python + TS 手工 Compose 复用现有 database-only 时，示例说明 `PW_DB_NETWORK` 和 `PW_ENV_FILE`，私有 `app.env` 只填一次连接。核对不重建库、不重复初始化。 |
| Python + JS | 旧 Dev 命令和有效引用清零。手工 Prod Compose 与示例、Windows JS 选项、`standalone/python-javascript/` 的配置解析和路径仍有效。统一 Dev 不接受 `python-js`。 |
| 测试与文档 | 核对 `deployment/` 下 `dev.test.mjs`、`windows/checks.test.mjs`、`python-typescript/test_rehearse_storage.py` 和 `backend-python/tests/test_mapping_compatibility.py`。保留混合测试中 database-only、Prod 等断言。核对双语命令、链接、锚点及示例完整性，新检出无需本机旧文件。 |

**边界与回退。** 若发现共享依赖受损，停下并仅恢复本次差异。不得改业务代码、真实 env、归档、数据库、授权或运行资源。Docker 实跑、现场验证及 022 的 MySQL 1130 补测另批。

**r1 批准记录。** 2026-12-28（上海时间），Human Owner 批准的待审稿 SHA256 为 `c01538564483e9c59ca18c2caee49de79d6c6a1387be0bbf2c77342cdf6948be`。原话如下。

> 可以，批准 ARCH-PW-024 r1，按这个方案开发。部署脚本、env 示例和中英文安装文档同步调整，确保不影响 Python + TS 和 C# + JS。

按 `project-governance`、`project-tooling` 和 `docker-project-ops` 交开发，交接后由独立 Verification 验证。
