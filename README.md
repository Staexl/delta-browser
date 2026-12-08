# Delta Browser

Delta is a rebranded build of Chromium for Windows x64. It is a normal everyday browser: Chrome Web Store extensions, VPN extensions and ad blockers work. New profiles come with uBlock Origin Lite (ad blocker) and Proton VPN (free VPN; sign in with a free Proton account) preinstalled; both can be removed. Three Delta tools are built in: Delta PDF (merge PDFs, reorder and delete pages, erase image areas), Delta Vault (a local, encrypted password manager) and the Δ button on the toolbar that opens them. Delta's name, icon and look are compiled in; everything else is upstream Chromium.

It is unofficial and built by this repository's GitHub Actions workflow. The installer is not code-signed (Windows SmartScreen will warn) and Delta does not auto-update.

The current base is Chromium **159.0.8154.59** (file `CHROMIUM_VERSION`).

## Building

All the heavy work happens on GitHub-hosted runners; nothing is compiled on your PC.

1. Open the **Actions** tab, choose **Build Delta**, click **Run workflow**.
2. Pick a mode:
   - `check` (default): a fast test of the pipeline. It syncs Chromium, applies the branding, compiles only what the branding touched plus `chrome_elf`, then restores the tree on a second fresh runner and checks that ninja sees nothing to rebuild. Run this first, and after every pipeline change.
   - `build`: the full browser build. It runs in stages of about 4.5 hours (each GitHub job is limited to 6 hours) and hands the build tree from one stage to the next as an artifact. Expect several stages and a day of wall-clock time.
3. Other inputs: `runner` (default `windows-2025`), `jobs` (ninja `-j`, default `4`), `stage_minutes` (default `280`), `then_build` (check mode only: start a `build` run automatically when the check passes).

Where the installer appears: when a `build` run finishes, the **Releases** page gets a new pre-release `v<version>-delta.<run number>` with `delta_installer_<version>_x64.exe` and `SHA256SUMS.txt`. Download the installer from there and verify it against the checksum.

If a job fails for a transient reason (network, runner hiccup), use **Re-run failed jobs** on the run page. The artifacts of earlier stages stay available within their retention (7 days for the source tree, 5 days for the build output), so the run continues from where it stopped.

## Bumping the Chromium version

1. Find the new stable version number (https://chromiumdash.appspot.com/fetch_releases?channel=Stable&platform=Windows&num=1).
2. Put it in `CHROMIUM_VERSION` (one line, for example `159.0.8154.59`).
3. Check that Chromium's Windows build doc and `build/vs_toolchain.py` at that tag still want the same Visual Studio and Windows SDK (`SDK_VERSION`), and that `ci/args.gn` still applies. `docs/CI.md` lists what was verified.
4. Run the workflow in `check` mode, then in `build` mode.

## Layout

- `.github/workflows/build.yml`: the workflow.
- `.github/actions/prepare`, `.github/actions/stage`: composite actions shared by the jobs.
- `ci/`: the scripts the workflow calls, and `ci/args.gn` (the GN arguments).
- `branding/`: the Delta branding script and its data. `apply_extensions.py` compiles the built-in apps in.
- `extensions/`: the built-in apps (the Δ hub, Delta PDF, Delta Vault). `keys.json` holds their fixed IDs.
- `docs/CI.md`: how the pipeline works, the research behind it, and the checklist for the first run.

## License

Chromium is BSD-licensed; its sources are fetched at build time and are not part of this repository. Delta PDF bundles pdf.js (Apache 2.0) and pdf-lib (MIT); their licenses are in `extensions/pdf/lib/`. The license for Delta's own scripts and branding in this repository has not been chosen yet; that is the owner's decision.
