# ARCH-FE-015 验收归档

正式交付以 `main` HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加 [Development 交接](../tasks.md#8-r3-正式整合与复验交接)所列改动为基线。[正式独立复验](../checklist.md#r3-正式整合独立复验)和 [Human Owner 验收](../checklist.md#human-owner-最终验收)记录验证与接受范围。历史 [r1 规格](r1/spec.md)、[r2 规格](r2/spec.md)、[r3 规格](r3/spec.md)保留原件，历史原件内的相对链接按任务目录解读。各轮临时证据名称与指纹见 [Development 交接](../tasks.md)，归档只保留以下必要回退补丁。

| 文件 | 回退范围 | SHA-256 |
| --- | --- | --- |
| [formal-r2.patch](formal-r2.patch) | 正向整合 27 个产品与测试路径，反向回退这 27 项 | `5287c376a39571a909dc8d856ed74293f0c15596390df3a0b7b00fff384cc89f` |
| [r3-reverse.patch](r3-reverse.patch) | 反向恢复 `platform-world/frontend-javascript/vite.config.js` 的 r3 前像 | `996a643ed3db1bac4a1e5298277a58a8ec61e0b78a426412a234687d22523e42` |

## 恢复演练

2026-12-15，按 `git show <基线>:<路径>` 把补丁触及的受跟踪文件导出到任务隔离目录。`git apply --numstat` 审计 r2 为 27 项，r3 反向补丁为 1 项。以实际归档补丁的字节执行如下核对。

- r2 的 `git apply --check --whitespace=error`、正向应用、`git apply -R --check` 和反向应用均退出 0。正向后 27 项与当时整合后像清单一致。反向后 24 个在用文件回到正式 HEAD 的字节，3 个新增文件均移除。
- r3 以 `git apply -R --check --whitespace=error` 和 `git apply -R` 对反向补丁作正向重建，继以 `git apply --check` 和 `git apply` 回退，全部退出 0。配置的验收后像为 `b780182af7b54b4d7a2888a4cbcf63f2a6ca00c5dcc7ff73349481e4e6865c59`，回退前像为 `8e6ac3cffdb28a83604b2c55c7968ab65814382dd7fa04d519d6c156355eac6f`，两个方向均得到相应 SHA-256。
- 两份归档副本与原补丁 SHA-256 逐项相符。隔离演练目录已回收，正式工作树上的补丁操作均为只读试查。未来实际回退须按 [r3 规格 §4](../spec.md#4-隔离回退与角色交接)取得 Human Owner 回退授权并核对当前文件。r3 回退会恢复原 F02 构建条件。

## 正式工作树差异

正式树的 r3 配置当前仍符合验收后像，反向补丁的 `git apply --check` 退出 0。与 r3 正式复验的 27 项 r2 后像逐项相比，26 项匹配。唯一差异为 `src/app/maintenance/views/RecordsPage.vue`，QA 后叠加了并行的停机状态和类型修改。QA 对应后像为 `5fb9e25102be778ec9fb1b14db439cde28d728c46f30f9e85e59b78ba9484961`，归档时实测后像为 `f61487081b3d28e24f03247c93683456c6c5f1370dc594004fd2b36aee0891ce`。QA 后像已经包含第 7 节所记的四行故障日志列序编辑。

当前正式树全量 `git apply -R --check` 检查 r2 补丁时在 `RecordsPage.vue` 退出 1。获准回退 r2 时须人工核对该文件的重叠块并保留并行停机改动及原有列序。此次只归档，未执行正式回退。
