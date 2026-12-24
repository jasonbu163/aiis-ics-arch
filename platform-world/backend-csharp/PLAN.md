# C# Backend Plan

Chinese: [PLAN.zh-CN.md](PLAN.zh-CN.md). This index links to the original task records in the repository root and PW.

| Task | Status | Scope and next gate |
| --- | --- | --- |
| [ARCH-BE-011 r3](../../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md) | owner_accepted | Owner accepted native configuration, development startup and logging on 2026-12-21 within the database-free scope. Temporary resources removed. |
| [ARCH-BE-019 r1](../plans/ARCH-BE-019-csharp-swagger-ui/spec.md) | owner_accepted | Owner accepted Swagger UI, both JSON routes and database-free browser verification on 2026-12-22. Temporary resources removed. |
| [ARCH-BE-020 r2](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | owner_accepted | Owner accepted on 2026-12-22 after 42 database-free tests and 105 process checks. Temporary resources removed. |
| [ARCH-BE-020 r4](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | owner_accepted | Independent JS and C# development startup. Owner accepted r4 isolated checks. Temporary resources removed. No activation or switch. |
| [ARCH-BE-020 r5](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | owner_accepted | Switch to native JS and C# startup. Owner accepted the switch. Native read-only services, settings and fallback remain in place. Remove the status file after the terminal releases it. |
| [ARCH-BE-021 r3](../plans/ARCH-BE-021-csharp-docker-delivery/spec.md) | owner_accepted | JS and C# Docker delivery. Owner accepted A+B. Dedicated test databases and resources removed. No site deployment. |
| [ARCH-BE-022 r2](../plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md) | owner_accepted | Owner accepted the 240-operation inventory and dependencies across 12 batches on 2026-12-22. Temporary resources removed. |
| [ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) | owner_accepted | Owner accepted four authentication operations and isolated database-free JS checks on 2026-12-22. Temporary resources removed. No change to 5190. |
| [ARCH-BE-024 r1](../plans/ARCH-BE-024-csharp-persistent-auth/spec.md) | owner_accepted | Owner accepted A+B on 2026-12-22. C remains on hold. Dedicated test resources removed. No change to 5190. |
| [ARCH-BE-025 r1](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | owner_accepted | Owner accepted A+B on 2026-12-22. Test resources removed. No live dev access or switch on 5190. |
| [ARCH-BE-025 r2](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | dev_blocked | C# read-only authentication check on live dev (C1). C1.1 stopped without a confirmed dedicated read-only account. C1.2 is not approved. |
| [ARCH-BE-025 r3](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | implementation_in_progress | C# review of the existing Python application account and read-only authentication (C1). C1.1 resumed. Awaiting local confirmation of the target, network and application account. Privileges remain unverified. |
| [ARCH-BE-025 r4](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | draft | C# read-only preflight using the Python application account. Awaiting C1.1 approval. Only four non-password settings from local Python configuration. Owner confirms network risk. |
| [ARCH-BE-025 r5](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | implementation_in_progress | C# shared development database and JS on 5190. The owner confirmed login, profile, plans and performance on the read-only JS 5190 copy using development MySQL 3307. Source integration and verification are pending. |
| [ARCH-BE-025 r6](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | qa_passed | Equipment, monitoring, energy and acquisition on JS 5190. Targeted checks passed for the read-only local copy. The owner confirmed all four groups of queries. Source integration awaits the end of the 028 freeze. Final acceptance is pending. |
| [ARCH-BE-025 r7](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | qa_passed | Business editing on JS 5190. Local JS 5190 enables 74 write operations under existing permissions. Offline checks passed without live test writes. Integration awaits the end of the 028 freeze. |
| [ARCH-BE-025 r8](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | owner_accepted | JS 5190 and C# source integration. Owner accepted source integration and local API connectivity. Daily mode remains active on 5190 → 18108 → 3307. Removed temporary copies and retained the active configuration. No test writes. Task 028 remains paused. |
| [ARCH-BE-026 r2](../plans/ARCH-BE-026-csharp-task-fields-plan/spec.md) | owner_accepted | C# task fields, plan management and legacy retirement. Owner accepted A+B on 2026-12-22. Dedicated resources removed. No live database or frontend switch. C and D require separate approval. |
| [ARCH-BE-027 r1](../plans/ARCH-BE-027-python-csharp-configuration-guide/spec.md) | qa_passed | Python and C# backend configuration guide. Bilingual guide and six links passed static verification. Awaiting Owner acceptance. No live configuration or database access. |
| [ARCH-BE-028 r6](../plans/ARCH-BE-028-csharp-full-api-parity/spec.md) | qa_failed | C# API parity and JS and TS integration. QA2 found error precedence differences in PW145 and PW146. No final acceptance. The owner ended full QA. Dedicated environments and test data were removed. Source and historical evidence remain. |
| [ARCH-BE-017 r2](../plans/ARCH-BE-017-csharp-windows-delivery/spec.md) | owner_accepted | JS and C# for Windows x64. Owner accepted A. Retained the delivery04 package and removed test resources. B awaits approval. |
| [ARCH-BE-017 r3](../plans/ARCH-BE-017-csharp-windows-delivery/spec.md) | draft | Windows x64 validation B. Use the accepted delivery04 package. Pending a test host, synthetic database, read-only access and time window. |
| [ARCH-BE-008 r1](../../plans/ARCH-BE-008-csharp-backend-plan-slice/spec.md) | qa_passed | New fresh QA2 passed A11, dedicated MySQL and 291 formal HTTP checks; F-QA1-001 closed, QA1 history retained. Human Owner final acceptance pending; no authentication or production adoption. |

The current platform task index is in the [PW PLAN](../PLAN.md).
