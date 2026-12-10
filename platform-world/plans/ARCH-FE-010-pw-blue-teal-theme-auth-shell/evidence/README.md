# ARCH-FE-010 验收证据

登录、青蓝主题、顶栏胶囊及业务页面验证，通过回退复验。

正式源码基线为 Git `8203714`、`a7c0fdd` 与 `66c8c5e` 中适用的提交。精确版本和仓库路径见对应清单。 [验收记录](../checklist.md) · [证据索引](evidence-index.json) · [验收摘要](acceptance-summary.json)

## 源码恢复

- [baseline 文件清单](baseline.json) · 242 个文件直接从 Git 读取，9 个文件由[快照差分](baseline.patch)复原。

对于快照清单的每个文件，在空目录按记录的 `commit:path` 用 `git show` 写出 Git 前像。无 Git 前像的路径由差分新建。随后在该独立目录应用清单指定的差分，逐文件核对清单内 SHA-256。

- [product.diff](product.diff)
- [auth-1024-dark.png](auth-1024-dark.png)

旧目录引用已指向本入口或相应证据文件。独立复核记录继续提供原始命令、结果和验收边界。

[历史链接替换记录](link-migration.json)保存替换前 SHA-256 和可逆映射。文中的 `archive-origin/` 是历史路径标识，供对照证据索引。
