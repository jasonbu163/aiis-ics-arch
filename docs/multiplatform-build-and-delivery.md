# Multi-platform builds and versioned delivery

[中文](multiplatform-build-and-delivery.zh-CN.md) · [Source version model](../README.md#source-version-model)

**Local switch only.** ARCH-REL-007 r1 A verified the offline candidate. B1 leaves one manual AW entry locally. This change has not been pushed or verified remotely. No hosted nine-package results are available. The [SMA guide](../automation-world/semantic-mapping-agent/BUILD.md) uses this same entry.

The three-package SMA and eight-package PW+SMA workflows are retired. The first hosted eight-package run stopped at the PW JS check. The ARCH-REL-003 checklist and ARCH-REL-006 spec retain historical SMA links. Read both workflows from the parent commit with these commands.

```sh
git show 6c8e0784f38358c5785d1e064150c22323555c9d:.github/workflows/sma-manual-build.yml
git show 6c8e0784f38358c5785d1e064150c22323555c9d:.github/workflows/unified-packaging.yml
```

Before pushing, the Owner can decline the candidate. After a push, revoke trial authorization first. Restore workflows and guides only with separate Owner approval and a new commit after reviewing the reverse diff against the parent. Preserve history.

## Independent AW packages

The [manual workflow](../.github/workflows/aw-packaging.yml) and [inactive formal template](../.github/templates/aw-packaging.yml.in) share the [build](../.github/scripts/aw-packaging/build.py), [checks](../.github/scripts/aw-packaging/packages.py) and [source and draft controls](../.github/scripts/aw-packaging/release.py). Each of SMA, DAA and FFS gets Windows x64 NSIS with offline WebView2, macOS ARM64 DMG and Linux x64 DEB. CU and shared code are dependencies. PW, DS, AIW and standalone runtimes are excluded.

1. **A · Local only.** From the repository root run `python3 -B .github/scripts/aw-packaging/test_offline.py test` with Python 3.9+ and PyYAML available. Synthetic ZIPs exercise the delivery path. They do not establish native compatibility.
2. **B2 · Separate approval required.** The Owner reviews the repository, protected main, sole pending commit S (40 lowercase hex digits), exposure, licenses, costs, timeouts and retention (one day requested for artifacts). Once approved, only the Owner manually fast-forwards main to S, checks the workflow and SHA and rules out variable conflicts. Set Actions variables `AW_REVIEWED_WORKFLOW` to S and `AW_APPROVAL` to `{"workflow":"S","tools":"S","commit":"S","source":"S"}`, replacing all four S values. Keep `AW_DRAFT_ENABLED` off. In Actions → AW trial packages → Run workflow select main with `source=S`, `app=all`, `platform=all` once for nine TEST targets. Stop and investigate branch changes or an uncertain response. Revoke both authorizations and verify removal on completion, cancellation or interruption.
3. **C · Separate approval.** Review tool and Action origins, branch and immutable tag protections, workflow content and the protected `aw-release` environment. Replace all `TRUSTED_COMMIT` placeholders with one reviewed full tools SHA. Enable the formal template only after review. For this entry use `AW_APPROVAL` fields `tools`, `commit`, `object`, `tag` (new vX.Y.Z) and `previous` (highest previous installer version without v). Set `AW_DRAFT_ENABLED=true` only for the approved window and disable afterwards. Only the Owner advances release/X.x.x and pushes the new annotated tag. The isolated checkout maps package, Tauri, Cargo and its own lock entry to X.Y.Z. Never move a tag or backfill an old release.
4. **D · Separate approval.** Confirm displayed version, upgrades and retained data, SMA configuration discovery without sources, DAA point export, simulated S7, FFS identity `com.aiis.ics.controlagent`, Linux dependencies, Snap7 and WebView2 licensing, signing and notarization. Only the Owner may publish selected packages manually. Site deployment requires separate approval.

Download each artifact separately, recompute the package SHA256 and check source, version, native checks, run, attempt and byte count against the run and `receipt.json`. Match each artifact ID in Actions to its download link in the summary manifest. Each successful job uploads `aw-<app>-<platform>-<attempt>` with one package and receipt. The summary links downloads and records failures, cancellations, missing and unselected targets. Verify each extracted package against `SHA256SUMS.txt` and `manifest.json` from `summary-<attempt>`. Eight successes and one failure keep eight downloads and fail the run. A verified first formal attempt may create one visibly incomplete draft with those eight packages and two reports. All failed, cancelled runs, missing evidence or an untrusted summary prevent draft creation. A failed summary leaves individual artifacts available until expiry.

Retries require separate approval. For an environmental failure, review the cause and use **Re-run failed jobs** in that same run before expiry. Never rerun successful builds. The report preserves prior successes and attempt history. A retry cannot update or create a draft. Stop on an existing release, uncertain result or interrupted write. Compare differences and obtain separate approval before supplementation. Changed sources or workflows require a new version.

---

## Historical eight-package design (retired commands, do not run)

Sections 1–6 below preserve the earlier pilot and its approval sequence. Do not use their commands or all-or-nothing rules for the AW candidate.

## 1. Define the version and delivery scope

| Identity | Rule |
| --- | --- |
| Source | Use one repository-wide `vX.Y.Z`. Only the Human Owner, with separate approval, may manually fast-forward the relevant maintenance branch (such as `release/1.x.x`) and publish an immutable annotated tag. Record the full commit the tag resolves to. The pipeline must never create, move, delete or recreate tags. Do not issue packages retroactively. |
| Application | Several AW applications still declare `0.1.0`. In an isolated release build, use the tag without v for the displayed and installer versions. Retain the original declaration and mapping. Read back the metadata and displayed value and compare with the previous installed version. Reject unrepresentable versions, regressions in upgrade order or mismatches. Renaming the file alone is insufficient. |
| Batch | Give every run and retry a unique batch ID. Identify manual builds by commit and batch without claiming a release version. All packages in one batch must share the approved commit and batch ID. |

Adopt locked dependencies, parallel matrix builds and central collection from `config-api`. Freeze the required list first. Specify application, OS, architecture, format and verification requirements for each entry. List deferred entries and reasons separately. Never make a required entry optional after failure.

## 2. Eight mandatory packages

[ARCH-REL-006 r2](../plans/ARCH-REL-006-unified-packaging-and-release-draft/spec.md) records acceptance of A and approval for B1 local preparation and read-only upstream checks only. The [template](../.github/templates/unified-packaging.yml.in) lives outside workflows. A tag push cannot run it today. Manual dispatch requires the default branch and full SHA, never a tag. All eight read-only builds must succeed. Stop on missing, duplicate, extra, mixed, sensitive or mismatched outputs.

- PW JS and TS each use their own frozen lockfile and production build. Each ZIP has root index.html and assets, same-origin /api/v1, mocks and demo accounts off.
- The Windows x64 self-contained PW C# + JS envelope contains the original [BE-017](../platform-world/backend-csharp/scripts/package-windows.ps1) ZIP with bilingual instructions, its .sha256, manifest.csv and runtime.example.json. See metadata.frontend and staticDigest for embedded JS provenance and aggregated file hashes. Equivalence to the standalone ZIP requires verification.
- Python and C# each supply a linux/amd64 production docker save tar without registry push. The manifest records resolved base digests, source, image IDs, entry and tar hashes.
- SMA uses same-commit CU and dependencies for Windows x64 NSIS EXE with offline WebView2, macOS ARM64 DMG and Linux x64 DEB. No distribution signing or notarization. Ad hoc signatures may exist. Only the disposable checkout maps Tauri, npm, Cargo and its own lock entry. Verify actual display on devices separately.

## 3. Qualify targets in stages

Native AW qualification and PW reuse boundaries follow.

| Candidate | Local evidence and next native checks |
| --- | --- |
| 1 · SMA | [Bundling is enabled](../automation-world/semantic-mapping-agent/src-tauri/tauri.conf.json). [Default configuration discovery](../automation-world/semantic-mapping-agent/src-tauri/src/config/mod.rs) still references the build directory. Test offline first installation, configuration discovery, reopening and upgrades that preserve settings without the source tree. |
| 2 · DAA and FFS | Assess each initial target separately. Both enable `rust-snap7-driver`. Check driver loading, simulated communication and Snap7 redistribution rights. DAA requires the [TIA import library](../automation-world/data-acquisition-agent/src-tauri/Cargo.toml). [Catalog export](../automation-world/data-acquisition-agent/src-tauri/src/services/catalog_export.rs) reports unsupported on non-Unix systems. Verify both import and export. Preserve the FFS [application ID](../automation-world/field-flow-studio/src-tauri/tauri.conf.json) `com.aiis.ics.controlagent` on upgrade and distinguish the default editor from the legacy entry. |
| 3 · DS | First test bundled dynamic library loading on macOS ARM64. The [native build](../automation-world/device-simulator/runtime/build.rs) accepts only that target and [bundling is disabled](../automation-world/device-simulator/src-tauri/tauri.conf.json). Windows x64 and Linux x64 require porting before delivery. |
| 3 · Field Flow Rust | The [standalone runtime](../automation-world/field-flow-rust/BUILD.md) relies on Unix IPC, file locks and signals. Use tar.gz to preserve execute permissions on macOS ARM64 and Linux x64. Test extraction, child process cleanup and lock release. The Windows x64 ZIP requires a port before delivery. Exclude test fixtures. |
| 1 · PW | [Deployment combinations](../platform-world/deployment/README.md#deployment-combinations) copy JS or TS `dist/` contents to `wwwroot/`. Check build inputs, modules, access and API compatibility before reuse. Python uses application or maintenance images. C# has a Linux container and a Windows x64 self-contained ZIP. Verify each delivery route separately. Hosted checks await separate approval. |

All four desktop applications consume [shared CU source](../automation-world/console-ui/README.md). Take the application and all shared dependencies from one commit and use each project's lockfiles. Standalone CU, native Python packages and other formats or architectures are excluded. Defer Linux ARM64, AppImage, RPM, MSI and specific domestic distributions until requirements are clear. A Rust service built with musl or static CRT cannot establish Tauri compatibility.

Test offline WebView2 installation on Windows, signing and notarization on macOS, and target glibc and WebKitGTK compatibility on Linux. Recheck tool versions, platform requirements and licenses before the pilot.

## 4. From pilot to site

1. **Obtain separate approval for hosted SMA trials and offline machine checks.** Decide minimum Windows version, Linux baseline, ARM64 needs and test artifact retention first. Use only simulated loopback in an isolated profile with real acquisition and reporting disabled. Keep records of offline installation, launch, reopening, settings before and after upgrade and uninstall effects on each target. Verify acquisition on application launch, OS startup and unattended service operation separately.
2. **Approve formal release separately.** Review the tag workflow, hosted write permissions, signing identity and certificates, and the specific release individually. Review the required list, native evidence, distribution rights, signatures and digests before deciding to publish.
3. **Approve site adoption separately.** Separate the install directory from the writable profile. Stop writes and confirm process exit before upgrade. Back up settings, databases and queues. Check application identity, profile path and data compatibility. Verify history and pending records before authorized activation. Never replace history with an empty database. If the old program cannot read new data, stop the downgrade, preserve the originals and seek separate recovery approval.

## 5. Human Owner runbook

**The original authorization covered step 1 and B1 in step 2.** Use Bash in a clean, dedicated checkout at the repository root. Confirm each block separately. Stop on errors, missing values or discrepancies. Replace example variables from the original approval record.

1. A offline review. Run `python3 -B .github/scripts/unified-packaging/test_offline.py -v` and expect OK. Expect `python3 -B .github/scripts/unified-packaging/release.py check-pins` to reject unresolved dependencies.
2. **B1 preparation only.** Preview from the repository root. Expect only workflow_dispatch, gate, eight build entries and collect with read-only contents. Seven Actions use full SHAs. Two UNPINNED_TRUSTED placeholders prevent activation. The formal template must still fail check-pins. Review public history, each new diff, logs and artifacts separately. Stop on unresolved credentials, customer data, license issues or unknown costs. Never try credentials.

```bash
python3 -B .github/scripts/unified-packaging/release.py preview-manual
```

**B2 requires separate Owner approval and manual execution.** Follow the [B1 inventory](../plans/ARCH-REL-006-unified-packaging-and-release-draft/tasks.md) in a separately authorized clean candidate checkout at H. Commit the three ignore rules, the exact 27 inputs and the template plus four scripts in sequence. The last commit is T. Select only approved hunks and check each parent, digest and author identity. Leave the untracked SMA pilot in the original tree. Exclude guides, internal evidence and unrelated changes. Review the five tool files at T before entering its full 40-character lowercase SHA. Use LF checkouts. Generate one file only at HEAD T with no pre-existing workflows.

```bash
set -euo pipefail
T='APPROVED_TOOL_COMMIT'
TOOL=.github/scripts/unified-packaging/release.py
test "$(git rev-parse HEAD)" = "$T"
test ! -e .github/workflows
preview=$(python3 -B "$TOOL" render-manual --trusted "$T")
mkdir .github/workflows
printf '%s\n' "$preview" > .github/workflows/unified-packaging.yml
```

Inspect the single entry, pins and permissions. Commit only this file as P with T as its sole parent. Enter the approved P. Run these checks in the same Bash session and expect no errors. Confirm one fetch URL and one push URL for the intended public repository, remote main still at H, protection rules, approval and all diffs. Stop on drift.

```bash
P='APPROVED_WORKFLOW_COMMIT'
H=fb5498572c03d76dfaa472e4ac24d1aa53d76b6e
test "$(git rev-parse HEAD)" = "$P"
git merge-base --is-ancestor "$H" "$P"
python3 -B "$TOOL" check-manual --trusted "$T"
git diff --stat "$H" "$P"
git remote get-url --all origin
git remote get-url --push --all origin
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$H"
```

After Owner confirmation of every commit, fast-forward main once. Expect P on the remote and no automatic run.

```bash
git -c push.followTags=false push origin "$P:refs/heads/main"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$P"
```

**B3 requires separate approval.** Confirm public access, standard hosted runners, zero additional charges, one-day retention for parts and delivery, and existing repository log policy. Recheck capacity, dependencies and remote main=P. The Owner selects main under Actions → Unified packaging → Run workflow and enters P as expected_sha once. Confirm run ID, attempt, event and checkout SHA. Download delivery-SHA-runID-attempt from this run to an empty directory. Extract the outer artifact into OUT with exactly ten files at its root. A matrix failure requests cancellation of pending and running parts. No new upload should start once cancellation takes effect. In-flight or completed uploads may remain readable. Preserve evidence for Owner action. Never auto-retry or mix attempts.

At the root of the reviewed clean P checkout, supply P, run ID, attempt and absolute OUT independently. Check the eight files and the four Windows entries (inner ZIP, matching .sha256, manifest.csv and runtime.example.json), recompute the inner file inventory and verify the sample and embedded JS. Cross-check the three SMA receipts against the version in P and the actual run steps.

```bash
set -euo pipefail
P='APPROVED_WORKFLOW_COMMIT'
RUN_ID='APPROVED_RUN_ID'
ATTEMPT='APPROVED_ATTEMPT'
OUT='/absolute/empty-directory-after-download'
[[ "$P" =~ ^[0-9a-f]{40}$ && "$RUN_ID" =~ ^[1-9][0-9]*$ && "$ATTEMPT" =~ ^[1-9][0-9]*$ ]]
test "$(git rev-parse HEAD)" = "$P"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$P"
python3 -IB - "$P" "$RUN_ID" "$ATTEMPT" "$OUT" <<'PY'
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path('.github/scripts/unified-packaging').resolve()))
from packages import APP, inspect
from release import REPOSITORY, TARGETS, filename, inventory, require
p, run, attempt, dest = sys.argv[1:]
out = Path(dest)
m = json.loads((out / 'manifest.json').read_bytes())
require(m['repo'] == REPOSITORY and m['tag'] == '' and m['commit'] == p
        and m['batch'] == '-'.join([p, run, attempt]), 'wrong source or attempt')
hashes = inventory(m, out)
rows = {r['file']: r for r in m['packages']}
require(len(rows) == len(m['packages']) == 8, 'package count')
v = json.loads(Path('automation-world/semantic-mapping-agent/package.json').read_bytes())['version']
for key in TARGETS:
    name = filename(m, key)
    row = rows[name]
    require(row['sha256'] == hashes[name] and row['bytes'] == (out / name).stat().st_size, 'package')
    if key == 'windows':
        facts = inspect(out / name, key, m)
        require(facts['staticDigest'] == row['staticDigest'], 'inner JS')
    if key in ('nsis', 'dmg', 'deb'):
        meta = row['metadata']
        require(row['target'] == TARGETS[key][1] and meta['identifier'] == APP and
                meta['declared'] == meta['display'] == meta['installer'] == v, 'SMA version or target')
        expected = {'nsis': 'NSIS extracted, SMA AMD64 ' + v, 'dmg': 'DMG mounted, SMA ' + v + ' arm64',
                    'deb': 'DEB SMA ' + v + ' amd64'}[key]
        suffix = meta['checks'][len(expected):]
        require(meta['checks'].startswith(expected) and
                ((key == 'dmg' and not suffix) or (key == 'deb' and suffix.startswith(' ')) or
                 (key == 'nsis' and suffix.startswith((', offline ', '.0, offline ')))), 'SMA architecture')
        print(name, meta['checks'])
print('8 verified, Windows inner package verified')
PY
cd "$OUT"
SHA="$P"
```

Expect all eight checks to pass. In the matching Actions run and attempt verify the three successful native inspection steps against the receipts. NSIS must contain offline WebView2 and an AMD64 executable with matching ProductVersion (optional trailing .0). For DMG confirm the read-only mount, Info.plist and arm64 from lipo. For DEB compare dpkg-deb Version and amd64 plus x86-64 ELF. Stop if native evidence is missing. Receipts cannot prove installation. Run only the file checks in step 6 and expect eight OK results, an empty tag and no Release. Isolated image loading needs separate approval. Use only the first block of section 6, then stop. Skip steps 3–5, 7 and site file generation in B3.

3. Only after B passes and C receives separate approval, review candidate workflows, trusted scripts, read-only builds, write access, protected branches and tags, prevention of moves, deletion and unauthorized creation, variable access and approval evidence. Stay at B if any guarantee is missing. Enable the reviewed formal template. Only the Owner sets Settings → Secrets and variables → Actions → Variables for RELEASE_REPO (owner/repo), RELEASE_TAG (vX.Y.Z), RELEASE_COMMIT (full SHA), RELEASE_LINE (e.g. release/1.x.x), SMA_PREVIOUS (previous installer version without v). Set RELEASE_ENABLED=true last. Missing or disabled skips tag jobs. Approve each version separately. Confirm origin, candidate membership in main, an existing fast-forwardable line and no remote tag.

```bash
set -euo pipefail
SHA='APPROVED_FULL_SHA'
TAG='APPROVED_TAG'
LINE='APPROVED_LINE'
git remote get-url origin
[[ "$SHA" =~ ^[0-9a-f]{40}$ && "$TAG" =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]
test "$LINE" = "release/${BASH_REMATCH[1]}.x.x"
git fetch --no-tags origin main "$LINE"
test "$(git rev-parse "$SHA^{commit}")" = "$SHA"
git merge-base --is-ancestor "$SHA" origin/main
git merge-base --is-ancestor "origin/$LINE" "$SHA"
remote_tag=$(git ls-remote --tags origin "refs/tags/$TAG")
test -z "$remote_tag"
```

4. Only the Owner may advance the approved line. The remote tip must equal the approved SHA. Never force, backfill old versions or recreate tags.

```bash
git -c push.followTags=false push origin "$SHA:refs/heads/$LINE"
test "$(git ls-remote origin "refs/heads/$LINE" | cut -f1)" = "$SHA"
```

5. Recheck variables. The Owner creates an annotated tag and pushes only this ref. Expect two remote rows for the tag object and approved SHA. Never push tags in bulk.

```bash
git tag -a "$TAG" "$SHA" -m "Approved $TAG"
test "$(git cat-file -t "$TAG")" = tag
test "$(git rev-parse "$TAG^{commit}")" = "$SHA"
git -c push.followTags=false push origin "refs/tags/$TAG:refs/tags/$TAG"
git ls-remote origin "refs/tags/$TAG" "refs/tags/$TAG^{}"
```

6. In Actions inspect SHA, run ID, attempt and all eight matrix results. In Releases expect exactly one Draft on the existing tag. Check limitations, signing status and ten assets. Download all into an empty directory and enter it. Compare the output below with approval records. Expect eight OK results.

```bash
jq '{repo,tag,commit,batch,packages:[.packages[]|{file,target,bytes,sha256,metadata}]}' manifest.json
test "$(find . -maxdepth 1 -type f | wc -l)" -eq 10
jq -e '(.packages|length)==8 and ([.packages[].file]|unique|length)==8' manifest.json
diff -u SHA256SUMS.txt <(jq -r '.packages[] | "\(.sha256)  \(.file)"' manifest.json)
shasum -a 256 -c SHA256SUMS.txt
```

7. Disable the switch after completion. For existing drafts or public records, interrupted uploads or unknown results, stop and preserve drafts and diagnostics for separate manual authorization. Never overwrite or auto-retry. Only rerun all jobs after confirming no draft exists and approval remains valid. Never mix attempts. Source changes require a new version. Only the Owner may publish manually after per-version D approval.

## 6. Isolated image checks after separate approval

Only after separate approval, use an empty isolated Docker environment from verified OUT. B3 uses SHA="$P" from above. Formal delivery uses its own approved SHA. Check two different full image IDs, platform and entrypoints. Never substitute tar hashes.

```bash
jq -e --arg sha "$SHA" '.pwImages | .commit==$sha and .platform=="linux/amd64" and .csharp!=.maintenance' manifest.json
for key in csharp maintenance; do
  component=csharp
  if [ "$key" = maintenance ]; then component=python; fi
  docker load -i "$(jq -er --arg c "pw-$component" '.packages[]|select(.component==$c)|.file' manifest.json)"
  id=$(jq -er --arg k "$key" '.pwImages[$k]' manifest.json)
  test "$(docker image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' "$id")" = "$id linux/amd64"
  docker image inspect "$id" | jq -e --arg k "$key" '.[0].Config |
    if $k=="csharp" then .Entrypoint==["dotnet","AIIS.Backend.Api.dll","--aiis-container"]
    else ((.Entrypoint // [])==[] and .Cmd==["python","main.py"] and .WorkingDir=="/app") end'
done
```

**Stop here for B3.** Only after separate site approval, set SITE to an existing private site directory and create the private regular file one level above it.

```bash
SITE='/absolute/private/site'
test -d "$SITE"
file="$SITE/../PW-images.json"
test ! -e "$file" && test ! -L "$file" || exit 1
(umask 077; set -C; jq -c '.pwImages | {commit,platform,csharp,maintenance}' manifest.json > "$file")
test -f "$file" && test "$(wc -c < "$file")" -le 1024
```

Choose one frontend and one online backend per deployment combination. Supply external MySQL, applicable proxy, Docker, configuration, certificates and credentials separately. Archives do not include a full offline environment. Frontends and Python apps may still build from source. Run Alembic only in a separately approved window with a one-shot Python container, exit and revoke access. C# creates no tables. PW-006 r3 C remains blocked. Images exclude ARM64.
