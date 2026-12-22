# C# Backend Plan

Chinese: [PLAN.zh-CN.md](PLAN.zh-CN.md). This index links to the original task records in the repository root and PW.

| Task | Status | Scope and next gate |
| --- | --- | --- |
| [ARCH-BE-011 r3](../../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md) | owner_accepted | Owner accepted native configuration, development startup and logging on 2026-12-21 within the database-free scope. Temporary resources removed. |
| [ARCH-BE-019 r1](../plans/ARCH-BE-019-csharp-swagger-ui/spec.md) | owner_accepted | Owner accepted Swagger UI, both JSON routes and database-free browser verification on 2026-12-22. Temporary resources removed. |
| [ARCH-BE-020 r2](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | owner_accepted | Owner accepted on 2026-12-22 after 42 database-free tests and 105 process checks. Temporary resources removed. |
| [ARCH-BE-021 r2](../plans/ARCH-BE-021-csharp-docker-delivery/spec.md) | draft | Native configuration with one image for development and production. 020 r2 accepted. Scope approval pending. Docker operations require explicit authorization. |
| [ARCH-BE-022 r2](../plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md) | owner_accepted | Owner accepted the 240-operation inventory and dependencies across 12 batches on 2026-12-22. Temporary resources removed. |
| [ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) | owner_accepted | Owner accepted four authentication operations and isolated database-free JS checks on 2026-12-22. Temporary resources removed. No change to 5190. |
| [ARCH-BE-024 r1](../plans/ARCH-BE-024-csharp-persistent-auth/spec.md) | owner_accepted | Owner accepted A+B on 2026-12-22. C remains on hold. Dedicated test resources removed. No change to 5190. |
| [ARCH-BE-025 r1](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | owner_accepted | Owner accepted A+B on 2026-12-22. Test resources removed. No live dev access or switch on 5190. |
| [ARCH-BE-025 r2](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | dev_blocked | C# read-only authentication check on live dev (C1). C1.1 stopped without a confirmed dedicated read-only account. C1.2 is not approved. |
| [ARCH-BE-025 r3](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | implementation_in_progress | C# review of the existing Python application account and read-only authentication (C1). C1.1 resumed. Awaiting local confirmation of the target, network and application account. Privileges remain unverified. |
| [ARCH-BE-026 r2](../plans/ARCH-BE-026-csharp-task-fields-plan/spec.md) | owner_accepted | C# task fields, plan management and legacy retirement. Owner accepted A+B on 2026-12-22. Dedicated resources removed. No live database or frontend switch. C and D require separate approval. |
| [ARCH-BE-017 r1](../plans/ARCH-BE-017-csharp-windows-delivery/spec.md) | draft | Self-contained Windows x64 folder, ZIP, bilingual guide and native startup checks without a database. Tag automation requires separate approval. Awaiting approval. |
| [ARCH-BE-008 r1](../../plans/ARCH-BE-008-csharp-backend-plan-slice/spec.md) | qa_passed | New fresh QA2 passed A11, dedicated MySQL and 291 formal HTTP checks; F-QA1-001 closed, QA1 history retained. Human Owner final acceptance pending; no authentication or production adoption. |

The current platform task index is in the [PW PLAN](../PLAN.md).
