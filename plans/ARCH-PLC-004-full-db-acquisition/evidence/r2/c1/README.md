# ARCH-PLC-004 r2 · C1 隔离复跑

仅在已登记的任务专属 MySQL 8.4.6、上海时钟和合成空库上运行。旧迁移要求精确小版本、能检查跨库依赖的隔离实例授权、目标库显式授权和停写窗口。每次使用新 tag，预先授权对应的 `arch_plc004_<role>_fresh_<tag>`、`arch_plc004_<role>_upgrade_<tag>`。连接文件为仓根 `.local/ARCH-PLC-004/r2/<role>/mysql.json`，含 host、port、user、password、server_uuid。仅接受 127.0.0.1、plc004，dev 和 qa 分别绑定 35441 和 35442。工具不会重用或删除现有库。

从 `platform-world/backend-python` 使用仓库锁定的 uv 环境执行。QA 例子使用自己尚未用过的 a1。

```sh
uv run --frozen --no-sync python -B ../../plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c1/run.py --role qa --tag a1
```

- 退出 0 后，`.local/ARCH-PLC-004/r2/<role>/integration/<tag>/report.json` 记录 HTTP 状态、字节、耗时、服务创建和退出、SQL 测量。失败时保留 run.log 诊断。请勿公开原始日志、合成授权材料或连接信息。
- 旧后端取自脚本固定的 Git 归档，新后端取自工作树的 Python 源码、alembic.ini 和 pyproject.toml。只复制 .env.example 生成快照配置，后端均由独立进程运行。正式 env.py 跑完整 Alembic 链，错误列和中断均在前驱上手工构造，拒绝后确认列全空，再由测试夹具撤回模拟列并重跑。后继是仅存在于临时快照的空操作 revision。显式维护使用后继号，普通读写保留前驱配置。
- 使用 Uvicorn 挂载采集 manifest 路由，测试覆盖 FastAPI、HTTP/1.1、服务和 MySQL。管理员依赖替换为合成身份，消费授权使用合成 bearer、登记和租约。未运行全平台登录或代理。旧服务能力 404 后客户端停止，未发送 v3 试写。回执丢失模拟客户端不消费响应体即重试。
- SQL 包为 aiomysql 发送的 COM_QUERY 包字节，含协议头。事务耗时为 ORM after_begin 到 after_commit。锁等待来自隔离实例 InnoDB 全局状态累计值，并在写入被末点行锁阻塞期间用 HTTP 核对提交前内容。HTTP 字节计响应正文。数据仅代表本机演练。
- 每次服务离开用例时终止并等待进程退出。临时快照、日志、专属库和实例随任务验收后统一定向清退。

## DEV a6 结果

在上述目录以 `--role dev --tag a6` 替换示例参数，退出 0。[匿名记录](dev-a6.json)含 89 条 HTTP 结果。额外的响应体丢弃、数据库直查和不变性断言见 run.py。已比较 a6 的新版快照 Python 文件与交付工作树，除测试临时后继外内容一致。两个脚本裸调用仅显示帮助并退出 0，`ruff check --no-cache *.py` 退出 0。

| 检查 | DEV 观测 |
| --- | --- |
| AC03 | 完整安装与带 512 点旧行升级成功。旧行整行比对只追加 NULL，重放保留 NULL。缺列或错列时能力、latest、新旧写入 503 且四表数据不变。停写标志缺失、错误列、模拟中断拒绝推进。历史 UPDATE 1644，带版本降级被拒绝。 |
| AC04 | 旧服务能力 404 且零试写，旧版在扩列前后可用。纯 v2 latest 515 点，混合后仍 515 点。详情与授权 next 默认 409，显式读取返回相同 513 点，游标不变。第 513 点经 observation_evidence 确认。两组 778 点逐点比较。两个正文上限前后各一字节及等值均覆盖定长与分块，已保存正文比对 SHA-256。 |
| 事务与清理 | 同文并发一次创建一次重复，事件与 latest 的故障注入均四表回滚。末点加锁期间读到原数据，提交后 1024 点统一为新序号。清理预演和执行均 2 行 421 B，历史删除后有效点仍可读。 |
| 测量 | COM_QUERY 最大 199681 B，32 次提交中位 10.50 ms、最大 147.99 ms。隔离实例累计 4 次行锁等待、291 ms，包含前次运行。最大观测正文 260147 B。 |

前置失败均退出 1，a1 与 a2 依次补齐历史停写参数和能源曲线维护凭据路径，a3 调整私有配置相对快照的位置，a4 将显式清理目标切换为准确后继，a5 把触发器阻止历史更新列为预期。各次保留独立诊断，未 stamp。a6 共七个 HTTP 进程已停止。a1–a6 快照、临时凭据、日志、uv-cache 均在开发 integration 目录，专属 fresh_a1–a6、upgrade_a4–a6 库随开发实例保留待验收后定向清退。
