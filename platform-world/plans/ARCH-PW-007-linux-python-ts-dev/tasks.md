Task ID: ARCH-PW-007
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 2026-12-26，交 fresh-context Verification 按 r1 静态复核
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner

## 实施与交接

依据[已批准规格](spec.md)，正式工作树 /Users/jason/Desktop/DreamCode/aiis-ics-arch，HEAD 5c4fd53164792741d4aa1661923fc6c417340281，未提交。开发面为下列 platform-world/deployment 文件及本记录，协调者另维护机械索引。

| 文件 | SHA-256 |
| --- | --- |
| [linux-dev.md](../../deployment/linux-dev.md) | 4ec5a30de6efb153347a50e50e9d0c57d588ed499ef51b1af0eedd2012d19898 |
| [linux-dev.zh-CN.md](../../deployment/linux-dev.zh-CN.md) | c42d31a3a5fbc3543558da19b516979c15f3252671cf5d1048dade4d871e8793 |
| [README.md](../../deployment/README.md) | 44aeaa189899e997fbc0674db5d42c1aaae771ccf8b34be93dc59441f9bb1a8c |
| [README.zh-CN.md](../../deployment/README.zh-CN.md) | 76328dfc16b30e819d0044c58ae76af0c291a5145aa29888d6b50145063aaecd |

## DEV 自检

- AC1–2 核对首次 clone、版本、隔离项目、私有配置、数据库唯一网络和模板相对路径。macOS，Node 22.19，Docker Compose v5.4.0。仅在 .local/ARCH-PW-007/dev-check 复制模板与示例，使用 node init-db.mjs prepare ts "$site" 生成一次性模拟配置，按手册生成覆盖文件，示例 IPv4 192.0.2.10。首次 BSD sed -i 无后缀退出 1，改成 -i.bak。测试夹具复用时 cp -n 对已有文件退出 1，隔离副本改用 cp，正式手册保留首次新目录限制。
- AC2–4 以手册数组运行 `"${db[@]}" config --quiet`、`"${dev[@]}" config --quiet`、`docker compose --env-file "$site/compose.env" config --quiet` 均退出 0。前两者再以 config --format json 管道传入 Node 检查非敏感字段，退出 0。数据库 internal 且无发布，触发器参数 ON，dev 后端同时加入默认网与同名数据库外部网，mysql:3306、唯一只读 app.env、127.0.0.1:8000，前端唯一 192.0.2.10:5191。
- AC3 对照 init-db.mjs、main.py、bootstrap_or_migrate_schema.py、维护镜像 Dockerfile，核实目标参数、空库、binlog、临时权限、三条触发器、收权、一次性建号与失败保全。AC4–5 对照 Dockerfile.dev、run.py、core/registrar.py、Vite 代理及示例，核对健康、登录读库、热更新、停启及关闭 LAN 步骤。
- `git diff --check`、部署目录 `node --check init-db.mjs`、`python3 -` 内联检查四文件本地链接目标、两手册尾空格、10 对代码块逐字相同并逐块 `bash -n`、`shasum -a 256 linux-dev*.md README*.md` 均退出 0。

仅文档静态验证，无应用编译或单元测试变更。未构建、启停、连接真实数据库、迁移、访问真实配置、修改网络或进行 Linux/浏览器实测。目标可用性、镜像来源、实际局域网来源限制和数据库授权待另批。已清理 .local/ARCH-PW-007/dev-check 及本任务空目录，无保留临时资源。
