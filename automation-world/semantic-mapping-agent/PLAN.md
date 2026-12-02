# Semantic Mapping Agent Plan

[中文](PLAN.zh-CN.md)

This PLAN owns SMA task tracking. The [AW PLAN](../PLAN.md) tracks cross-project dependencies; historical ARCH-AW-001 evidence stays at the repository root.

| Task ID | Status | Spec | Latest fact / next gate |
| --- | --- | --- | --- |
| SMA-001 | owner_accepted | [r3 overall implementation](plans/SMA-001-cu-integration-and-scope-cleanup/spec.md) | [Owner acceptance](plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) · Accepted on 2026-11-30. Dev single delivery, same-task plan synchronization, and concurrent collection and reporting passed. |
| SMA-002 | owner_accepted | [r1 scope cleanup](plans/SMA-002-scope-cleanup/spec.md) | [Independent Verification and Owner closeout](plans/SMA-002-scope-cleanup/checklist.md) fixed candidate af7140357f2a81fa6a2870aed1c2d092dfe4e64ab7795dbf472cf62cdbcff6e2, confirmed no drift and closed B1 after Owner accepted its disclosed impact and limits. QA passed; conditional cleanup acceptance is effective only for that candidate. Incident history and future profile protection remain. |
| SMA-003 | owner_accepted | [r1 CU integration](plans/SMA-003-cu-integration/spec.md) | [Independent Verification and Owner acceptance](plans/SMA-003-cu-integration/checklist.md#owner-acceptance-r1) fixed candidate ae9b3c4900e6e3f326a61e700f1736d67338247716e609a559a90a598a1d8bcf: QA passed, N1/N2 closed and the Human Owner accepted this CU stage on 2026-11-04. Historical failures and native cross-process persistence limits remain. API/DAA integration and overall SMA completion are separate. |
| SMA-004 | owner_accepted | [r1 local configuration](plans/SMA-004-local-configuration/spec.md) | [Owner accepted on 2026-11-14](plans/SMA-004-local-configuration/checklist.md#owner-acceptance-r1) the candidate that passed independent QA2 for local SQLite configuration, backup/restore and pure preview. Normal delivery remains disabled. |
| SMA-005 | archived | [r1 page interactions, first batch](plans/SMA-005-page-interaction/spec.md#sma005-historical-disposition) | [Historical verification](plans/SMA-005-page-interaction/checklist.md) · `qa_blocked` · The current connection test is in use. The old native verification stayed blocked. |
| SMA-006 | draft | [r1 dialog interactions, first batch](plans/SMA-006-dialog-interaction/spec.md) | Form feedback (#7), draft protection (#8) and scrolling in long dialogs (#9). |
| SMA-007 | owner_accepted | [r1 development profile paths](plans/SMA-007-dev-profile-path/spec.md) | [Human Owner accepted the historical rework-2 candidate on 2026-12-02](plans/SMA-007-dev-profile-path/checklist.md). |
| SMA-008 | archived | [r3 manual acquisition round trip](plans/SMA-008-acquisition-data-get/spec.md#sma008-historical-disposition) | [Historical verification](plans/SMA-008-acquisition-data-get/checklist.md) · `qa_blocked` · The sample writeback entry was retired. QA2 passed isolated checks. Dev POST, receipt and history readback (AC04) remain unverified. |
| SMA-009 | owner_accepted | [r1 workspace and manual loopback UI](plans/SMA-009-workspace-and-loopback-ui/spec.md) | [Human Owner accepted the historical P1 rework-1 candidate on 2026-12-02](plans/SMA-009-workspace-and-loopback-ui/checklist.md). The retired writeback entry stays retired. |
| SMA-010 | draft | [r2 one-shot furnace temperature to performance](plans/SMA-010-single-performance-mapping/spec.md) | Earlier one-shot draft. Its furnace-to-performance scenario is an overall acceptance case in SMA-001 r3. |
| SMA-011 | owner_accepted | [r1 SMA operator guide](plans/SMA-011-operator-guide/spec.md) | [Human Owner accepted the bilingual guide QA2 candidate on 2026-12-02](plans/SMA-011-operator-guide/checklist.md). |
| SMA-012 | owner_accepted | [r1 runtime autostart](plans/SMA-012-runtime-autostart/spec.md) | [Human Owner accepted on 2026-12-02](plans/SMA-012-runtime-autostart/checklist.md#owner-acceptance-r1) the exact candidate that passed independent AC01–AC08 verification. |

Implementation order: **SMA-002 → SMA-003 → SMA-004**. All three stages are owner-accepted. The r3 draft defines the proposed overall implementation and acceptance scope.

See the [task catalog](plans/README.md) for the existing role documents and pending stages.
