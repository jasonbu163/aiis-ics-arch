# CodeBuddy 项目说明入口

本文件是 CodeBuddy 的项目说明入口，不复制或改写项目契约。中文 canonical 长期工程契约仍为 AGENTS.md；Codex 侧配置仍为 `.codex/`，两者都不因本文件改动。

@AGENTS.md

## CodeBuddy 本地装配

Skills、工作流规则与角色子代理位于 `.codebuddy/`，按 AIIS canonical 源装配，说明见 `.codebuddy/README.zh-CN.md`。

CodeBuddy 无 `agent_type` / `fork_turns="none"` 调用参数，不提供角色 ACL 或强制路由；Human Owner 批准、串行 handoff、fresh-context 验证与 diff 审计仍按开发工作流执行。
