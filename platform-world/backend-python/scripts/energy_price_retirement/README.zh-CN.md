# 核对并清理已迁入的旧单价

[English](README.md) · [ARCH-ENERGY-006 r1](../../../../plans/ARCH-ENERGY-006-legacy-three-price-retirement/spec.md)

这个工具先比对 001 采用的原来源证据，再清理经独立批准的候选。仅运行入口时显示帮助。每次显式提供 `ENERGY_PRICE_RETIRE_DB_URL`、schema 和 MySQL server UUID。工具不自动加载后端 `.env`。报告写入指定的新文件，包含记录摘要、待删除复合键和跳过原因。控制台输出 JSON Lines。

从 `platform-world/backend-python/` 使用 `uv run --offline --no-sync python scripts/energy_price_retirement/main.py`。以下参数分别对应三次独立操作。

| 子命令 | 参数与执行条件 |
| --- | --- |
| `basis` | `--schema`、`--server-uuid` 指定已确认的 001 采用前恢复副本，revision 为 `af6d8b2c4e90`。`--adopted-schema`、`--adopted-server-uuid` 指定原采用目标。独立核对备份和历史 UTC 依据后提供 `--backup-sha256`，然后通过 `--output` 写出证据。工具从恢复表读取行摘要，备份文件来源和摘要由操作人员核实。 |
| `plan` | `--schema`、`--server-uuid` 指定待处理目标，revision 为 `7cb6e40f3d19`。使用 `--basis` 传入已核实证据并用 `--output` 写出只读清单。工具比对旧表源行摘要、迁入后小时 ID、价格、逐项备注、操作人及四个时间。 |
| `apply` | 在审批准确列出目标和清单后，停止全部单价写入。用 `--schema`、`--server-uuid`、`--basis`、`--plan` 指回同一目标和证据。以 `--approved-plan-sha256` 传入已审阅清单文件的 SHA-256，以 `--write-window` 传入 `<schema>:<uuid>:7cb6e40f3d19`。工具在单事务锁内重读候选和涉及小时的所有项目，逐项核对并删除。 |

小时仍有任一项目时保留小时行与总备注。清单在核对后发生变化时终止并回滚。若失去最终提交结果，先查询目标状态和现行数据，再生成新清单。隔离验收可用其他回环端口与合成库。真实目标的操作批准应明确本机 3307、schema、server UUID 和清单 SHA。

在仍可读取旧表时完成经批准的数据清理，再采用独立的 [Alembic 结构后继](../../app/energy/README.zh-CN.md)。临时恢复库和私有证据的生命周期由当次批准的操作管理。
