# SMA test packages for three platforms

[中文](BUILD.zh-CN.md) · [Application guide](README.md) · [Manual workflow](../../.github/workflows/aw-packaging.yml)

Use `pnpm tauri dev` for development. SMA now uses the local manual AW workflow. See the [delivery guide](../../docs/multiplatform-build-and-delivery.md) for approval, downloads and rollback. Remote adoption and a nine-package trial await separate approval. There are no hosted results for this trial. After approval the Owner selects all targets once. Compare each installer and `receipt.json` in `aw-SMA-<platform>-<attempt>` with the summary for that attempt.

## Historical SMA pilot (retired commands, do not run)

Parent `6c8e0784f38358c5785d1e064150c22323555c9d` preserves `.github/workflows/sma-manual-build.yml` and `.github/workflows/unified-packaging.yml`. The following sections document the former procedure only.

### A · Local checks

Only workflow implementation and synthetic checks are approved. No hosted run, real package or stage B/C test has taken place. Keep using `pnpm tauri dev` for development. Run these offline checks from the repository root with existing Node 22.19.0 and Ruby.

```sh
ruby -ryaml -e 'p YAML.load_file(ARGV[0]).keys' .github/workflows/sma-manual-build.yml
node --test .github/scripts/sma-artifacts.test.mjs
```

Expect keys including on, permissions and jobs, and all synthetic tests to pass. Tests create fictional bytes in private `.local/ARCH-REL-003/test-*` directories and remove them on exit. Inspect failed cases and only remove confirmed test leftovers after interruption. Parsing YAML cannot establish hosted behavior.

### B · Hosted trial requires separate approval

1. After A acceptance, obtain Owner approval for the repository, default branch integration method and operator, final full commit, initiator, budget, timeouts, visibility and retention. Check official guidance, licenses, toolchains and runner availability first. Verify sources and pin candidates actions/checkout@v4, actions/setup-node@v4, pnpm/action-setup@v4, actions/upload-artifact@v4 and actions/download-artifact@v4 to full commits before default branch integration. Review the final diff. Proposed limits are 60 minutes per platform, 10 minutes for collection and 14 days of retention.
2. In Actions → SMA manual test packages → Run workflow select the default branch, enter its approved lowercase 40-character SHA as expected_sha and dispatch once. Stop and reconfirm if the branch moved. Use SMA and shared CU sources at that commit, frozen locks, Node 22.19.0, pnpm 11.11.0 and Rust 1.89.0. Source access is read-only without release credentials. No tags, release branch changes, Releases, production signing or notarization.
3. Review native jobs. Windows x64 NSIS EXE embeds offline WebView2 via a temporary override. Extract and inspect the x64 application and offline resource. Mount the macOS ARM64 DMG to check identity, executable and signing status. Inspect Linux x64 DEB amd64 metadata, ELF, glibc and WebKitGTK 4.1. Check application identity and version 0.1.0 on each, leaving displayed version for C. Layout, signature state and tool compatibility need real evidence. Do not skip failed checks.
4. Download three same-batch `sma-test-<SHA>-<runID>-<attempt>-<platform>` artifacts with one package and record.json each. File suffixes are windows-x64.exe, macos-arm64.dmg and linux-x64.deb. Get manifest.json and SHA256SUMS.txt from the matching sma-summary. Compare tools, provenance and sizes with the manifest. Put the three packages and checksum list in one isolated directory and run `shasum -a 256 -c SHA256SUMS.txt`. Expect exactly three OK results. Collection never runs downloaded content.
5. Stop on missing items, mixed batches, failed checks or collisions. Never overwrite. Individual artifacts without successful collection are diagnostic only. Block suspected disclosures before upload or isolate and report to the Owner if already uploaded. Obtain separate approval to retry all jobs in a new attempt. Never fill gaps with older packages. Retain the run link, batch, artifact IDs, log summaries and checksum results before expiry. Request longer retention in advance for C and clean up test copies as authorized.

### C · Offline checks require separate approval

Confirm minimum systems, previous build, isolated hosts, window and recovery plan. Use exact verified B packages without source or development tools. Provision Linux DEB Depends and transitive dependencies offline and check glibc symbol versions and WebKitGTK 4.1. Check offline Windows WebView2 installation and respect macOS security policy. Record blockers without bypasses.

Use a clean account, separate profile and simulated loopback only. Disable real acquisition and reporting. Install offline, launch, exit and reopen. Verify version and configuration discovery without the build tree. Use separate snapshots to compare settings, history and startup preferences across upgrades. Leave upgrades unverified if an older package is unavailable. Record uninstall impact per platform. Stop on failure, preserve evidence and restore snapshots and remove isolated data as authorized. No production deployment or site access.
