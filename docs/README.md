# Project Documentation

**[PW initial setup and user guide](../platform-world/docs/initial-setup-and-user-guide.md)**

Use these current guides alongside the historical designs. [AW](../automation-world/README.md) · [HTTP](../contracts/README.md) · [DAA](../automation-world/data-acquisition-agent/USER_GUIDE.md) · [DS](../automation-world/device-simulator/USER_GUIDE.md) · [SMA](../automation-world/semantic-mapping-agent/USER_GUIDE.md)

[中文](README.zh-CN.md)

`docs/` is README-only structural support for durable cross-repository and process documentation. Its lifecycle and status are owned by the root [PLAN](../PLAN.md); this directory does not carry a separate PLAN or task registry.

## Index

| Document | Purpose |
| --- | --- |
| [Multi-platform builds and versioned delivery](multiplatform-build-and-delivery.md) · [中文](multiplatform-build-and-delivery.zh-CN.md) | The local AW workflow replaces both pilots and targets three platforms each for SMA, DAA and FFS. Remote adoption and a nine-package trial need separate approval. |
| [Multi-Project Development Guide](multi-project-pm.md) | Durable boundaries and governance guidance for Core, reusable modules, and project repositories. |
| [Acquisition data module guide](acquisition-data-guide.md) · [中文](acquisition-data-guide.zh-CN.md) | Source registration, sample reporting, backend storage and reads for DAA and third parties. |
| [Plan and Performance User Guide](../platform-world/docs/generic-plan-performance-guide.md) · [中文](../platform-world/docs/generic-plan-performance-guide.zh-CN.md) | Field management, disabling and deletion, page operations, and Swagger simulations for Plans and Performance writeback. |
| [Generic Plan/Performance task workflow discussion](generic-task-workflow-discussion.md) · [中文](generic-task-workflow-discussion.zh-CN.md) | Discussion baseline, proposals and open questions for MES → CA/FF → PLC → DAA → SMA → Performance → Plan, with workflow/state/ER-style diagrams, project-agreed PLC eligibility, fields, pages and API examples; not an implementation spec or published contract. |
| [Device Status and Process Monitoring](equipment-status-process-monitoring-guide.md) · [中文](equipment-status-process-monitoring-guide.zh-CN.md) | Configure heating zones, cards and curves, submit synthetic samples, and inspect live values and history. |
| [Equipment Status and Process Monitoring Discussion](equipment-status-process-monitoring.md) · [中文](equipment-status-process-monitoring.zh-CN.md) | ARCH-OBS-001 r6 review guide to the two value tables and the flow from SMA or third-party submission to storage and display, including [which fields can be omitted or null](equipment-status-process-monitoring.md#third-party-ingest). |
| [Automation World documentation](../automation-world/docs/README.md) · [中文](../automation-world/docs/README.zh-CN.md) | AW runtime principles and roadmap, Field Flow, and the DAA, DS and SMA designs and user guides. |
| [AW facts integration demand](../contracts/demands/automation-world-facts-integration.md) · [中文](../contracts/demands/automation-world-facts-integration.zh-CN.md) | Proposed common requirements for one anonymous write/two reads, JSON and receipts, per-point latest, safe history, three Shanghai calendar months and permanent business data; demand status remains separate from the implemented providers and their isolated QA. |
| [PLC facts v2](../contracts/published/http-api/plc-facts-v2/README.md) · [Business integration v1](../contracts/published/http-api/business-integration-v1/README.md) | Source contracts for sample reporting, acquisition reads and typed business requests. [PLC facts v1](../contracts/published/http-api/plc-facts-v1/README.md) documents the historical provider. |


## Authority Boundaries

- [`contracts/`](../contracts) remains the root Core contract hub; contracts are not relocated into `docs/`.
- [`plans/`](../plans) owns task scope, Development evidence, Verification records, and Human Owner acceptance history.
- Root or module README files and `INITIALIZATION*.md` own stable runtime and initialization guidance. The current task `tasks.md` is the sole copyable command and dynamic evidence surface for a release operation.
- Changes to this directory are tracked by the root PLAN. Do not create `docs/PLAN*.md` or `docs/plans/`.

See [PW development and deployment](../platform-world/deployment/README.md) for current operating instructions.
