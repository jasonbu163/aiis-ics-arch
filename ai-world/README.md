# AI World (AIW)

[简体中文](README.zh-CN.md)

[AIW PLAN](PLAN.md) · [Documentation](docs/README.md) · [Task index](plans/README.md)

AI World is where AIIS ICS Architecture plans to connect models and provide retrieval, analysis, reasoning and recommendations for industrial use cases. **AIW is in planning, with development yet to start.** This directory currently contains planning documents.

## How the worlds work together

- Platform World (PW) owns business data, rules and authorization. It provides data within the approved scope and decides how to use AIW results under its business rules.
- Automation World (AW) owns acquisition, field facts and field execution. AIW can use field facts through PW or an authorized read-only interface. AW checks authorization and equipment conditions before executing field work.
- AIW owns analysis requests and their results. The worlds exchange inputs and results through versioned contracts that define access and data scope. [Contract hub](../contracts/README.md) · [Analysis and feedback design background](../docs/AIIS_Three_Worlds_Background_Notes_v0.1.md#bg-04)

## Planned project layout

| Path | Intended purpose |
| --- | --- |
| `backend-python/` | Model integration, retrieval, analysis and result handling in Python, with FastAPI when an HTTP service is needed. |
| `workflows/` | AIW-owned data preparation, inference and result processing flows, including HTTP-only flows. |
| `deployment/` | Deployment configuration for AIW services and any AIW workflow runtime. |

AIW can run its own instance of a compatible Field Flow (FF) runtime when a workflow needs one. Runtime projects are maintained in AW. AIW owns its workflow definitions and deployment bindings, and validates the flow JSON and supported nodes against the chosen runtime version. [Field Flow guide](../automation-world/docs/field-flow-user-guide.md)

The proposed starting point is one read-only analysis pilot. Use sanitized samples or authorized data and verify the input sources, results and failure behavior. The specific use case, models, storage and deployment can be decided when the work is scoped. [Project roadmap](../ROADMAP.md#aiw-start)
