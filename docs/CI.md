# Delta CI pipeline

How the GitHub Actions pipeline in this repo builds Delta (a rebranded Chromium 159.0.8154.59 for Windows x64), what was researched at the tag, and what the first `check` run must still confirm.

Researched 2026-12-07. "At the tag" means `https://raw.githubusercontent.com/chromium/chromium/159.0.8154.59/<path>`. Files that live in other repos (V8, ffmpeg) were read at the revision pinned in the tag's `DEPS`.

## 1. How the pipeline works

Workflow: `.github/workflows/build.yml` ("Build Delta", manual dispatch only). Inputs: `mode` (check or build), `runner` (default `windows-2025`), `jobs` (ninja `-j`, default 4), `stage_minutes` (default 280).

Every job starts with `actions/checkout` and the composite action `.github/actions/prepare`, because every job is a fresh VM.

### Prepare (`ci/prepare.ps1`, every job)
1. `actions/setup-python@v7` (3.12).
2. LongPathsEnabled, the global git config (`core.autocrlf false`, `core.filemode false`, `core.preloadindex true`, `core.fscache true`, `core.longpaths true`, `branch.autosetuprebase always`) and a CI commit identity.
3. Defender: realtime scanning off, and exclusions for `D:\d`, the archive dirs and depot_tools (each in try/catch).
4. depot_tools: `git clone --depth 1` to `D:\depot_tools`, added to PATH after setup-python so it comes first. One `gclient --version` run bootstraps its bundled python, cipd and vpython while self-update is still on. After that `DEPOT_TOOLS_UPDATE=0`, `DEPOT_TOOLS_WIN_TOOLCHAIN=0`, `PYTHONDONTWRITEBYTECODE=1` go to `GITHUB_ENV`.
5. Visual Studio: found with `vswhere -latest -prerelease`; the path is exported as `vs2026_install` (or `vs2022_install` on an older image). ATL/MFC presence is checked.
6. Windows SDK 10.0.28000.0 plus the debuggers is installed if either is missing (features `DesktopCPPx64 DesktopCPPx86 WindowsDesktopDebuggers UWPCPP`).
7. 7-Zip is located. The versions of VS, MSVC, SDKs, python, git and 7z, and free space on C: and D:, go to the log and the job summary.
8. The build tree lives on D: (the first check run measured C: 27 GB free and D: 147-220 GB free). If C: has less than 40 GB free, the big unused toolsets are deleted until it has (list in section 5); C: then holds the archives (`C:r`) when it has 30 GB free, otherwise they go to `D:r`.
9. Archive directory: `D:\ar` if D: has at least 45 GB free, otherwise `C:\ar`. It is exported as `DELTA_ARCH`. `JOB_START` (epoch seconds), `DELTA_PY` (setup-python's interpreter) and `DELTA_7Z` are exported too.

### Stage 1 (job `setup`)
1. `pip install pillow` into setup-python's interpreter.
2. `ci/sync_source.ps1`:
   - `git init D:\d\src`, `git fetch --depth 1` of the tag, `git checkout -b delta refs/tags/<v>`.
   - `.gclient` (solution `src`, `managed False`, `custom_vars {"checkout_pgo_profiles": False}`, `target_os ["win"]`).
   - `gclient sync --nohooks --no-history`.
   - `branding\apply_branding.py --src D:\d\src`, then `git add -A`, commit "Delta branding", `delta-changed-files.txt` (`git diff --name-only HEAD~1`) and `delta-branding.patch` (`git format-patch -1`). The step fails if branding changed nothing.
   - `gclient runhooks`.
   - Every `.git` directory (and gitlink file) under `D:\d\src` is deleted. The tree must not depend on `.git`, because later stages restore it from a zip without it, and some GN actions take `.git` files as inputs only when they exist at `gn gen` time.
   - `ci/gn_gen.ps1`: writes `out\Delta\args.gn` from `ci/args.gn` (only when its content differs) and runs `gn gen`.
3. `delta-meta` artifact (changed files and patch, 7 days).
4. `ci/pack.ps1 -What src` and `delta-src` artifact (7 days). It is uploaded before building. Later stages upload only `out\`.
5. check mode: `ci/check_targets.py` builds the target list (see below), `ci/build_stage.py` builds it, `delta-out-1` is uploaded, then `check-restore` runs. build mode: the `stage` action runs `build_stage.py chrome mini_installer`.

### Stages 2 to 16 (build mode)
Each stage `needs` the previous one and runs only when `needs.<prev>.outputs.finished == 'false'`. Steps: prepare, download `delta-src` and `delta-out-<n-1>`, unpack and delete the archives, `gn gen` again, `build_stage.py`, then pack and upload `delta-out-<n>` (or collect and upload the installer when finished). All of this is in the composite action `.github/actions/stage`, so each job block is about ten lines.

### `ci/build_stage.py`
Starts `src\third_party\ninja\ninja.exe -C out\Delta -j <n> chrome mini_installer` in a new process group and streams its output. At the deadline (`JOB_START` + `stage_minutes`) it sends CTRL_BREAK so ninja stops its running edges and flushes `.ninja_log` and `.ninja_deps`. After a 10 minute grace period it runs `taskkill /T /F`. It writes `finished=true|false` to `GITHUB_OUTPUT` and the last `[x/y]` to the job summary. It exits 0 when the build finished or was stopped on time, non-zero on a real failure (and prints the failing edge's output block). A stage that starts with less than 10 minutes left gets 10 minutes, so every stage makes some progress.

If the process has no console, `GenerateConsoleCtrlEvent` fails; the script then detaches, attaches to the child's console, signals it, and detaches again (this fallback was not exercised locally, see checklist).

### Check mode targets (`ci/check_targets.py`)
For each file in `delta-changed-files.txt` with a build-input extension (`.cc .cpp .c .mm .rc .grd .grdp .xtb .png .ico .json .svg .pak .xml .py`) the target is `<path relative to out\Delta>^`. `ninja -t query` is run on the whole list; every "unknown target" is dropped and the query repeated, so only files ninja knows are built. `chrome_elf` is always built; `chrome/app:generated_resources` and `chrome/app:chrome_dll_resources` are added when they exist. The list goes to the job summary.

### Restore check (`check-restore`, check mode)
On a fresh runner: prepare, download and unpack `delta-src` and `delta-out-1`, `gn gen`, then `ninja -n <targets>` must print `no work to do`. Otherwise it prints `-d explain` output and fails. This checks that timestamps and the build inputs survive the TAR/ZIP round trip. The source pack and unpack steps must also finish without 7-Zip warnings so symlink entries are not silently lost.

### Pack and unpack
The `src` archive is a gzip-compressed PAX TAR. `7z a -ttar -snl -mm=pax -mtp=3` stores symbolic links as links and keeps high-precision modification times. The source pack lists the top-level entries of `src` except `out` in a list file (no exclude-pattern ambiguity). `unpack.ps1` expands the gzip and TAR layers; TAR extraction uses `-snld20` for Chromium's relative links containing `..`, whose resolved targets are within the source tree. The `out` archive remains a ZIP made with `-mtc=on` and contains the whole `out\Delta`, including `.ninja_log`, `.ninja_deps` and hidden files. Artifacts use `compression-level: 0` because both archives are already compressed. The restore check must confirm Ninja still reports `no work to do`.

### Release (job `release`, build mode)
Runs when any stage finished (`contains(needs.*.outputs.finished, 'true')`) and the run was not cancelled. It downloads `delta-installer` and creates a pre-release `v<version>-delta.<run_number>` titled "Delta Browser <version> (build <run_number>)" with `delta_installer_<version>_x64.exe` and `SHA256SUMS.txt`. The notes say the build is unofficial, self-built, unsigned and does not auto-update. A job `incomplete` fails the run when stage 16 ends without a finished build.

## 2. Research answers

### a. Plain ninja or Siso?
Plain ninja is still supported at 159. Siso is only the default.
- `build/toolchain/siso.gni` at the tag: https://raw.githubusercontent.com/chromium/chromium/159.0.8154.59/build/toolchain/siso.gni
  - Arg: `use_siso` (bool). Default `use_siso_default = false`. It becomes `true` only if `//build/config/siso/.sisoenv` exists, `build_with_chromium` is true, and the output dir has no `.ninja_deps`.
  - The comment says `use_siso` is "used only for autoninja (to dispatch siso or ninja)". It does not change what GN generates.
- autoninja (depot_tools, `autoninja.py`, current main; not part of the tag): https://chromium.googlesource.com/chromium/tools/depot_tools/+/refs/heads/main/autoninja.py
  - It reads `use_siso` from `args.gn`, otherwise applies the same default rule as `siso.gni`.
  - It refuses to mix: "Run gn clean before switching from ninja to siso" (`.ninja_log` without `.siso_deps`) and the reverse.
- `DEPS` at the tag still pins ninja: `src/third_party/ninja` is `infra/3pp/tools/ninja/` version `3@1.12.1.chromium.4` (DEPS lines 577-581 and 2783-2791) next to `src/third_party/siso/cipd` (line 2793). https://raw.githubusercontent.com/chromium/chromium/159.0.8154.59/DEPS

Decision: `use_siso = false` in `ci/args.gn`, and the pipeline calls `third_party\ninja\ninja.exe` directly, never autoninja. This keeps ungoogled-chromium-windows' proven CTRL_BREAK stop and restat behaviour. No Siso state files need to survive between stages; the state that must survive is `out\Delta\.ninja_log` and `.ninja_deps`, which are in the `out` archive. If a later Chromium drops plain ninja, Siso would need `.siso_*` files and `siso ninja --offline` (not needed now).

### b. Visual Studio and Windows SDK detection
Sources: https://raw.githubusercontent.com/chromium/chromium/159.0.8154.59/build/vs_toolchain.py and https://raw.githubusercontent.com/chromium/chromium/159.0.8154.59/build/toolchain/win/setup_toolchain.py
- `MSVS_VERSIONS` in priority order: 2026 (18.0), 2022 (17.0), 2019, 2017. With `DEPOT_TOOLS_WIN_TOOLCHAIN=0` the first version found wins; none found raises "No supported Visual Studio can be found".
- How VS is found: no vswhere and no COM. `_GenerateCandidatePaths` first uses the env var `vs2026_install` (or `vs2022_install`, ...), then `%ProgramFiles%\Microsoft Visual Studio\18\<edition>` for 2026 (`%ProgramFiles%\...\2022\...` for 2022), editions Enterprise, Professional, Community, Preview, Insiders, BuildTools. The pipeline exports the vswhere result as `vs2026_install`, so a different install path would still work.
- `GYP_MSVS_OVERRIDE_PATH` is set from that detection. `setup_toolchain.py` runs `VC\Auxiliary\Build\vcvarsall.bat x64 10.0.28000.0` for the compiler environment, so no vcvars call is needed in the workflow.
- SDK: `SDK_VERSION = '10.0.28000.0'` is hard-coded in both files. The build hard-fails without it: `vcvarsall.bat` is asked for exactly that version, and `gn gen` reads the Include path of that version. The 10.0.26100 SDK on the runner is not enough.
- Debuggers: yes, needed. `CopyDlls` calls `_CopyDebugger`, which copies `Debuggers\x64\dbghelp.dll` (required, an Exception says to install "Debugging Tools for Windows"), plus `dbgcore.dll` and `symsrv.dll` (optional) and `msdia140.dll` from the VS "DIA SDK". The docstring notes that at SDK 10.0.28000+ `msdia140.dll` is also needed for dbghelp.dll.
- Checked the run image's VS layout only from the Chromium doc and the ungoogled workflow; the first check run must confirm VS 18.12 is found.

### c. GN args (verified at the tag)
Defaults and where they are declared:

| Arg | Default at 159 | File at the tag |
| --- | --- | --- |
| `is_official_build` | false | `build/config/BUILDCONFIG.gn` (line 136) |
| `is_debug` | `!is_official_build` (so true) | `build/config/BUILDCONFIG.gn` (line 160) |
| `is_component_build` | `is_debug && ...` | `build/config/BUILDCONFIG.gn` (line 171) |
| `symbol_level` | 2 on Windows non-official | `build/config/compiler/compiler.gni` |
| `blink_symbol_level` | -1 (auto) | `third_party/blink/renderer/config.gni` |
| `v8_symbol_level` | `symbol_level` | `v8/gni/v8.gni` (V8 repo, `v8_revision` of DEPS) |
| `dcheck_always_on` | `build_with_chromium && !is_official_build`, i.e. TRUE | `build/config/dcheck_always_on.gni` |
| `chrome_pgo_phase` | 0; becomes 2 only for official builds | `build/config/compiler/pgo/pgo.gni` |
| `use_thin_lto` | official builds only, so false | `build/config/compiler/compiler.gni` |
| `proprietary_codecs` | `is_chrome_branded` (false) | `build/config/features.gni` |
| `ffmpeg_branding` | "Chromium" unless chrome-branded | `third_party/ffmpeg/ffmpeg_options.gni` (ffmpeg repo) |
| `treat_warnings_as_errors` | true | `build/config/compiler/compiler.gni` |
| `enable_widevine` | false unless chrome-branded or Android | `third_party/widevine/cdm/widevine.gni` |
| `use_siso` | see (a) | `build/toolchain/siso.gni` |
| `google_api_key` | "" | `google_apis/BUILD.gn` |

All the base URLs are `https://raw.githubusercontent.com/chromium/chromium/159.0.8154.59/<file>`. V8: `https://chromium.googlesource.com/v8/v8/+/f2f87d7723b08e31fde6cca9148937ce907309cf/gni/v8.gni`. ffmpeg: `https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/50888952b9399d6f95316f19916d1a8ba31765d5/ffmpeg_options.gni`.

Points worth knowing:
- `is_official_build=false` leaves `is_debug=true` by default, and `is_component_build` follows `is_debug`. So `is_debug=false` is mandatory, not just tidy.
- `dcheck_always_on` is TRUE by default for non-official builds, so it must be turned off explicitly.
- `chrome_pgo_phase=0` and `use_thin_lto=false` are already the defaults for a non-official build; both are set explicitly anyway. No PGO profile is downloaded (`checkout_pgo_profiles` is false in DEPS and in `.gclient`).
- NaCl: no `enable_nacl` declaration exists in the files read (`build/config/BUILDCONFIG.gn` and the others in this table). NaCl args are gone at 159; none are set.
- Widevine: `enable_widevine` exists and can be enabled in Chromium, but the DRM module is not open source ("You may not use, modify, sell, or otherwise distribute the Software without a separate license agreement with Google", `third_party/widevine/LICENSE` at the tag), and a self-built browser has no Widevine host verification. It is left at the default (false). Netflix-style DRM video will not play. This is an owner decision.
- `mini_installer` is not blocked by non-official or by `fast_archive_compression`: `chrome/installer/mini_installer/BUILD.gn` sets `fast_archive_compression = !is_official_build || is_component_build`, which only makes the installer larger (faster compression).
- Missing-API-keys infobar: it is code, not a GN toggle. `chrome/browser/ui/startup/infobar_utils.cc` shows `GoogleApiKeysInfoBarDelegate` when `!google_apis::HasAPIKeyConfigured()`. `ApiKeyCache::HasAPIKeyConfigured()` (`google_apis/api_key_cache.cc`) is `api_key_ != DefaultApiKeys::kUnsetApiToken`. The build-time define `GOOGLE_API_KEY` comes from the GN arg `google_api_key` (`google_apis/BUILD.gn`). Setting `google_api_key` to any non-empty string hides the infobar, which is what `ci/args.gn` does (a placeholder, not a real key; Google services stay unusable). Alternatives: set the `GOOGLE_API_KEY` env var at runtime, or patch out the call in `infobar_utils.cc` (a branding-script job).

## 3. `ci/args.gn`
See the file itself; it is quoted in the hand-over report and in the README. Deviation from the brief: it also sets `use_thin_lto = false` and `google_api_key`, and leaves `enable_widevine` at its default.

## 4. Disk and time budget (estimates, to be replaced by the first check run)
| Item | Estimate |
| --- | --- |
| `D:\d\src` after sync and hooks, `.git` removed | 25 to 30 GB |
| `D:\d\src\out\Delta` after a full build | 15 to 25 GB |
| `src.tar.gz` (PAX TAR + gzip level 1) | Measure on the first run |
| `out.zip` | 6 to 10 GB |
| Peak on C: (src + out + archive if D: is too small) | Re-estimate after measuring `src.tar.gz`; previous ZIP estimate was about 75 GB |
| Artifact storage per full run | `delta-src` size to measure + up to 5 `delta-out-n` of 6 to 10 GB each + installer |

| Phase | Estimate on 4 vCPU |
| --- | --- |
| prepare incl. SDK install | 10 to 15 min |
| `gclient sync` | 40 to 70 min |
| `gclient runhooks` | 15 to 25 min |
| commit, .git removal, `gn gen` | 10 to 15 min |
| pack and upload `delta-src` | 20 to 35 min |
| restore at the start of a later stage (download, unpack, gn gen) | 25 to 40 min |
| pack and upload `out` at the end of a stage | 15 to 30 min |
| full compile, non-official, no symbols, `-j 4` | 8 to 14 h of ninja, i.e. 3 to 5 stages |

Stage timeline with the defaults: ninja deadline 280 min after job start, up to 10 min for the stop, then pack and upload, all inside the 355 min job limit (about 60 min of slack).

Public-repo artifact storage is not clearly documented (the ungoogled reference passes 15.6 GB artifacts). The first run tells whether it is accepted.

## 5. Disk clean-up (only when C: has less than 40 GB free)
Deleted in this order until enough is free; none of these is used by a Chromium build:
- `C:\Android`, `C:\Program Files\Android`, `C:\Program Files (x86)\Android`: Android SDK/NDK, the biggest single item.
- `C:\Program Files\PostgreSQL`, `C:\Program Files\MongoDB`, `C:\Program Files\Microsoft SQL Server`: database servers.
- `C:\Strawberry`, `C:\Julia`, `C:\Rtools44`, `C:\Rtools45`: Perl, Julia and R toolchains.
- `C:\hostedtoolcache\windows\{Java_*_jdk, go, Ruby, PyPy}`: unused language caches. The `Python` cache is kept (setup-python), and so are Node and the .NET SDKs the runner agent may use.
Python, git, 7-Zip, VS, the Windows SDKs and PowerShell are never touched.

## 6. What the check run must confirm
Tick these off from the logs and summary of the first `mode=check` run.

Runner and tools
- [ ] `windows-2025` image reports VS 18.x and `vs2026_install` points at it (prepare, "Visual Studio" group). ATL/MFC reported true.
- [ ] SDK 10.0.28000.0 and `Debuggers\x64\dbghelp.dll` exist after the install step (`winsdksetup.exe` exit code 0, install time).
- [ ] 7-Zip found; its version is printed.
- [ ] `D:` free space and the chosen archive dir; C: free space before and after clean-up; whether the clean-up ran.
- [ ] Defender: realtime disabled and exclusions added, or the warning text.
- [ ] `gclient --version` bootstrap succeeds, and `python3 --version` resolves to depot_tools python (not setup-python).
- [ ] The `JOB_START` clock and job time budget look right (the "stage ... deadline in N min" log line).

Source and branding
- [ ] `gclient sync --nohooks --no-history` works with our own `git init` checkout of `src` and `managed False` (nothing tries to re-clone or reset `src`). Time and size of the tree are recorded.
- [ ] `git add -A` adds only the branding changes (the DEPS directories are ignored). Number of changed files in `delta-changed-files.txt`; the patch size.
- [ ] `gclient runhooks` finishes (clang, rust, node, lastchange) and its time.
- [ ] Deleting `.git` directories is quick and `gn gen` succeeds without any `.git`.
- [ ] `gn gen` finds `python3` (depot_tools) for `exec_script`, VS 2026 and SDK 10.0.28000.0; no "unused argument" warnings for `ci/args.gn` (especially `use_siso`, `use_thin_lto`, `google_api_key`).

Check build
- [ ] `ninja -t query` accepts the check targets: how many files were kept and how many skipped (png and ico inputs may be unknown before the first build, so branding icons may not be compiled by check mode).
- [ ] The "unknown target" message matches the regex in `check_targets.py` (rounds counted).
- [ ] The `chrome_elf` and file targets compile with the VS/SDK toolchain. Time for them at `-j 4`.
- [ ] A real compile edge speed (edges per minute at `-j 4`), to refine the estimate of the number of stages.

Round trip
- [ ] Size and timings of `src.tar.gz` and `out.zip` and their upload and download.
- [ ] Artifact storage accepted at that size on a public repo; no per-file size error.
- [ ] 7z list-file packing of `src` (names starting with `.` such as `.gn`, `.clang-format`) works; `out` archive contains `.ninja_log` and `.ninja_deps`.
- [ ] `check-restore`: `ninja -n` says "no work to do" (the `-d explain` output is empty); source extraction recreates the formerly failing `.bin` symlink entries.
- [ ] `${{ env.DELTA_ARCH }}` is visible in the `with:` paths of the download steps (composite and top-level).

Not exercised by check mode (first build run must watch)
- [ ] CTRL_BREAK on a real ninja: the log prints "ninja: build stopped: interrupted by user", `.ninja_log` is intact and the next stage resumes (the AttachConsole fallback in `build_stage.py` matters if the runner step has no console).
- [ ] `delta-out-<n>` round trip with a mid-build tree (partial outputs, `.ninja_deps` appended).
- [ ] `mini_installer` builds in a non-official, non-branded configuration, and its size.
- [ ] `release` job: `gh release create` works with `contents: write`, notes text renders without leading spaces.
- [ ] Stage-to-stage `gn gen` does not dirty the build (a stage whose first lines are a mass rebuild means python or toolchain paths differ between runner images).

## 7. Local test of `ci/build_stage.py`
Run on the development PC with a fake ninja (a python script that prints `[n/100000] CXX ...` once a second and handles CTRL_BREAK like ninja: prints "ninja: build stopped: interrupted by user." and exits 1). `--stage-minutes 1` and `JOB_START` = now:

```
python -I ci/build_stage.py --stage 9 --stage-minutes 1 --job-start <now> --grace 30 -- python -I fake_ninja.py long
...
[59/100000] CXX obj/file59.o
[build_stage] deadline reached: sending CTRL_BREAK so ninja stops cleanly
ninja: build stopped: interrupted by user.
[build_stage] ninja exited with code 1 after 1.0 min; last progress 59/100000; stopped_by_deadline=True killed=False
exit code 0
GITHUB_OUTPUT:        finished=false
GITHUB_STEP_SUMMARY:  ### Build stage 9 / - result: stopped at the deadline / - last progress: 59/100000
```

Other cases tried the same way:
- Command that completes (5 edges): exit 0, `finished=true`.
- Command that prints `FAILED: obj/b.o` and exits 1: exit 1, `finished=false`, an `::error` annotation and the failing block repeated in a group.
- Command that ignores CTRL_BREAK, `--grace 8`: `taskkill /T /F` after 8 s, exit 0, `finished=false`, process gone.

The AttachConsole fallback was not triggered locally (the direct call worked), so it is untested.

## 8. Reference
Pattern taken from ungoogled-software/ungoogled-chromium-windows: `.github/workflows/reusable-build.yml` (chained jobs), `.github/actions/prepare/action.yml` (SDK install) and `.github/actions/stage` (7z zip with `-mtc=on`, upload-artifact with compression 0) and its `build.py` (CTRL_BREAK on timeout). Differences: plain ninja directly instead of their `build.py`, `src` archived once and not per stage, source and output archives are made by 7-Zip in scripts rather than in a Node action, source is a symlink-preserving PAX TAR, and `.git` is removed.
