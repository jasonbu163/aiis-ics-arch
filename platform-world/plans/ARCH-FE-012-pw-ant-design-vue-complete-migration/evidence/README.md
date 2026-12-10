# ARCH-FE-012 验收证据

全量迁移合入正式 PW JavaScript。正式构建、135 项模块测试和四个日期范围页面复验通过。

正式源码基线为 Git `8203714`、`a7c0fdd` 与 `66c8c5e` 中适用的提交。精确版本和仓库路径见对应清单。 [验收记录](../checklist.md) · [证据索引](evidence-index.json) · [验收摘要](acceptance-summary.json)

恢复 r2 可读取 `r2-frozen.json` 与对应差分。文件清单已复核旧工作树的 108 个文件及两条删除状态。r4 回退应先恢复 `r4-preimage.json` 指定的精确前像，再检查 `apply-to-formal-dev.patch`，避免把历史补丁直接套到已有顶栏等后续修改的工作树。

## 源码恢复

- [r2-frozen 文件清单](r2-frozen.json) · 207 个文件直接从 Git 读取，52 个文件由[快照差分](r2-frozen.patch)复原。
- [r3-frozen 文件清单](r3-frozen.json) · 210 个文件直接从 Git 读取，48 个文件由[快照差分](r3-frozen.patch)复原。
- [r4-preimage 文件清单](r4-preimage.json) · 83 个文件直接从 Git 读取，21 个文件由[快照差分](r4-preimage.patch)复原。

对于快照清单的每个文件，在空目录按记录的 `commit:path` 用 `git show` 写出 Git 前像。无 Git 前像的路径由差分新建。随后在该独立目录应用清单指定的差分，逐文件核对清单内 SHA-256。

- [apply-to-formal-dev.patch](apply-to-formal-dev.patch)
- [plan-list-1024.png](plan-list-1024.png)

旧目录引用已指向本入口或相应证据文件。独立复核记录继续提供原始命令、结果和验收边界。

[历史链接替换记录](link-migration.json)保存替换前 SHA-256 和可逆映射。文中的 `archive-origin/` 是历史路径标识，供对照证据索引。

本轮从六项任务的公开清单逐项恢复快照并比对 SHA-256。清单内有 1252 个文件条目直接取自 Git，其余 173 个文件条目由差分恢复。r4 精确前像恢复后，正式合入补丁在隔离目录中正向应用、反向恢复均通过。
