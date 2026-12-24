# Changelog

Chinese version: [CHANGELOG.zh-CN.md](CHANGELOG.zh-CN.md)

## Unreleased

### Source changes since 1.0.0

- Projects moved under [Platform World](platform-world/README.md) and [Automation World](automation-world/README.md). Update backend, frontend and Control Agent paths in existing scripts before upgrading. Preserve the application identifier and user settings of existing Field Flow Studio installations.
- PW adds a TypeScript client and a C# backend alongside JavaScript and Python. Both clients assemble routes and access by module. Python serves plans, performance, observations, energy and quality. Shared MySQL schema changes require explicit approval and Python Alembic. Sign in again after switching backends. Never retry a failed write against the other backend.
- AW separates acquisition (DAA) from semantic mapping (SMA) and includes the device simulator, shared console components, Field Flow Studio and standalone runtime sources. Acquisition defaults to v2 (512 points). Enable v3 (1024 points) only after checking target readiness and registering the source. See the [acquisition guide](docs/acquisition-data-guide.md).
- [Standalone delivery](platform-world/deployment/README.md#standalone-delivery) uses JS or TS static files with a Python container. Preserve old assets and replace the entry page last. Rebuild after changing build variables. Verify site proxies, certificates, backup recovery and target platforms separately.

### Candidates and limitations

- Local candidates awaiting selection include build entries for a C# container and a self-contained Windows x64 ZIP, plus unified operations scripts. Package checks and Mac rehearsals cover only their respective snapshots. Windows machine checks and both C# operations combinations still need runtime tests. Full C# API parity failed verification. Observation endpoints differ in error precedence when parameters and configuration are both missing.
- The manual SMA workflow in the [multi-platform design](docs/multiplatform-build-and-delivery.md) remains a local candidate. Synthetic checks ran locally. Hosted trials and automatic Release creation remain outstanding.

## 1.0.0 — Source baseline

- Established the AIIS ICS Architecture public source baseline.
- Separated Core backend, JavaScript frontend, Control Agent, tools and public contracts from consuming project work.
- Rebuilt the Core migration baseline as the single `d4e6f8a0b2c4` root covering fourteen Core tables, with schema changes remaining explicit Alembic work.
- Adopted the fixed-name MySQL `8.4.6` Docker development stack with source binds, one-shot migration and default-off bootstrap controls.
- Retired the obsolete disposable Docker smoke entrypoints from the active repository after their historical empty-volume runtime proof was accepted.
- Documented manifest opt-in, route/locale discovery and the database/PLC/runtime boundaries.
- Established `docs/` as the root-PLAN-owned index for durable cross-repository guidance, with the multi-project guide at its canonical path while `contracts/` remains the root Core contract hub.
- Recorded frontend module assembly and packaged Control Agent configuration as independent follow-up workstreams.

This is a source-only record. `main` remains the continuing development line; a major-version maintenance line is
named literally, beginning with `release/1.x.x`, while each exact version is an immutable annotated tag such as
`v1.0.0`. The first publication preparation must push `main` first, then create `release/1.x.x` and `v1.0.0`
from that same release commit. This record does not claim those refs have already been published. Version 1.0.0
includes no hosted GitHub Release, build artifact, deployment or production-readiness claim.
