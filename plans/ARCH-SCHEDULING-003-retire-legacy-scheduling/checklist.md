Task ID: ARCH-SCHEDULING-003
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification, Human Owner
Handoff: Human Owner 已于 2026-12-15 最终验收 r1

# 2026-12-15 独立验证

fresh context，正式工作树，Node 22.19.0。核对 [批准规格](spec.md) 与 [交接](tasks.md)，sha256sum 分别为 f66438e61f2f2e864f56d820ef3c2f150ef975b2a9acc0e3e8c7def71ad82978、99e215b8a323f44ab77292fba43ba819a4cd1f5b6549f97518c0e48dad39ed9e。git diff --check 退出 0。python3 -B 对 integrated-files.json 核验 21 个更新摘要、12 个删除路径全部相符。工作树另有其他变更。

- AC01 通过。Python AST 计算唯一 head d8d7570f46c3，直接继承 ca43e5c82ad1。审阅迁移，在线校验身份、版本、列名、主键、外键、当前 schema 可见定义及行数后才执行一次三表 DROP。复核 rehearsal、reject-* 日志与 isolated-after.txt，MySQL 8.4.6 空表和获准非空库成功，错误身份、未准非空、额外外键被拒，依赖库仍保留三表及原版本。
- AC02 通过。核对 check_target.py 目标 127.0.0.1:3307 industrial_level_2_system，指纹 ac2319a3fdc8。备份 formal-dev-ca43e5c82ad1.sql.gz 实测 SHA-256 979ede37a05b4e1076790097954dd5067c1eefcf950e204617d4c5ea2748d2c9，gzip 全读成功，80 个建表定义。Python 比对 formal-before/after.json 和升级日志，唯一版本按上述链推进，80→77 仅减少原各零行的 shifts、shift_teams、shift_rules，无回填。六表结构与行摘要全同，班组 4、字段 4、班次 2、V1 一个、主表和分配均零。其他业务表核对清单，未逐行比对。
- AC03 通过。复核 manifest、LegacyEntry 权限和翻译、维保兼容、回填缺表退出及索引。node --test tests/module-registry/scheduling.test.mjs 通过 2 项。沙箱 curl 初次连接失败，获准复查 GET 5190/scheduling/records 为 200，8000/api/v1/shifts 为 404。复核前后 HTTP 日志共 24 项旧请求 404，V1 可读，浏览器脚本与日志覆盖书签转看板、配置、筛选区、公共代理、能耗及维保，监听为回环。开发日志后端 15、隔离 MySQL 1、前端 132 项通过，构建成功有体积提示。筛选交互沿用 002 隔离回归，详情依据未变更页面与隔离读回，正式无记录，未实测有数据详情。
- AC04 通过。源码已整合，dev 已升级，入口可达。未连接数据库、重放迁移、恢复或切换服务。部分 DDL 失败须对照表清单、版本和备份，禁止盲重试、stamp 或全库覆盖，恢复另行批准。无 blocker。002 创建排班练习和 003 最终验收分别待 Owner。

QA 无临时资源，未清退。保留 .local/ARCH-SCHEDULING-003/ 下备份、候选和 evidence，以及同名容器、卷、网络 arch-scheduling-003-r1（回环 13337）供复核恢复，待 Owner 验收并授权后按依赖清退。001/002 资源未动。

## Human Owner 最终验收

2026-12-15，Human Owner 在独立验证 `qa_passed` 后确认 ARCH-SCHEDULING-003 r1 正式 dev 旧排班退役通过验收。原话如下。

> 验收 ARCH-SCHEDULING-002 r1 和 ARCH-SCHEDULING-003 r1。授权清退三个任务的临时资源，保留正式数据库备份及必要验收证据。

迁移时新排班为零条。随后 Owner 已创建并复验正式排班 #1，属于 002 的手测。协调者负责执行获准的临时资源清退，保留 `.local/ARCH-SCHEDULING-003/formal-dev-ca43e5c82ad1.sql.gz` 及必要验收证据。本次登记未执行清退。
