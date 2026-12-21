# Multi-platform builds and versioned delivery

[中文](multiplatform-build-and-delivery.zh-CN.md) · [Source version model](../README.md#source-version-model)

**Proposed design.** One source version can supply several independent applications. Start with three SMA desktop packages. This document defines how to select, check and reject packages. No GitHub access, build, installation, signing or deployment took place. Publishing a version never updates a site automatically.

## 1. Define the version and delivery scope

| Identity | Rule |
| --- | --- |
| Source | Use one repository-wide `vX.Y.Z`. Only the Human Owner, with separate approval, may manually fast-forward the relevant maintenance branch (such as `release/1.x.x`) and publish an immutable annotated tag. Record the full commit the tag resolves to. The pipeline must never create, move, delete or recreate tags. Do not issue packages retroactively. |
| Application | Several AW applications still declare `0.1.0`. In an isolated release build, use the tag without v for the displayed and installer versions. Retain the original declaration and mapping. Read back the metadata and displayed value and compare with the previous installed version. Reject unrepresentable versions, regressions in upgrade order or mismatches. Renaming the file alone is insufficient. |
| Batch | Give every run and retry a unique batch ID. Identify manual builds by commit and batch without claiming a release version. All packages in one batch must share the approved commit and batch ID. |

Adopt locked dependencies, parallel matrix builds and central collection from `config-api`. Freeze the required list first. Specify application, OS, architecture, format and verification requirements for each entry. List deferred entries and reasons separately. Never make a required entry optional after failure.

## 2. Decide whether to create a draft

Check the event first. Manual `workflow_dispatch` accepts only allowed source, application and target combinations. Reject invalid selections. The release path accepts only a new tag push with the exact three-part numeric version, annotated type and approved commit. Build jobs have read-only source access and upload temporary artifacts only. Keep release and signing credentials out of these jobs. Sign in a separate authorized step.

| Paper scenario | Outcome |
| --- | --- |
| Manual selection of a valid tag | Keep only temporary test artifacts. No Release write access. |
| Valid tag and all three required entries pass | Only the authorized collector has Release write access. Accept approved packages only. Serialize checks and draft creation per tag. The Human Owner reviews and publishes manually. |
| Required Linux package missing | Retain diagnostics and block the entire release. Apply the same rule to failures, duplicates, unexpected packages, mixed sources and failed checks. |
| Retry encounters a name collision | Inspect any existing draft first and stop the conflicting write. Never overwrite assets or replace a published version. Use a new version if a fix changes source. |

## 3. Qualify targets in stages

Start with Windows x64 NSIS EXE, macOS ARM64 DMG and Linux x64 DEB. The table distinguishes proposals from local evidence. Record compilation, installation, operation, upgrade, distribution review and site adoption separately for each target. Each needs its own evidence.

| Candidate | Local evidence and next native checks |
| --- | --- |
| 1 · SMA | [Bundling is enabled](../automation-world/semantic-mapping-agent/src-tauri/tauri.conf.json). [Default configuration discovery](../automation-world/semantic-mapping-agent/src-tauri/src/config/mod.rs) still references the build directory. Test offline first installation, configuration discovery, reopening and upgrades that preserve settings without the source tree. |
| 2 · DAA and FFS | Assess each initial target separately. Both enable `rust-snap7-driver`. Check driver loading, simulated communication and Snap7 redistribution rights. DAA requires the [TIA import library](../automation-world/data-acquisition-agent/src-tauri/Cargo.toml). [Catalog export](../automation-world/data-acquisition-agent/src-tauri/src/services/catalog_export.rs) reports unsupported on non-Unix systems. Verify both import and export. Preserve the FFS [application ID](../automation-world/field-flow-studio/src-tauri/tauri.conf.json) `com.aiis.ics.controlagent` on upgrade and distinguish the default editor from the legacy entry. |
| 3 · DS | First test bundled dynamic library loading on macOS ARM64. The [native build](../automation-world/device-simulator/runtime/build.rs) accepts only that target and [bundling is disabled](../automation-world/device-simulator/src-tauri/tauri.conf.json). Windows x64 and Linux x64 require porting before delivery. |
| 3 · Field Flow Rust | The [standalone runtime](../automation-world/field-flow-rust/BUILD.md) relies on Unix IPC, file locks and signals. Use tar.gz to preserve execute permissions on macOS ARM64 and Linux x64. Test extraction, child process cleanup and lock release. The Windows x64 ZIP requires a port before delivery. Exclude test fixtures. |
| Later · PW | Deliver the contents of `dist/` to `wwwroot/` in the [static Web package](../platform-world/deployment/README.md). Check public build inputs, modules, page scope and API compatibility before reuse. Test proxying and refresh. Design and test independent startup for the Python image or standalone package and each C# target package separately. Keep both backends outside AW packages. |

All four desktop applications consume [shared CU source](../automation-world/console-ui/README.md). Take the application and all shared dependencies from one commit and use each project's lockfiles. Distribute the CU workbench separately on demand. Defer Linux ARM64, AppImage, RPM, MSI and specific domestic distributions until requirements are clear. A Rust service built with musl or static CRT cannot establish Tauri compatibility.

Test offline WebView2 installation on Windows, signing and notarization on macOS, and target glibc and WebKitGTK compatibility on Linux. Recheck tool versions, platform requirements and licenses before the pilot.

## 4. Reconcile three packages

The following `manifest.json` and `SHA256SUMS.txt` describe one fictional batch. Top-level fields apply to every package. Names, toolchains, byte counts and digests are illustrative, unverified and ineligible for release. For real packages, measure size and calculate SHA-256 after signing and final packaging. Both files cover only the final packages and exclude themselves.

```json
{
  "example": true,
  "app": "sma",
  "tag": "v9.8.7",
  "declared": "0.1.0",
  "display": "9.8.7",
  "installer": "9.8.7",
  "commit": "1234567890123456789012345678901234567890",
  "batch": "example-01",
  "toolchain": "Node 22.19.0, pnpm 11.11.0, Rust 1.89.0, Tauri CLI 2.8.4",
  "extraFeatures": [],
  "signature": "unsigned",
  "verification": "not-run",
  "packages": [
    {
      "file": "aiis-sma-9.8.7-windows-x64.exe",
      "os": "windows",
      "arch": "x64",
      "format": "NSIS EXE",
      "compiler": "MSVC 19.4",
      "bytes": 150000000,
      "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    },
    {
      "file": "aiis-sma-9.8.7-macos-arm64.dmg",
      "os": "macos",
      "arch": "arm64",
      "format": "DMG",
      "compiler": "Apple Clang 17",
      "bytes": 12500000,
      "sha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
    },
    {
      "file": "aiis-sma-9.8.7-linux-x64.deb",
      "os": "linux",
      "arch": "x64",
      "format": "DEB",
      "compiler": "GCC 12",
      "bytes": 9200000,
      "sha256": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
    }
  ]
}
```

```text
aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa  aiis-sma-9.8.7-windows-x64.exe
bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb  aiis-sma-9.8.7-macos-arm64.dmg
cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc  aiis-sma-9.8.7-linux-x64.deb
```

Match by filename and compare the approved commit, batch, target, size and both digests. Verify the actual file and signature. Quarantine a wrong commit or digest mismatch and block release. Only include licensed dependencies, required notices, sanitized examples and instructions. Reject and isolate the batch and investigate potential exposure if it contains real `.env` files, secrets, customer settings, point tables, SQLite databases, queues or logs.

## 5. From pilot to site

1. **Approve the manual SMA pilot separately.** Decide minimum Windows version, Linux baseline, ARM64 needs and test artifact retention first. Use only simulated loopback in an isolated profile with real acquisition and reporting disabled. Keep records of offline installation, launch, reopening, settings before and after upgrade and uninstall effects on each target. Verify acquisition on application launch, OS startup and unattended service operation separately.
2. **Approve formal release separately.** Review the tag workflow, hosted write permissions, signing identity and certificates, and the specific release individually. Review the required list, native evidence, distribution rights, signatures and digests before deciding to publish.
3. **Approve site adoption separately.** Separate the install directory from the writable profile. Stop writes and confirm process exit before upgrade. Back up settings, databases and queues. Check application identity, profile path and data compatibility. Verify history and pending records before authorized activation. Never replace history with an empty database. If the old program cannot read new data, stop the downgrade, preserve the originals and seek separate recovery approval.
