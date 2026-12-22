<!--
  File Path: /contracts/README.md
  Description: Contract hub index for cross-role development
  Main Features:
    - Defines demand, published contract and gate boundaries
    - Separates frontend API contracts from control-agent runtime contracts
-->
# Contract Hub

The [API index](pw-api-index.md) counts 238 Python operations at `02791c4` and 240 in the working tree including v3 probing and ingestion. The Owner accepted BE-015 r2 naming and permissions, BE-016 r1 machine API retirement and BE-018 r1 bilingual documentation. Five public machine operations and one hidden POST retired. Enabled registered sources can discover metrics without tokens via `GET /api/v1/integration/observations/metric-definitions` and `GET /api/v1/integration/energy/consumption/metric-definitions`.

[中文版本](README.zh-CN.md)

[HTTP conventions](pw-api-standard.md) · [Operation index](pw-api-index.md) · [Integration guide](pw-api-integration-guide.md)

`contracts/` is the shared contract hub for Platform World (PW), Automation World (AW), and AI World (AIW). It also covers integration between independently delivered applications and with third parties, such as flow JSON exchanged between Field Flow Studio and Field Flow within AW.

Contracts describe interfaces, file formats, and behavior, together with their providers, consumers, versions, verification status, and authoritative implementation.

It records:

- What a consumer needs.
- What a provider commits to expose.
- Which source of truth owns the final implementation.
- Which gate proves the contract is ready to consume.

This directory is not a replacement for OpenAPI, Pydantic schemas, Alembic migrations, or the `control-agent` command-table contract. It is the coordination layer that points to those sources of truth.

## Directory Map

| Path | Purpose |
| --- | --- |
| `demands/` | Consumer-side requirements before implementation. Consumers include `frontend-js`, `control-agent`, third-party clients, backend services, or external systems. |
| `published/` | Provider-side committed contracts. Providers include backend HTTP APIs, runtime database contracts, command tasks, events, and future external adapters. |
| `gates/` | Readiness checks that decide whether a contract can be implemented or consumed. |

## Status Model

Each contract should use one of these statuses:

| Status | Meaning |
| --- | --- |
| `proposed` | A consumer has requested a capability, but the provider has not accepted the shape. |
| `accepted` | The provider accepts the direction and can implement or publish a contract. |
| `implemented` | Code exists, but verification may still be incomplete. |
| `verified` | Tests, build checks, integration checks, or manual acceptance prove the contract works. |
| `deprecated` | The contract is replaced or no longer used. |

## Boundary Rules

- Backend HTTP APIs remain the business and third-party integration surface.
- `control-agent` internal site-runtime behavior may use explicit direct database contracts.
- Backend APIs must not become a remote-control surface for a running `control-agent`.
- HTTP response shape, schema aliases, error codes and OpenAPI truth stay in backend code.
- Database schema truth stays in SQLAlchemy models and Alembic migrations.
- Contract documents must link back to the owning source of truth.

## Current Active Contract Threads

| Thread | Consumer | Provider | Status |
| --- | --- | --- | --- |
| [High-risk authorization gate](demands/control-agent/high-risk-authorization-gate.md) | `control-agent` | backend HTTP API | `accepted` |
| [Control-agent authorization verify API](published/http-api/control-agent-authorization-verify.md) | `control-agent` | backend HTTP API | `implemented` |
| [Control-agent preflight gate](gates/control-agent-preflight.md) | project delivery | backend + `control-agent` | `proposed` |
| [AW facts integration](demands/automation-world-facts-integration.md) · [中文](demands/automation-world-facts-integration.zh-CN.md) | DAA / SMA / HTTP consumers | Backend facts + typed business modules | `proposed`; ARCH-AW-008 document scope only |

## PLC facts provider v2

PLC facts v2 defines the raw sample intake for DAA and external producers and the PLC/DB-scoped acquisition reads. The contract explains required fields and includes a Swagger workflow with request and receipt JSON. [PLC facts v2](published/http-api/plc-facts-v2/README.md) · [Manual test](published/http-api/plc-facts-v2/README.md#manual-test-in-swagger) · [Development OpenAPI](published/http-api/plc-facts-v2/openapi-acquisition-dev-r6.json)

Use v2 by default for up to 512 points per sample. Opt into [Full DB upload v3](published/http-api/plc-facts-v3/README.md) for 1–1024 points with a limit of 1,048,576 UTF-8 request bytes including whitespace.

## PLC facts provider v1

[PLC facts v1](published/http-api/plc-facts-v1/README.md) is a historical contract for the retired anonymous batch/latest/history source; it fixes strict Decimal JSON, durable outcomes, publication cursors and finite retention. The fixed source contract and approved isolated MySQL A+B verification are recorded in [BE-009](../plans/ARCH-BE-009-backend-facts-integration/checklist.md). The Owner accepted r1. Check target adoption separately.


[Business integration v1](published/http-api/business-integration-v1/README.md) publishes the eight typed anonymous business operations, closed schemas, examples and digest vectors. [BE-010 r2](../plans/ARCH-BE-010-anonymous-business-integration/checklist.md) passed approved isolated A+B verification; the Owner accepted r2. Verify target adoption separately. The AW demand remains proposed as its own document status; it is not a claim that these providers do not exist.

The eight-operation business integration contract is historical. The four old device/process writes and observation v1 replay are retired. Use the registered observation and energy contracts below. [Retirement specification](../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

[Equipment observation ingest v1](published/http-api/equipment-observation-v1/README.md) describes scoped metric discovery and independent latest/history writes, including synthetic vectors and the private profile format. Source delivery does not establish SMA product integration or field adoption.

[Registered observations](published/http-api/observation-write-sources-v1/README.md) · [Registered energy](published/http-api/energy-registered-ingest/README.md). Machine operations retired. [v2 archive](published/http-api/equipment-observation-v2/README.md)

## Generic task workflow candidate

[Generic task workflow v1](published/http-api/generic-task-workflow-v1/README.md) contains the registered Plan/Performance source contract and synthetic A/B examples for ARCH-TASK-001 r1. The four historical performance operations in business integration v1 retire with this candidate; the equipment and monitor operations retained at that stage have since retired. Deployment, verification and Owner acceptance are separate.

[Generic task workflow v2 candidate](published/http-api/generic-task-workflow-v2/README.md) adds partial updates, current field definitions, ordinary plan GET, optional backfill and atomic performance feedback. Switching requires updating v1 callers. The candidate preserves v1 artifacts and documents the retired paths and target-adoption gates.

## Energy registered ingest

[Current group-first contract](published/http-api/energy-registered-ingest/README.md) documents group-first writes at the original path, atomic receipts and cutover.

Historical write snapshots cover [meter-first v1](published/http-api/energy-registered-ingest-v1/README.md) and [group-first /v2](published/http-api/energy-registered-ingest-v2/README.md). See v1 for sender registration.

[Public energy reads v1](published/http-api/energy-public-reads-v1/README.md) describes the token-free latest and history GETs, with OpenAPI, synthetic response vectors, and Python and SMA examples.

## Quality results v1

[Quality results v1](published/http-api/quality-results-v1/README.md) contains the independent structured result, local-field and trusted-network integration contract, with synthetic requests and a source OpenAPI snapshot.

## Field Flow Studio to Field Flow candidate

[Flow JSON v1](demands/ca-field-flow-v1/README.md) records Field Flow Studio's candidate wire format, semantic digest, and vectors. Field Flow acceptance is pending.

[Energy meter management v1](published/http-api/energy-meters-v1/README.md) documents the authenticated meter catalog, creation, and partial updates.

[Energy curve groups v1](published/http-api/energy-curve-groups-v1/README.md) documents administrator configuration and scoped statistics reads.

[Energy curve groups v2](published/http-api/energy-curve-groups-v2/README.md) documents meter bindings per series and the same-sampling-group chart rules.

[Energy pricing v1](published/http-api/energy-pricing-v1/README.md) documents configured price items, current prices and actual hourly writes.

[External energy pricing v1](published/http-api/energy-pricing-integration-v1/README.md) exposes hourly writes, current prices and hourly history to trusted-network callers.

[Maintenance Records Integration API v1](published/http-api/maintenance-records-v1/README.md) Trusted networks only. Integration allows credential-free reads and creates, with read-only configuration. Administration requires separate permission.

## Scheduling

[Scheduling Integration API v1](published/http-api/scheduling-v1/README.md) defines idempotent pushes, date-range queries, team discovery and overnight shift matching.
