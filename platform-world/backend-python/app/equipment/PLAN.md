# Equipment Plan

[中文版本](PLAN.zh-CN.md)

Equipment work is governed by the root task bundle. This file indexes that bundle; it does not create a second task or acceptance chain.

| Task | Status | Scope and next gate |
| --- | --- | --- |
| [ARCH-BE-003 r3](../../../../plans/ARCH-BE-003-mapping-service-api-pilot/spec.md) | `qa_passed` | r3 A/B independently passed: current source 483 passed/30 deselected and compileall; all three MySQL scenarios in both rounds passed; F-001/B-001 closed, dedicated resources and test secrets cleaned; Human Owner final acceptance pending |

The existing mapping chain and equipment reads remain the compatibility baseline. See the [task catalog](plans/README.md) for role documents.

The legacy equipment interface and table retirement is tracked by [ARCH-OBS-002](../../../../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md).

The current platform task index is in the [PW PLAN](../../../PLAN.md).
