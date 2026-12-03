# AI World Plan

[简体中文](PLAN.zh-CN.md) · [AIW README](README.md) · [Documentation](docs/README.md) · [Task index](plans/README.md)

AIW is in planning. The current tree contains documentation. See the [roadmap starting point](../ROADMAP.md#aiw-start) for the cross-world context.

## First read-only analysis pilot

1. Define a concrete use case, who will review the result and how they will judge it. Identify the input owner and use sanitized samples or data authorized for that purpose.
2. Trace input sources, record results and check failure behavior with reproducible cases, including unavailable or unauthorized inputs.
3. Scope model integration, retrieval, analysis and result handling in Python. Adopt FastAPI if the pilot needs an HTTP service. Select the models, storage and deployment after the use case and permitted data scope are agreed.
4. If orchestration is needed, AIW owns its workflow definitions and deployment bindings, including HTTP-only flows. Select a compatible Field Flow runtime as needed and verify the workflow JSON and nodes against the chosen version.

PW governs business data, permissions and decisions. AW governs field facts, field checks and execution. AIW owns analysis and recommendations. The approved interfaces and data-access boundaries belong in the applicable [shared contracts](../contracts/README.md).

## Work status

The [AIW task index](plans/README.md) will register work when its scope and role records exist. Cross-world work and architectural history remain in the [root PLAN](../PLAN.md).
