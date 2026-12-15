Task ID: ARCH-SCHEDULING-003
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式 dev 退役完成，交独立 Verification 复核

# 旧排班退役开发交接

批准规格为 [spec.md](spec.md)，批准后 SHA-256 为 `f66438e61f2f2e864f56d820ef3c2f150ef975b2a9acc0e3e8c7def71ad82978`。正式工作树基线为 `545f008615558b08d7e686dad4d96f2da3da7507`，变更已合入该工作树，未提交。本任务对应保存在 `.local/ARCH-SCHEDULING-003/evidence/integrated-files.json`。该文件给出 21 个更新路径的 SHA-256 与 12 个退役路径，`preintegration/` 保留整合前内容。

## 交付内容

- 新增 Alembic 后继 `d8d7570f46c3`，继承 `ca43e5c82ad1`。在线检查显式库身份、唯一前置 revision、三张表的列与主键、可见外键、视图、触发器、例程、事件及行数。用同一 DROP TABLE 语句按依赖顺序清退三表。非空库需明确 `scheduling_retire_rows=delete`，不提供会伪造数据恢复的降级。
- 移除旧辅助排班路由及依赖的模型、服务、前端页面、客户端和模拟数据。旧 API 统一由路由缺失返回 HTTP 404。保留受原权限约束的旧书签，新排班已采用且有看板权限时跳转新版。维保 StopRecord 兼容模型导入、原权限和错误码注册继续可用。
- 历史回填工具会明确报告旧表已经退役。维护中英文模块说明、源码索引与相关测试。

## 开发自检

| 范围 | 执行与结果 |
| --- | --- |
| 003 隔离迁移 | 在独立 MySQL 8.4.6 容器中，从 002 专属库读取合成基础结构及样本，建立空旧表、非空旧测试表、额外依赖三个库。`rehearse.sh` 执行实际 Alembic。空和明确允许非空的两库升级成功，仅三张旧表缺失，六张新表可见。身份错误、未允许非空及外部外键均在 DDL 前拒绝。外部依赖库仍为 `ca43e5c82ad1`，旧三表都在。见 `rehearsal.log`、`reject-*.log`、`isolated-after.txt`。 |
| 后端回归 | 正式源码运行 `.venv/bin/python -B -m pytest --noconftest -q -p no:cacheprovider tests/test_auxiliary_business.py tests/test_scheduling_contract.py tests/test_scheduling_openapi.py`，15 通过。003 迁移后的隔离库复跑经目标保护的 MySQL 真实排班测试，1 通过。含真实创建、幂等与冲突、读回和权限。 |
| 前端回归 | 在候选中运行 `pnpm --config.verify-deps-before-run=false test:modules`，132 通过。生产构建退出 0，有既有 bundle 大小提示。正式 Chrome 通过旧书签跳转、排班配置/记录/看板、公共代理、能耗配置、维保记录的只读回归，无页面异常。 |
| 实际 API | 8000 与 5190，迁移前后分别对三个旧列表路径执行 GET/POST，共 24 项返回 404。新版 V1 配置通过两个实际入口返回。正式前后端保持只监听回环。 |
| 集成检查 | 更新文件在正式树与隔离候选摘要一致，退役路径从正式树移除。`git diff --check` 退出 0。首次正式热重载发生一次模块注册失败，恢复仍供维保兼容使用的错误码定义后自动恢复。后端测试和正式回归通过，迁移在确认服务恢复后执行。 |

## 正式数据库

- 目标为本机 3307 的 `industrial_level_2_system`，实例指纹 `ac2319a3fdc8`。核对当前前置 revision 和旧三表均 0 行，未见活动数据库操作。备份以正式容器内匹配的 MySQL 客户端生成。80 张表、gzip CRC、归档结束标记和原 revision 校验通过。有效备份为 `.local/ARCH-SCHEDULING-003/formal-dev-ca43e5c82ad1.sql.gz`，SHA-256 为 `979ede37a05b4e1076790097954dd5067c1eefcf950e204617d4c5ea2748d2c9`。本轮未恢复导入。
- 先确认正式服务已经加载无旧 API 的源码。再通过 `check_target.py upgrade` 校验备份、实际身份和前置条件，运行显式 Alembic 升级。未回填。升级后唯一 revision 为 `d8d7570f46c3`，表清单仅减少 `shifts`、`shift_teams`、`shift_rules`，共 77 张。六张新版排班表的 DDL 和逐行数据哈希前后一致。
- V1 在 12 月 15 日已生效。白班 08:00–20:00，夜班 20:00–次日 08:00。保留 4 个班组及 4 个字段，其中 `taskNo` 为整条排班的必填短文本，`productionTarget` 为按班次必填数字。正式新排班仍是 0 条。Owner 可以在 [5190 数据管理](http://127.0.0.1:5190/scheduling/records) 创建第一条正式排班。
- 如果出现 DDL 部分完成，按备份、线上表清单和 revision 定位，恢复操作需另行授权。应用启动和降级均不会尝试恢复已删除的数据。

## 临时资源

无已清退资源。保留 003 任务目录、合成演练数据、备份和验证证据。容器、卷与网络均为 `arch-scheduling-003-r1`，容器端口经 `127.0.0.1:13337` 可达。001 和 002 原有资源保留。待独立复核、Owner 验收及清退授权后，再定向回收无后续依赖的资源。
