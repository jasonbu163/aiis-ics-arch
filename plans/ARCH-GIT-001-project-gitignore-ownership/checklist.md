Task ID: ARCH-GIT-001
Revision: r1
Status: owner_accepted
QA Verdict: qa_passed
Owner Role: Verification
Allowed Writers: Verification
Handoff: Human Owner 已完成 r1 最终验收

## 独立验证结论

2026-12-02，正式工作树 HEAD 2b4c529bb2980e8a57655834ea8216c3fcda5173，Git 2.50.1 (Apple Git-155)。独立读取批准规格、Development handoff、配置差异与适用契约，复核结果如下。

| 验收项 | 独立证据 |
| --- | --- |
| AC01 通过 | git ls-files -z 分别使用 --cached 和 --others --exclude-standard，限定 PW backend-python/data/，两项均为 0。git check-ignore --no-index -v 的 data 合成探针命中后端第 1 行。逐项目检查 .venv、obj、node_modules、Compose override、Cargo target、FFS 日志、FF Python state、DAA sqlite、DS 和 Console 示例 dist，均命中各自子项目规则，退出 0。 |
| AC02 通过 | 同一命令中，实际 env 与 PEM 探针命中根规则；两种 env 模板命中根规则第 4、5 行的否定例外。前端 public SVG 和 .NET Test.sln 没有匹配规则。索引内四个 SQLite 夹具逐项检查，三个命中 DAA 精确例外，一个命中 TIA 精确例外。 |
| AC03 通过 | 用 git ls-files -z 的 cached、others --exclude-standard、others --ignored --exclude-standard 三组并集取得全仓路径。临时 git init 重建原规则，在迁移后的路径放置 HEAD 版本的 .NET 与三个 FF runtime 规则，恢复 HEAD 根和在位规则，排除本任务新增规则，其余嵌套 .gitignore 包括原已忽略目录下的规则均纳入。将同一 NUL 路径流分别输入基线与候选的 git check-ignore --no-index -z --stdin，均退出 0。集合差为新增隐藏 186 项，全部是 PW 后端私有数据；新增可见 9 项，分别是 PW 前端 2 个 SVG、DS 的 6 个 Snap7 lib 源文件及 1 个 logs 页面。覆盖当前 AW、FFS、PW 迁移位置。 |
| AC04 通过 | 批准表去重为 15 个配置路径，均存在、以换行结束且没有行尾空白。git diff --check -- .gitignore ':(glob)**/.gitignore' 退出 0。配置状态中的其他变更是旧目录删除与并行迁移的历史 evidence 配置。三界根均无 .gitignore。git diff --cached --name-only 输出 0 项。core.excludesfile 查询退出 1，默认用户 ignore 文件不存在，info/exclude 无有效规则。 |

规则在正式工作树已生效。范围为 Git 分类；验证期间未操作服务或真实数据。无阻塞，交 Human Owner 最终验收。

临时规则基线均由 TemporaryDirectory 在 /private/tmp 中创建并自动回收，无保留临时资源。

## Human Owner 最终验收

2026-12-02（Asia/Shanghai），Human Owner 原话「好的，验收 ARCH-GIT-001。然后开始第二个任务」。本次最终验收对应已交接的 ARCH-GIT-001 r1。
