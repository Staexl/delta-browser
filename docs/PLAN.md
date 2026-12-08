# Delta Browser: plan

**Status (2026-12-08):** the cloud route was approved and runs on GitHub Actions in the public repo `Staexl/delta-browser`; `docs/CI.md` describes the pipeline. The local route further down is kept as the fallback.
- **Check runs:** the first two failed on 2026-12-07. Zip could not store the links in the Chromium source, and then 7-Zip refused relative links when unpacking. Both are fixed (tar archive, `-snld20` on unpack), and the work folder moved to D: because C: was too small. Every check since has passed.
- **Full build 47925497335** started on 2026-12-07 at 21:40 UTC from commit d4634c1. It has the Delta branding, uBlock Origin Lite and Proton VPN preinstalled, and the built-in Delta PDF, Delta Vault and Delta hub. Its installer appears on the Releases page as a pre-release when it finishes.
- **Run 47900433800** (an earlier full build without the apps) never started. GitHub lists it as queued but refuses to cancel it, and it holds no jobs.
- **Next build:** Delta Vault's common-password check was added after build 47925497335 started, so it ships with the next build.

## Cloud build route (in use since 2026-12-07)
- **Claude cloud sessions:** they're Linux sandboxes, so they can't compile a Windows Chromium. Cross-compiling needs a packaged VS toolchain from a Windows PC, and Microsoft's license doesn't allow uploading it.
- **GitHub-hosted runners:** in a public repo, the standard Windows runners have 4 CPU, 16 GB RAM and 14 GB of guaranteed SSD. They're "free and unlimited on public repositories". Private repos get 2 CPU / 8 GB and metered minutes, which is too little.
  - Each job can run for 6 h, and a whole run for up to 35 days.
  - The cache is capped at 10 GB per repo, too small to keep a build tree.
  - The docs don't settle whether artifact storage in public repos counts against Free's 500 MB. ungoogled-chromium-windows passes 15.6 GB artifacts, so the first run should confirm it.
- **Runner images (2026-11):**
  - `windows-latest` and `windows-2025` have VS 2026 Enterprise 18.12. The VS2026 labels start deprecation in December 2026, and VS 2027 is out.
  - `windows-2022` has VS 2022 17.14. ungoogled uses it and builds 158 with it.
  - Only SDK 10.0.26100 is installed. Install 10.0.28000 plus the debuggers with `winsdksetup.exe /features OptionId.DesktopCPPx64 OptionId.WindowsDesktopDebuggers ... /q /norestart` (see ungoogled's `.github/actions/prepare/action.yml` for the download URL).
  - The runners' D: drive is ReFS from 2026-11-30. ungoogled builds on `C:\`.
- **Reference build (ungoogled-chromium-windows `reusable-build.yml`):**
  - 16 chained jobs, each with a 3.5 h ninja timeout.
  - On timeout, `build\src` is 7z-zipped (`-mx=3`) and passed on with upload-artifact (compression 0, 4-day retention).
  - Official build with PGO, `ninja -j 2`.
  - The x64 run for 158.0.8127.107 took 1 d 9 h 38 m: 7 full stages of about 4.5 h, then 1 h 38 m.
- **Delta's version:**
  - Source: depot_tools `gclient sync --no-history`, pinned to the 159 tag. On the CI machine, `git checkout -b delta` and apply `patches/`.
  - Build settings: a non-official release build with `symbol_level=0 blink_symbol_level=0 v8_symbol_level=0 dcheck_always_on=false proprietary_codecs=true ffmpeg_branding="Chrome"`. Build with 4 jobs.
  - The first job checks disk space, VS and the SDK, then does sync, patch and `gn gen` and fails fast if any of it breaks.
  - The final job publishes the installer (`mini_installer`) as a GitHub Release. The owner downloads only that.
- **Before the first push:**
  - The owner OKs the public repo.
  - The GitHub CLI token gets the `workflow` scope: the owner runs `gh auth refresh -h github.com -s workflow`. Today it only has gist, read:org and repo.
- **Patches without a local checkout:** fetch the files to change from the GitHub mirror at the tag, e.g. `https://raw.githubusercontent.com/chromium/chromium/159.0.8154.59/<path>`.

# Local build route (fallback)

## What we're building
Delta is a real Chromium fork in the Delta family, next to Delta Downloader and Delta Bank. It's a normal everyday browser: Chrome Web Store extensions, VPN extensions and ad blocking all work. Delta's name, icon and look are compiled in.

Delta's changes are commits on a git branch called `delta` in the Chromium checkout. They're also exported as a patch series into this repo. This repo stays small and can go on GitHub. The Chromium source never does.

In the owner's words: "i want to be as normal browser so i can vpn and add blocker". The owner chose this over an Electron shell, where store extensions wouldn't work, and said they can free disk space.

## Base version
Chromium **159.0.8154.59** is the newest Windows stable on chromiumdash (2026-12-02). Milestone 159 is branch 8154. Check again right before syncing:
https://chromiumdash.appspot.com/fetch_releases?channel=Stable&platform=Windows&num=1

## Requirements
Source: Chromium's Windows build doc, read 2026-12-06.

- **Disk:** at least 100 GB free on one NTFS drive, preferably an SSD. The path must have no spaces.
- **RAM:** 8 GB minimum, and more than 16 GB is "highly recommended". This PC has 15.2 GB, so build with fewer parallel jobs and keep the pagefile.
- **Visual Studio 2026 (18.0 or newer):** Community is fine. Install with
  `--add Microsoft.VisualStudio.Workload.NativeDesktop --add Microsoft.VisualStudio.Component.VC.ATLMFC --includeRecommended`
- **Windows 11 SDK 10.0.28000.2270**, plus **SDK Debugging Tools 10.0.26100.3323** or newer. The debugging tools are required because they read the large PDBs.
- **depot_tools:** it must come ahead of any Python on PATH. Set `DEPOT_TOOLS_WIN_TOOLCHAIN=0`, and possibly `vs2026_install=<VS path>`. Run gclient from cmd.exe. Turn off the App Installer aliases for python.exe and python3.exe.
- **Git settings:** Chromium wants `core.autocrlf false`, `core.filemode false`, `core.preloadindex true`, `core.fscache true`, `branch.autosetuprebase always` and `core.longpaths true`. Keep these out of the owner's global git config, since other repos depend on it. Put them in a separate file and point `GIT_CONFIG_GLOBAL` at it, but only inside the build shell.
- **Antivirus:** add a Defender exclusion for the checkout. This needs the owner's OK.
- **Time:** `fetch --no-history chromium` takes over an hour on a fast connection and many hours on a slow one. Keep the PC awake.

**This PC today:** Ryzen 9 7940HS (8 cores, 16 threads), 15.2 GB RAM, two NVMe SSDs. Free space: C: 42 GB, D: 39 GB, E: 28 GB, all NTFS. Visual Studio isn't installed. Git 2.55, Python 3.9 (user install) and Node 26 are.

## Ad blocking and VPN
- Chromium 151 (July 2026) deleted the last Manifest V2 code, and the Web Store removed MV2 extensions on 2026-08-31. So classic uBlock Origin can't run in a normal Chromium fork. Brave keeps it running only with its own code.
- Delta ships **uBlock Origin Lite** (MV3) preinstalled. A Brave-style ad blocker built into the browser is a later and much bigger project.
- VPN extensions use the proxy API, which works in any full Chromium build. VPN apps that cover the whole system work no matter which browser is used.
- Delta preinstalls **Proton VPN**'s free extension: no data cap, but it covers browser traffic only and needs a free Proton account. A VPN server of Delta's own was ruled out because free cloud servers can be taken back, and Tor because it is slow.
- Both are Web Store installs for new profiles (`branding/delta.json`), pinned to the toolbar once, and both can be removed.

## Built-in apps
- **Delta PDF** merges PDFs, reorders and deletes pages, and erases image areas. It bundles pdf.js and pdf-lib, and files never leave the device.
- **Delta Vault** is a local, encrypted password manager. Its key comes from PBKDF2-SHA256 with 600,000 iterations, and entries are encrypted with AES-256-GCM. A new master password needs 12 or more characters, no common words or patterns, and a strength of Good or better.
- **The Delta hub** is the Δ button on the toolbar. It opens the other two.
- They are rebuilt from the owner's earlier PDF and password-manager apps and live in `extensions/`. `branding/apply_extensions.py` compiles them into Chromium as component extensions.
- Their IDs come from fixed keys in `extensions/keys.json`. Never change those keys: Delta Vault's data is stored under its ID.

## Branding: where Delta changes Chromium
- **GN args:** set `branding_path_product` and `branding_path_component`, add a Delta strings `.grd`, and put the Delta icons in `chrome/app/theme/<delta>/`. Source: chromium embedder-dev post, January 2025.
- **Install settings:** `chrome/install_static/chromium_install_modes.{h,cc}` holds the product and company names, install folder, registry keys and AppUserModelID.
- **Exe details:** the BRANDING file controls the exe version info.
- **Look and defaults:** the default theme colours, the new tab page, and the preinstalled extensions (uBlock Origin Lite and Proton VPN).
- **Video codecs:** set `proprietary_codecs=true` and `ffmpeg_branding="Chrome"` so H.264/AAC video plays.

## Steps
1. The owner frees space: 100 GB or more on one drive. C: also keeps about 20 GB for Visual Studio.
2. Install VS 2026, the SDK and the Debugging Tools. This needs the owner's OK and a UAC prompt.
3. Set up depot_tools and a build-shell script. Sync 159.0.8154.59 with `--no-history`, pinned so only that version downloads.
4. Run `git checkout -b delta`, add the branding commits, and export them to `patches/` in this repo.
5. Run `gn gen out\Delta` for a release build without symbols, then `autoninja -C out\Delta chrome mini_installer`.
6. Test these:
   - "Delta" name and icon everywhere
   - Web Store installs
   - uBlock Origin Lite
   - a VPN extension
   - hand-off to Delta Downloader
7. Package the installer. With the owner's OK, put the patches and scripts in a GitHub repo.

## Staying patched
A browser you build yourself doesn't auto-update. For each Chromium stable security release:
1. Move the pin to the new tag.
2. Sync.
3. Rebase `delta`.
4. Rebuild.

A minor update is a partial rebuild. A new milestone is close to a full one.

## Sources
- https://chromium.googlesource.com/chromium/src/+/main/docs/windows_build_instructions.md
- https://chromiumdash.appspot.com/fetch_releases?channel=Stable&platform=Windows&num=5
- https://www.heise.de/en/news/uBlock-Origin-The-last-Chrome-workarounds-are-falling-11327471.html
- https://alternativeto.net/news/2026/9/google-has-removed-manifest-v2-extensions-from-chrome-web-store-including-ublock-origin/
- https://groups.google.com/a/chromium.org/g/embedder-dev/c/bBZDF4MOmng
- https://chromium.googlesource.com/chromium/src/+/lkgr/chrome/install_static/chromium_install_modes.h
