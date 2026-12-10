# ARCH-FE-013 验收证据

日期与侧栏正式复验、连续圆角顶栏与登录展开。正式玻璃顶栏提交 a7c0fdd，其父提交 8203714。

正式源码基线为 Git `8203714`、`a7c0fdd` 与 `66c8c5e` 中适用的提交。精确版本和仓库路径见对应清单。 [验收记录](../checklist.md) · [证据索引](evidence-index.json) · [验收摘要](acceptance-summary.json)

## 源码恢复

- [before 文件清单](before.json) · 4 个文件直接从 Git 读取，21 个文件由[快照差分](before.patch)复原。
- [accepted 文件清单](accepted.json) · 20 个文件直接从 Git 读取，5 个文件由[快照差分](accepted.patch)复原。

对于快照清单的每个文件，在空目录按记录的 `commit:path` 用 `git show` 写出 Git 前像。无 Git 前像的路径由差分新建。随后在该独立目录应用清单指定的差分，逐文件核对清单内 SHA-256。

- [integrate.patch](integrate.patch)
- [sidebar-formal-light.png](sidebar-formal-light.png)
- [topbar-login-handoff-handoff-first-frame.png](topbar-login-handoff-handoff-first-frame.png)

旧目录引用已指向本入口或相应证据文件。独立复核记录继续提供原始命令、结果和验收边界。

[历史链接替换记录](link-migration.json)保存替换前 SHA-256 和可逆映射。文中的 `archive-origin/` 是历史路径标识，供对照证据索引。
