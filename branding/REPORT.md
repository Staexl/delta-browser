# Delta branding step: report

Tag: Chromium `159.0.8154.59`. Script: `branding/apply_branding.py` (reads `branding/delta.json`, artwork in `branding/icons/`).

```
python branding\apply_branding.py --src C:\d\src [--assets <dir>] [--config <json>] [--dry-run] [--dump-messages <json>]
```

Properties: idempotent (a second run prints `done: 0 file(s) changed`), prints every changed file, computes everything in memory and writes only at the end (a drift error leaves the tree untouched), exits 2 with `apply_branding: ERROR ... <what is missing>` on any missing file or anchor, never skips silently. Every edit is anchored on an exact string verified against the files at the tag. Text files are read and written as UTF-8 bytes, LF kept as is, no BOM; only the changed substrings differ. The script writes no `__pycache__` into the tree (`sys.dont_write_bytecode`). Python 3.9+ (Pillow is needed for the icon step only). `--dump-messages` is optional and was used to build the message table below.

## 1. What the script changes (file counts for a full tree)

| Step | Files | Notes |
|---|---|---|
| BRANDING | 1 | `chrome/app/theme/chromium/BRANDING` |
| C++ / GN | 2 C++, 0 GN | `chrome/install_static/chromium_install_modes.h`, `chrome/browser/extensions/preinstalled_extensions.cc` |
| Strings (English) | 4 | `chrome/app/chromium_strings.grd` (570 messages), `chrome/app/settings_chromium_strings.grdp` (121), `components/components_chromium_strings.grd` (20), `extensions/strings/extensions_chromium_strings.grdp` (5): 716 message bodies, 635 distinct old ids |
| Translations (.xtb) | up to 243 | 81 locales each of `chrome/app/resources/chromium_strings_*.xtb`, `components/strings/components_chromium_strings_*.xtb`, `extensions/strings/extensions_strings_*.xtb`; the list is read from each owner .grd's `<translations>` block |
| PNG | 23 | section 3 |
| SVG | 2 | `product_logo.svg`, `product_logo_animation.svg` |
| ICO | 3 | `chromium.ico`, `chromium_doc.ico`, `chromium_pdf.ico` |

Upper bound 278 files. For the pipeline's check mode: the two C++ files compile on their own (`preinstalled_extensions.cc^`; the install-modes header is included by `chrome_elf` and `install_static`), the .grd/.xtb files compile through grit.

### BRANDING diff

```diff
-COMPANY_FULLNAME=The Chromium Authors
-COMPANY_SHORTNAME=The Chromium Authors
-PRODUCT_FULLNAME=Chromium
-PRODUCT_SHORTNAME=Chromium
-PRODUCT_INSTALLER_FULLNAME=Chromium Installer
-PRODUCT_INSTALLER_SHORTNAME=Chromium Installer
-COPYRIGHT=Copyright @LASTCHANGE_YEAR@ The Chromium Authors. All rights reserved.
+COMPANY_FULLNAME=Delta
+COMPANY_SHORTNAME=Delta
+PRODUCT_FULLNAME=Delta Browser
+PRODUCT_SHORTNAME=Delta
+PRODUCT_INSTALLER_FULLNAME=Delta Browser Installer
+PRODUCT_INSTALLER_SHORTNAME=Delta Installer
+COPYRIGHT=Copyright @LASTCHANGE_YEAR@ The Chromium Authors and the Delta contributors. All rights reserved.
```
The `MAC_*` keys are untouched (Mac only). The script refuses to run if a key has a value that is neither the tag's value nor the new one.

### Install modes diff (`chrome/install_static/chromium_install_modes.h`)

```diff
-inline constexpr wchar_t kProductPathName[] = L"Chromium";
+inline constexpr wchar_t kProductPathName[] = L"Delta";
-        .base_app_name = L"Chromium",              // A distinct base_app_name.
-        .base_app_id = L"Chromium",                // A distinct base_app_id.
-        .browser_prog_id_prefix = L"ChromiumHTM",  // Browser ProgID prefix.
+        .base_app_name = L"Delta",              // A distinct base_app_name.
+        .base_app_id = L"Delta",                // A distinct base_app_id.
+        .browser_prog_id_prefix = L"DeltaHTM",  // Browser ProgID prefix.
-            L"Chromium HTML Document",  // Browser ProgID description.
+            L"Delta HTML Document",  // Browser ProgID description.
-        .pdf_prog_id_prefix = L"ChromiumPDF",  // PDF ProgID prefix.
+        .pdf_prog_id_prefix = L"DeltaPDF",  // PDF ProgID prefix.
-            L"Chromium PDF Document",  // PDF ProgID description.
+            L"Delta PDF Document",  // PDF ProgID description.
-            L"{7D2B3E1D-D096-4594-9D8F-A6667F12E0AC}",  // Active Setup
+            L"{3611518F-FB91-4E60-B130-397F5A737BA0}",  // Active Setup
-        .toast_activator_clsid = {0x635EFA6F, 0x08D6, 0x4EC9, {0xBD, 0x14, 0x8A, 0x0F, 0xDE, 0x97, 0x51, 0x59}},
+        .toast_activator_clsid = {0x931299BE, 0x4E6A, 0x46AA, {0x81, 0x11, 0xBA, 0x63, 0xC3, 0x80, 0xD5, 0x0F}},
```
(The toast block spans several lines in the file, laid out as upstream; shown joined here.) `kCompanyPathName` stays `L""`, so a per-user install is `%LOCALAPPDATA%\Delta\Application`, the profile `%LOCALAPPDATA%\Delta\User Data`, the registry `Software\Delta`. Unchanged on purpose: `kSafeBrowsingName "chromium"`, `direct_launch_url_scheme "chromium"` (a URL scheme token), `sandbox_sid_prefix`.

GUIDs (all in `delta.json`):
- Toast activator CLSID `{931299BE-4E6A-46AA-8111-BA63C380D50F}`: new, random. The old value `635EFA6F-...` occurs only in this header plus two files outside the `chrome` build (`chrome/install_static/install_util_unittest.cc`, `chrome/test/mini_installer/variable_expander.py`), so this single edit is consistent for the shipped binaries. The two test files still carry the old value (follow-up if those tests are ever run).
- Active Setup GUID `{3611518F-FB91-4E60-B130-397F5A737BA0}`: new, random. It is a plain string constant read through `install_static`, used by system-level installs only; changing it avoids colliding with a real Chromium install.
- Kept: elevator CLSID `D133B120-...`, elevator IID `BB19A0E5-...`, tracing-service CLSID `83F69367-...` and IID `E0B03E2D-...`. The elevator IID is hard-coded in `chrome/elevation_service/elevation_service_idl.idl` (line 198, `uuid(BB19A0E5-00C6-4966-94B2-5AFEC6FED93A)`, the typelib is generated from it by midl) and the other install-mode headers carry matching values, so changing them means IDL, install modes, midl output and unit tests moving together, which cannot be verified without a build. Per-user installs do not register the elevation or tracing services, so keeping them is harmless for v1. Consequence: a system-level (all users) Delta install would register the same COM classes as a system-level Chromium install and the two would conflict. Do not ship a system-level installer before these are changed.

### `preinstalled_extensions.cc` diff (uBlock Origin Lite)

```diff
   preinstalled_extensions_enabled_ =
       IsLocaleSupported() && profile_->GetPrefs()->GetString(
-                                 prefs::kPreinstalledExtensions) == "install";
+                                 prefs::kPreinstalledExtensions) != "noinstall";
@@
 #endif  // BUILDFLAG(GOOGLE_CHROME_BRANDING)

+  // Delta: extensions preinstalled for brand-new profiles in every build.
+  if (perform_new_installation_) {
+    AddExtension("ddkjiahejlhfcafbddmgiahcphecmpfh", prefs);  // uBlock Origin Lite
+  }
+
 #if BUILDFLAG(ENABLE_PLATFORM_APPS)
```

## 2. Strings

### Rules
- Scope: the four resource files above. In `generated_resources.grd` and `extensions_strings.grd` the product name occurs only in `<ex>`/`desc` text (checked), so they need no change. Other `*chromium_strings*` files at the tag are iOS only (`ios_*_chromium_strings.grd`) or Chrome OS (`locale_settings_chromiumos.grd`). `chrome/updater` has its own `branding.gni`/grd and is not part of the `chrome` + `mini_installer` targets. Other grds were not scanned.
- Only `<message>` bodies are edited. Message names, `desc`, `meaning`, all `<ph>` elements (including their `<ex>` examples) and comments are untouched; the script fails if any `<ph>` would change.
- `Chromium` becomes `Delta` except when followed by `OS` or ` OS` (Chromium OS, ChromiumOS), ` Authors`, ` open source project`, ` project` (also when a link `<ph>` pair sits in between, as in "the <a>Chromium</a> open source project"). chromium.org URLs are lower case and never match.
- One forced rewrite: `IDS_ABOUT_VERSION_COPYRIGHT` (Chromium branch only) becomes "Copyright {year} The Chromium Authors and the Delta contributors. All rights reserved." `IDS_ABOUT_VERSION_COMPANY_NAME` ("The Chromium Authors") is kept.
- grit ids come from grit itself: `tools/grit` is imported from `<src>/tools/grit`, the old and the new message text is parsed with `grit.grd_reader` and `clique.GetId()` is read for each message; the computation is repeated on the exact text that gets written and must agree.

### Translations (.xtb)
For every changed message the `.xtb` entry with the old id is re-keyed to the new id and the product name inside the translation is replaced by the same rule (markup between tags untouched). When that cannot be done safely the entry is removed, which makes that locale fall back to the English text (all three grds declare `<messages fallback_to_english="true">`, so this is a supported state, the same as for a new upstream string):
- the message keeps an upstream phrase ("Chromium Authors", "Chromium open source project"): 3 messages, `IDS_ABOUT_VERSION_COPYRIGHT`, `IDS_VERSION_UI_LICENSE`, `IDS_VERSION_UI_LICENSE_CHROMIUM` (the position of the kept name differs per language, so no mechanical edit is safe);
- the locale does not contain the Latin word "Chromium" (it says "Chrome" or "Google Chrome", transliterates it, or splits the word with an accelerator such as `Chr&omium`): the English "Delta" text is shown instead of a wrong name.

Locale suffixes (Finnish "Chromiumin" becomes "Deltain") are not repaired.

### Test results for the strings
8 real locales (ar de en-GB fi ja pt-BR ru zh-CN); the other 73 listed locales were empty stubs.
- 4699 translations re-keyed, 24 dropped (3 messages x 8 locales), 37 dropped for a locale-specific spelling, 0 duplicates.
- Independent check with grit (`grd_reader.Parse` of the new .grd, every translatable message id compared with the ids in the new .xtb):

| grd / locale | translated before | after | orphan .xtb ids before / after |
|---|---|---|---|
| chromium_strings.grd ar | 863/863 | 862 | 0 / 0 |
| chromium_strings.grd de | 863/863 | 859 | 0 / 0 |
| chromium_strings.grd ja | 863/863 | 840 | 0 / 0 |
| components_chromium_strings.grd ar, de, ja | 23/23 | 21 | 0 / 0 |
| extensions_strings.grd ar, de, ja | 132/132 | 132 | 0 / 0 |

"Before 863/863" shows the id function matches how the shipped translations are keyed; "after" shows only the intended fallbacks. Without the id rewrite all of these locales would have dropped to English. Remaining locales run through the same code at CI, which prints the same counters (`strings: N .xtb files touched; translations: ...`).
- Samples, `IDS_UNINSTALL_CHROME`, id `6510925080656968729` -> `8418406915416469174`: ar `إزالة Chromium` -> `إزالة Delta`, de `Chromium deinstallieren` -> `Delta deinstallieren`, ja `Chromium をアンインストール` -> `Delta をアンインストール`. Accelerator case `IDS_OPEN_IN_CHROME`: ja `Chromium で開く(&O)` -> `Delta で開く(&O)`; de has `In Chr&omium öffnen`, so it falls back to English "&Open in Delta".
- All changed .grd, .grdp, .xtb parse as XML; grit parses the three .grd files (with and without `_google_chrome`); outside message bodies the .grd/.grdp files are byte-identical to the originals (checked by blanking every message body and comparing).

### Changed English messages (name, old text, new text)
`{X}` stands for the `<ph name="X">` placeholder. "Translations": `re-keyed` = product name replaced and id rewritten (with the per-locale fallbacks above); `dropped` = English fallback in every locale.


### chrome/app/chromium_strings.grd (570 messages)

| Name | Old text | New text | Translations |
|---|---|---|---|
| IDS_PRODUCT_NAME | Chromium | Delta | re-keyed |
| IDS_SHORT_PRODUCT_NAME | Chromium | Delta | re-keyed |
| IDS_APP_MENU_YOUR_CHROME_HEADER | Your Chromium | Your Delta | re-keyed |
| IDS_PRODUCT_DESCRIPTION | Chromium is a web browser that runs webpages and applications with lightning speed. It's fast, stable, and easy to use. Browse the web more safely with malware and phishing protection built into Chromium. | Delta is a web browser that runs webpages and applications with lightning speed. It's fast, stable, and easy to use. Browse the web more safely with malware and phishing protection built into Delta. | re-keyed |
| IDS_WELCOME_TO_CHROME | Welcome to Chromium; new browser window opened | Welcome to Delta; new browser window opened | re-keyed |
| IDS_FIRST_RUN_DIALOG_WINDOW_TITLE | Welcome to Chromium | Welcome to Delta | re-keyed |
| IDS_TERMS_DIALOG_TITLE | Chromium Additional Terms of Service | Delta Additional Terms of Service | re-keyed |
| IDS_TERMS_DIALOG_ACCESSIBILITY_LABEL | Chromium Additional Terms of Service | Delta Additional Terms of Service | re-keyed |
| IDS_PRODUCT_LOGO_ENTERPRISE_ALT_TEXT | Chromium Enterprise logo | Delta Enterprise logo | re-keyed |
| IDS_TASK_MANAGER_TITLE | Task Manager - Chromium | Task Manager - Delta | re-keyed |
| IDS_SESSION_CRASHED_VIEW_UMA_OPTIN | Help make Chromium better by sending crash reports and {UMA_LINK} to Google | Help make Delta better by sending crash reports and {UMA_LINK} to Google | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_TOO_MANY_BOOKMARKS_BODY | You reached Chromium’s limit of {BOOKMARK_LIMIT} bookmarks, so some of your bookmarks haven’t been saved in your Google Account yet. New bookmarks can’t be saved in your account until you delete some. If you sign out now, unsaved bookmarks will be deleted. | You reached Delta’s limit of {BOOKMARK_LIMIT} bookmarks, so some of your bookmarks haven’t been saved in your Google Account yet. New bookmarks can’t be saved in your account until you delete some. If you sign out now, unsaved bookmarks will be deleted. | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_TOO_MANY_BOOKMARKS_BODY | You reached Chromium’s limit of {BOOKMARK_LIMIT} bookmarks, so some of your bookmarks haven’t been saved in your Google Account yet. New bookmarks can’t be saved in your account until you delete some. If you sign out now, unsaved bookmarks will be deleted. | You reached Delta’s limit of {BOOKMARK_LIMIT} bookmarks, so some of your bookmarks haven’t been saved in your Google Account yet. New bookmarks can’t be saved in your account until you delete some. If you sign out now, unsaved bookmarks will be deleted. | re-keyed |
| IDS_RESET_PROFILE_SETTINGS_EXPLANATION_IN_BULLET_POINTS | This action will: {LINE_BREAKS} • Reset your startup page, new tab page, search engine and pinned tabs {LINE_BREAK} • Disable extensions {LINE_BREAK} • Delete cookies and other temporary site data {LINE_BREAK} • Reset Chromium shortcuts {LINE_BREAKS} Bookmarks, history, and saved passwords won't be affected. | This action will: {LINE_BREAKS} • Reset your startup page, new tab page, search engine and pinned tabs {LINE_BREAK} • Disable extensions {LINE_BREAK} • Delete cookies and other temporary site data {LINE_BREAK} • Reset Delta shortcuts {LINE_BREAKS} Bookmarks, history, and saved passwords won't be affected. | re-keyed |
| IDS_BROWSER_WINDOW_TITLE_FORMAT | {PAGE_TITLE} - Chromium | {PAGE_TITLE} - Delta | re-keyed |
| IDS_BROWSER_WINDOW_TITLE_FORMAT | Chromium - {PAGE_TITLE} | Delta - {PAGE_TITLE} | re-keyed |
| IDS_CAPTIVE_PORTAL_BROWSER_WINDOW_TITLE_FORMAT | {PAGE_TITLE} - Network Sign-in - Chromium | {PAGE_TITLE} - Network Sign-in - Delta | re-keyed |
| IDS_CAPTIVE_PORTAL_BROWSER_WINDOW_TITLE_FORMAT | Chromium - Network Sign-in - {PAGE_TITLE} | Delta - Network Sign-in - {PAGE_TITLE} | re-keyed |
| IDS_ACCESSIBLE_BROWSER_WINDOW_TITLE_FORMAT | {PAGE_TITLE} - Chromium | {PAGE_TITLE} - Delta | re-keyed |
| IDS_ACCESSIBLE_BETA_BROWSER_WINDOW_TITLE_FORMAT | {PAGE_TITLE} - Chromium Beta | {PAGE_TITLE} - Delta Beta | re-keyed |
| IDS_ACCESSIBLE_DEV_BROWSER_WINDOW_TITLE_FORMAT | {PAGE_TITLE} - Chromium Dev | {PAGE_TITLE} - Delta Dev | re-keyed |
| IDS_ACCESSIBLE_CANARY_BROWSER_WINDOW_TITLE_FORMAT | {PAGE_TITLE} - Chromium Canary | {PAGE_TITLE} - Delta Canary | re-keyed |
| IDS_ABOUT_VERSION_COPYRIGHT | Copyright {YEAR} The Chromium Authors. All rights reserved. | Copyright {YEAR} The Chromium Authors and the Delta contributors. All rights reserved. | dropped |
| IDS_ABOUT_SAFETY_INFORMATION | Not used in Chromium. Placeholder to keep resource maps in sync. | Not used in Delta. Placeholder to keep resource maps in sync. | re-keyed |
| IDS_ABOUT_TERMS_OF_SERVICE | Not used in Chromium. Placeholder to keep resource maps in sync. | Not used in Delta. Placeholder to keep resource maps in sync. | re-keyed |
| IDS_MACOS_OBSOLETE | To get future Chromium updates, you'll need macOS 13 or later. This computer is using macOS 12. | To get future Delta updates, you'll need macOS 13 or later. This computer is using macOS 12. | re-keyed |
| IDS_WIN_XP_VISTA_OBSOLETE | Chromium may not function correctly because it is no longer supported on Windows XP or Windows Vista | Delta may not function correctly because it is no longer supported on Windows XP or Windows Vista | re-keyed |
| IDS_WIN_7_OBSOLETE | To get future Chromium updates, you'll need Windows 10 or later. This computer is using Windows 7. | To get future Delta updates, you'll need Windows 10 or later. This computer is using Windows 7. | re-keyed |
| IDS_WIN_8_OBSOLETE | To get future Chromium updates, you'll need Windows 10 or later. This computer is using Windows 8. | To get future Delta updates, you'll need Windows 10 or later. This computer is using Windows 8. | re-keyed |
| IDS_WIN_8_1_OBSOLETE | To get future Chromium updates, you'll need Windows 10 or later. This computer is using Windows 8.1. | To get future Delta updates, you'll need Windows 10 or later. This computer is using Windows 8.1. | re-keyed |
| IDS_WIN_10_PRE_1809_OBSOLETE | To get future Chromium updates, you'll need Windows 10 version 1809 or later. This computer is using an older version of Windows 10. | To get future Delta updates, you'll need Windows 10 version 1809 or later. This computer is using an older version of Windows 10. | re-keyed |
| IDS_LINUX_OBSOLETE | Chromium may not function correctly because it is no longer supported on this Linux distribution | Delta may not function correctly because it is no longer supported on this Linux distribution | re-keyed |
| IDS_ACCNAME_APP | Chromium | Delta | re-keyed |
| IDS_BROWSER_HUNGBROWSER_MESSAGE | Chromium is unresponsive. Relaunch now? | Delta is unresponsive. Relaunch now? | re-keyed |
| IDS_COULDNT_STARTUP_PROFILE_ERROR | Cannot start Chromium because something went wrong when opening your profile. Try to restart Chromium. | Cannot start Delta because something went wrong when opening your profile. Try to restart Delta. | re-keyed |
| IDS_BROWSER_SHARING_ERROR_DIALOG_TEXT_DEVICE_NOT_FOUND | Make sure you are signed in to Chromium on your {TARGET_DEVICE_NAME} and then try sending again. | Make sure you are signed in to Delta on your {TARGET_DEVICE_NAME} and then try sending again. | re-keyed |
| IDS_UNINSTALL_CLOSE_APP | Please close all Chromium windows and try again. | Please close all Delta windows and try again. | re-keyed |
| IDS_UNINSTALL_VERIFY | Are you sure you want to uninstall Chromium? | Are you sure you want to uninstall Delta? | re-keyed |
| IDS_UNINSTALL_CHROME | Uninstall Chromium | Uninstall Delta | re-keyed |
| IDS_FR_CUSTOMIZE_DEFAULT_BROWSER | Make Chromium the default browser | Make Delta the default browser | re-keyed |
| IDS_DEFAULT_BROWSER_CHANGED_MESSAGE | Chromium is no longer your default browser. Make Chromium the default browser? | Delta is no longer your default browser. Make Delta the default browser? | re-keyed |
| IDS_DEFAULT_BROWSER_VISUAL_GUIDED_SETTER_PAGE_TITLE | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_DEFAULT_BROWSER_VISUAL_GUIDED_SETTER_HEADER_TITLE | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_DEFAULT_BROWSER_VISUAL_GUIDED_SETTER_CONTENT_TITLE | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_DEFAULT_BROWSER_VISUAL_GUIDED_SETTER_CONTENT_DESCRIPTION | Keep your passwords, bookmarks, and history perfectly synced across devices by setting Chromium as your default browser. | Keep your passwords, bookmarks, and history perfectly synced across devices by setting Delta as your default browser. | re-keyed |
| IDS_DEFAULT_BROWSER_VISUAL_GUIDED_SETTER_INSTRUCTION_STEP_2 | Click {BEGIN_BOLD}Yes{END_BOLD} in the Windows notification to pin Chromium to your taskbar for quick access. | Click {BEGIN_BOLD}Yes{END_BOLD} in the Windows notification to pin Delta to your taskbar for quick access. | re-keyed |
| IDS_STATUS_TRAY_KEEP_CHROME_RUNNING_IN_BACKGROUND | Let Chromium Run in the Background | Let Delta Run in the Background | re-keyed |
| IDS_STATUS_TRAY_KEEP_CHROME_RUNNING_IN_BACKGROUND | Let Chromium run in the background | Let Delta run in the background | re-keyed |
| IDS_STATUS_TRAY_KEEP_CHROME_RUNNING_IN_BACKGROUND_SETTING | Disable Chromium Running in Background for Apps | Disable Delta Running in Background for Apps | re-keyed |
| IDS_STATUS_TRAY_KEEP_CHROME_RUNNING_IN_BACKGROUND_SETTING | Disable Chromium running in background for apps | Disable Delta running in background for apps | re-keyed |
| IDS_CANT_WRITE_USER_DIRECTORY_SUMMARY | Chromium cannot read and write to its data directory: {USER_DATA_DIRECTORY} | Delta cannot read and write to its data directory: {USER_DATA_DIRECTORY} | re-keyed |
| IDS_PROFILE_TOO_NEW_ERROR | Your profile can not be used because it is from a newer version of Chromium. Some features may be unavailable. Please specify a different profile directory or use a newer version of Chromium. | Your profile can not be used because it is from a newer version of Delta. Some features may be unavailable. Please specify a different profile directory or use a newer version of Delta. | re-keyed |
| IDS_PREFERENCES_CORRUPT_ERROR | Your preferences file is corrupt or invalid. Chromium is unable to recover your settings. | Your preferences file is corrupt or invalid. Delta is unable to recover your settings. | re-keyed |
| IDS_DESKTOP_SHORTCUT_COMMENT | Open {URL} in a new tab in Chromium. | Open {URL} in a new tab in Delta. | re-keyed |
| IDS_PASSWORD_MANAGER_ONBOARDING_DETAILS_C | Chromium lets you know if your passwords are ever compromised | Delta lets you know if your passwords are ever compromised | re-keyed |
| IDS_PASSWORD_MANAGER_TITLE_BRAND | Chromium | Delta | re-keyed |
| IDS_PASSWORDS_AUTHENTICATION_PROMPT_PREFIX | Chromium is trying to {AUTHENTICATION_PURPOSE} | Delta is trying to {AUTHENTICATION_PURPOSE} | re-keyed |
| IDS_PASSWORDS_PAGE_AUTHENTICATION_PROMPT | Chromium is trying to show passwords. Type your Windows password to allow this. | Delta is trying to show passwords. Type your Windows password to allow this. | re-keyed |
| IDS_PASSWORDS_PAGE_COPY_AUTHENTICATION_PROMPT | Chromium is trying to copy passwords. Type your Windows password to allow this. | Delta is trying to copy passwords. Type your Windows password to allow this. | re-keyed |
| IDS_PASSWORDS_PAGE_EDIT_AUTHENTICATION_PROMPT | Chromium is trying to edit passwords. Type your Windows password to allow this. | Delta is trying to edit passwords. Type your Windows password to allow this. | re-keyed |
| IDS_PASSWORDS_PAGE_EXPORT_AUTHENTICATION_PROMPT | Chromium wants to export your passwords. Type your Windows password to allow this. | Delta wants to export your passwords. Type your Windows password to allow this. | re-keyed |
| IDS_PASSWORDS_PAGE_DELETE_ALL_DATA_AUTHENTICATION_PROMPT | Chromium wants to delete your Password Manager data. Type your Windows password to allow this. | Delta wants to delete your Password Manager data. Type your Windows password to allow this. | re-keyed |
| IDS_PASSWORDS_PAGE_IMPORT_AUTHENTICATION_PROMPT | Chromium is trying to replace existing passwords. Type your Windows password to allow this. | Delta is trying to replace existing passwords. Type your Windows password to allow this. | re-keyed |
| IDS_INSTALL_HIGHER_VERSION | This computer already has a more recent version of Chromium. If the software is not working, please uninstall Chromium and try again. | This computer already has a more recent version of Delta. If the software is not working, please uninstall Delta and try again. | re-keyed |
| IDS_INSTALL_FAILED | Installation failed due to unspecified error. If Chromium is currently running, please close it and try again. | Installation failed due to unspecified error. If Delta is currently running, please close it and try again. | re-keyed |
| IDS_SAME_VERSION_REPAIR_FAILED | Can not install the same Chromium version that is currently running. Please close Chromium and try again. | Can not install the same Delta version that is currently running. Please close Delta and try again. | re-keyed |
| IDS_INSTALL_OS_NOT_SUPPORTED | Chromium requires Windows 10 version 1809 or higher. | Delta requires Windows 10 version 1809 or higher. | re-keyed |
| IDS_INSTALL_OS_ERROR | An operating system error occurred during installation. Please download Chromium again. | An operating system error occurred during installation. Please download Delta again. | re-keyed |
| IDS_INSTALL_SINGLETON_ACQUISITION_FAILED | Another operation on Chromium is in progress. Please try again later. | Another operation on Delta is in progress. Please try again later. | re-keyed |
| IDS_INSTALL_UNCOMPRESSION_FAILED | The installer failed to uncompress archive. Please download Chromium again. | The installer failed to uncompress archive. Please download Delta again. | re-keyed |
| IDS_INSTALL_INVALID_ARCHIVE | The installer archive is corrupted or invalid. Please download Chromium again. | The installer archive is corrupted or invalid. Please download Delta again. | re-keyed |
| IDS_INSTALL_EXISTING_VERSION_LAUNCHED | Chromium is already installed for all users on your computer. | Delta is already installed for all users on your computer. | re-keyed |
| IDS_PASSWORD_MANAGER_IMPORT_DIALOG_TITLE | Import Passwords To Chromium | Import Passwords To Delta | re-keyed |
| IDS_PASSWORD_MANAGER_EXPORT_DIALOG_TITLE | Export Passwords From Chromium | Export Passwords From Delta | re-keyed |
| IDS_PIN_INFOBAR_TEXT | Pin Chromium to your taskbar to get to it quickly anytime | Pin Delta to your taskbar to get to it quickly anytime | re-keyed |
| IDS_PIN_INFOBAR_BUTTON | Pin Chromium | Pin Delta | re-keyed |
| IDS_PIN_INFOBAR_DOCK_TEXT | Keep Chromium in your Dock to get to it quickly anytime | Keep Delta in your Dock to get to it quickly anytime | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_MESSAGE_1 | Open Chromium with one click. Pin it for faster access. | Open Delta with one click. Pin it for faster access. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_MESSAGE_2 | Launch the web faster. Pin Chromium to your taskbar. | Launch the web faster. Pin Delta to your taskbar. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_MESSAGE_3 | Keep Chromium within reach anytime you browse. | Keep Delta within reach anytime you browse. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_BUTTON_3 | Pin Chromium Now | Pin Delta Now | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_MESSAGE_4 | Optimize your workflow. Add Chromium to your taskbar. | Optimize your workflow. Add Delta to your taskbar. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_MESSAGE_6 | Simplify your startup. Pin Chromium to your taskbar. | Simplify your startup. Pin Delta to your taskbar. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_BUTTON_8 | Pin Chromium | Pin Delta | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_MESSAGE_9 | For a better desktop experience, pin Chromium to your taskbar. | For a better desktop experience, pin Delta to your taskbar. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_MESSAGE_10 | Start browsing instantly. Pin Chromium to your taskbar. | Start browsing instantly. Pin Delta to your taskbar. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_BUTTON_10 | Pin Chromium | Pin Delta | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_DOCK_MESSAGE_1 | Open Chromium with one click. Keep it in your Dock for faster access. | Open Delta with one click. Keep it in your Dock for faster access. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_DOCK_MESSAGE_2 | Launch the web faster. Keep Chromium in your Dock. | Launch the web faster. Keep Delta in your Dock. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_DOCK_MESSAGE_3 | Keep Chromium within reach anytime you browse. | Keep Delta within reach anytime you browse. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_DOCK_MESSAGE_4 | Optimize your workflow. Add Chromium to your Dock. | Optimize your workflow. Add Delta to your Dock. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_DOCK_MESSAGE_6 | Simplify your startup. Keep Chromium in your Dock. | Simplify your startup. Keep Delta in your Dock. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_DOCK_MESSAGE_9 | For a better desktop experience, keep Chromium in your Dock. | For a better desktop experience, keep Delta in your Dock. | re-keyed |
| IDS_PIN_INFOBAR_EXPERIMENTAL_DOCK_MESSAGE_10 | Start browsing instantly. Keep Chromium in your Dock. | Start browsing instantly. Keep Delta in your Dock. | re-keyed |
| IDS_DEFAULT_BROWSER_INFOBAR_TEXT | Chromium isn't your default browser | Delta isn't your default browser | re-keyed |
| IDS_DEFAULT_BROWSER_PIN_INFOBAR_TEXT | Set Chromium as your default browser and pin it to your taskbar | Set Delta as your default browser and pin it to your taskbar | re-keyed |
| IDS_DEFAULT_BROWSER_MODAL_TITLE_WITH_SETTINGS_ILLUSTRATION | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_DEFAULT_BROWSER_MODAL_BODY_WITH_SETTINGS_ILLUSTRATION | Keep your passwords, bookmarks, and history perfectly synced across devices. Easily access the features you know and love by updating your default browser to Chromium. | Keep your passwords, bookmarks, and history perfectly synced across devices. Easily access the features you know and love by updating your default browser to Delta. | re-keyed |
| IDS_DEFAULT_BROWSER_MODAL_BODY_WITH_SETTINGS_ILLUSTRATION_UNPINNED | Keep your passwords, bookmarks, and history perfectly synced across devices. Easily access the features you know and love by updating your default browser to Chromium. Chromium will be pinned to your taskbar for quick access. | Keep your passwords, bookmarks, and history perfectly synced across devices. Easily access the features you know and love by updating your default browser to Delta. Delta will be pinned to your taskbar for quick access. | re-keyed |
| IDS_DEFAULT_BROWSER_MODAL_TITLE_WITHOUT_SETTINGS_ILLUSTRATION | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_DEFAULT_BROWSER_MODAL_BODY_WITHOUT_SETTINGS_ILLUSTRATION | Keep your passwords, bookmarks, and history perfectly synced across devices. Easily access the features you know and love by updating your default browser to Chromium. | Keep your passwords, bookmarks, and history perfectly synced across devices. Easily access the features you know and love by updating your default browser to Delta. | re-keyed |
| IDS_DEFAULT_BROWSER_MODAL_BODY_WITHOUT_SETTINGS_ILLUSTRATION_UNPINNED | Keep your passwords, bookmarks, and history perfectly synced across devices. Easily access the features you know and love by updating your default browser to Chromium. Chromium will be pinned to your taskbar for quick access. | Keep your passwords, bookmarks, and history perfectly synced across devices. Easily access the features you know and love by updating your default browser to Delta. Delta will be pinned to your taskbar for quick access. | re-keyed |
| IDS_DEFAULT_BROWSER_BUBBLE_DIALOG_TITLE | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_DEFAULT_BROWSER_BUBBLE_DIALOG_BODY | Get easy access to the features you know, love, and trust by setting Chromium as your default browser. | Get easy access to the features you know, love, and trust by setting Delta as your default browser. | re-keyed |
| IDS_DEFAULT_BROWSER_SUCCESS_TOAST_BODY | Chromium is now your default browser | Delta is now your default browser | re-keyed |
| IDS_DEFAULT_BROWSER_BUBBLE_DIALOG_STEPS_PINNED_COMBINED | 1. Click {BUTTON_LABEL} below&#xA;2. Click {BUTTON_2} in your Windows settings&#xA;3. Click {BUTTON_3} in the Windows notification to pin Chromium to your taskbar for quick access | 1. Click {BUTTON_LABEL} below&#xA;2. Click {BUTTON_2} in your Windows settings&#xA;3. Click {BUTTON_3} in the Windows notification to pin Delta to your taskbar for quick access | re-keyed |
| IDS_PDF_INFOBAR_TEXT | Set Chromium as your default PDF viewer | Set Delta as your default PDF viewer | re-keyed |
| IDS_PDF_GLIC_SUMMARIZE_IPH_TEXT | Get a quick overview of this document and ask questions with Gemini in Chromium | Get a quick overview of this document and ask questions with Gemini in Delta | re-keyed |
| IDS_PDF_GLIC_SUMMARIZE_IPH_TEXT_NEW | Share this document with Gemini in Chromium to get a quick overview and ask follow-up questions | Share this document with Gemini in Delta to get a quick overview and ask follow-up questions | re-keyed |
| IDS_PDF_GLIC_SUMMARIZE_IPH_TEXT_NEW_SCREENREADER | Click the Summarize button to share this document with Gemini in Chromium to get a quick overview and ask follow-up questions | Click the Summarize button to share this document with Gemini in Delta to get a quick overview and ask follow-up questions | re-keyed |
| IDS_DOWNLOAD_BUBBLE_SUBPAGE_SUMMARY_UNKNOWN_SOURCE | Extensions, apps, and themes from unknown sources can harm your device. Chromium recommends only installing them from the {IDS_EXTENSION_WEB_STORE_TITLE} | Extensions, apps, and themes from unknown sources can harm your device. Delta recommends only installing them from the {IDS_EXTENSION_WEB_STORE_TITLE} | re-keyed |
| IDS_DOWNLOAD_BUBBLE_SUBPAGE_SUMMARY_WARNING_BLOCKED_LEARN_MORE_LINK | Learn why Chromium blocks some downloads | Learn why Delta blocks some downloads | re-keyed |
| IDS_DOWNLOAD_BUBBLE_SUBPAGE_SUMMARY_DEEP_SCANNING_PROMPT_LOCAL_DECRYPTION | This file may be dangerous{LINE_BREAK}Chromium can check this download for you if you provide the password. Info about the file gets sent to Google Safe Browsing, but the file content and password stay on your device. | This file may be dangerous{LINE_BREAK}Delta can check this download for you if you provide the password. Info about the file gets sent to Google Safe Browsing, but the file content and password stay on your device. | re-keyed |
| IDS_DOWNLOAD_STATUS_CRX_INSTALL_RUNNING | Adding to Chromium... | Adding to Delta... | re-keyed |
| IDS_PROMPT_DOWNLOAD_CHANGES_SETTINGS | {FILE_NAME} may be dangerous, so Chromium has blocked it. | {FILE_NAME} may be dangerous, so Delta has blocked it. | re-keyed |
| IDS_PROMPT_MALICIOUS_DOWNLOAD_URL | This file is dangerous, so Chromium has blocked it. | This file is dangerous, so Delta has blocked it. | re-keyed |
| IDS_PROMPT_MALICIOUS_DOWNLOAD_CONTENT | {FILE_NAME} is dangerous, so Chromium has blocked it. | {FILE_NAME} is dangerous, so Delta has blocked it. | re-keyed |
| IDS_BLOCK_REASON_PROMPT_FOR_SCANNING | Chromium recommends scanning this file because it may be dangerous. | Delta recommends scanning this file because it may be dangerous. | re-keyed |
| IDS_BLOCK_DOWNLOAD_REASON_DANGEROUS_FILETYPE | Chromium blocked this download because the file type isn't commonly downloaded and it may be dangerous | Delta blocked this download because the file type isn't commonly downloaded and it may be dangerous | re-keyed |
| IDS_BLOCK_DOWNLOAD_REASON_DANGEROUS | Chromium blocked this download because the file is dangerous | Delta blocked this download because the file is dangerous | re-keyed |
| IDS_BLOCK_DOWNLOAD_REASON_DANGEROUS_COOKIE_THEFT | Chromium blocked this download because the file can harm your personal and social network accounts | Delta blocked this download because the file can harm your personal and social network accounts | re-keyed |
| IDS_BLOCK_DOWNLOAD_REASON_UNCOMMON | Chromium blocked this download because the file isn't commonly downloaded and it may be dangerous | Delta blocked this download because the file isn't commonly downloaded and it may be dangerous | re-keyed |
| IDS_BLOCK_DOWNLOAD_REASON_UNCOMMON_SUSPICIOUS_ARCHIVE | Chromium blocked this download because the archive file includes other files that may hide malware | Delta blocked this download because the archive file includes other files that may hide malware | re-keyed |
| IDS_BLOCK_DOWNLOAD_REASON_POTENTIALLY_UNWANTED | Chromium blocked this download because the file is deceptive and may make unexpected changes to your device | Delta blocked this download because the file is deceptive and may make unexpected changes to your device | re-keyed |
| IDS_BLOCK_DOWNLOAD_REASON_INSECURE | Chromium blocked this download because the site isn't using a secure connection and the file may have been tampered with | Delta blocked this download because the site isn't using a secure connection and the file may have been tampered with | re-keyed |
| IDS_BLOCK_DOWNLOAD_REASON_UNVERIFIED_NO_SAFE_BROWSING | Chromium blocked this download because you turned Safe Browsing off and the file can't be verified | Delta blocked this download because you turned Safe Browsing off and the file can't be verified | re-keyed |
| IDS_DOWNLOAD_WARNING_BYPASS_PROMPT_LEARN_MORE_LINK | Learn why Chromium blocks some files | Learn why Delta blocks some files | re-keyed |
| IDS_DOWNLOAD_WARNING_BYPASS_PROMPT_LEARN_MORE_LINK_ACCESSIBLE | Learn why Chromium blocks some files, opens in new tab | Learn why Delta blocks some files, opens in new tab | re-keyed |
| IDS_ABANDON_DOWNLOAD_DIALOG_BROWSER_MESSAGE | Exit Chromium anyway? | Exit Delta anyway? | re-keyed |
| IDS_ABANDON_DOWNLOAD_DIALOG_BROWSER_MESSAGE | Quit Chromium anyway? | Quit Delta anyway? | re-keyed |
| IDS_QUIT_WITH_APPS_TITLE | Chromium is in background mode. | Delta is in background mode. | re-keyed |
| IDS_MISSING_GOOGLE_API_KEYS | Google API keys are missing. Some functionality of Chromium will be disabled. | Google API keys are missing. Some functionality of Delta will be disabled. | re-keyed |
| IDS_EXTENSION_INSTALLED_HEADING | {EXTENSION_NAME} has been added to Chromium | {EXTENSION_NAME} has been added to Delta | re-keyed |
| IDS_EXTENSION_INSTALLED_MANAGE_INFO_IN_MAIN_MENU | Manage your extensions by clicking Extensions in the Chromium main menu. | Manage your extensions by clicking Extensions in the Delta main menu. | re-keyed |
| IDS_EXTENSION_UNINSTALL_PROMPT_REMOVE_DATA_CHECKBOX | Also delete data from Chromium ({URL}) | Also delete data from Delta ({URL}) | re-keyed |
| IDS_EXTENSION_ALERT_ITEM_BLOCKLISTED_MALWARE | Chromium found that "{EXTENSION_NAME}" contains malware | Delta found that "{EXTENSION_NAME}" contains malware | re-keyed |
| IDS_EXTENSIONS_ALERT_ITEM_BLOCKLISTED_MALWARE_TITLE | Chromium found that these items contain malware: | Delta found that these items contain malware: | re-keyed |
| IDS_EXTENSIONS_MV2_DEPRECATION_MESSAGE_DISABLED_SUBTITLE | Chromium recommends that you remove it. {BEGIN_LINK}Learn more about supported extensions{END_LINK} | Delta recommends that you remove it. {BEGIN_LINK}Learn more about supported extensions{END_LINK} | re-keyed |
| IDS_EXTENSIONS_MV2_DEPRECATION_PANEL_DISABLED_SUBTITLE | {NUM_EXTENSIONS, plural, =1 {Chromium recommends that you remove it. {BEGIN_LINK}Learn more about supported extensions{END_LINK}} other {Chromium recommends that you remove them. {BEGIN_LINK}Learn more about supported extensions{END_LINK}} } | {NUM_EXTENSIONS, plural, =1 {Delta recommends that you remove it. {BEGIN_LINK}Learn more about supported extensions{END_LINK}} other {Delta recommends that you remove them. {BEGIN_LINK}Learn more about supported extensions{END_LINK}} } | re-keyed |
| IDS_EXTENSIONS_MV2_DEPRECATION_PANEL_REMOVE_BUTTON_ACC_LABEL | Remove {EXTENSION_NAME} from Chromium | Remove {EXTENSION_NAME} from Delta | re-keyed |
| IDS_EXTENSIONS_MENU_ZERO_STATE_DESC | Extensions are add-ons that let you customize Chromium. From staying organized, to simplifying everyday tasks, extensions help you make Chromium your own. | Extensions are add-ons that let you customize Delta. From staying organized, to simplifying everyday tasks, extensions help you make Delta your own. | re-keyed |
| IDS_SAFETY_CHECK_EXTENSIONS_MALWARE | This extension contains malware and is unsafe. Remove it from Chromium so it can no longer see and change your data on sites you visit, including your personal info. | This extension contains malware and is unsafe. Remove it from Delta so it can no longer see and change your data on sites you visit, including your personal info. | re-keyed |
| IDS_SAFETY_CHECK_EXTENSIONS_POLICY_VIOLATION | This extension violates the Chrome Web Store policy, and might be unsafe. Remove it from Chromium so it can no longer see and change your data on sites you visit, including your personal info. | This extension violates the Chrome Web Store policy, and might be unsafe. Remove it from Delta so it can no longer see and change your data on sites you visit, including your personal info. | re-keyed |
| IDS_SAFETY_CHECK_EXTENSIONS_UNPUBLISHED | This extension was unpublished by its developer, and might be unsafe. Remove it from Chromium so it can no longer see and change your data on sites you visit, including your personal info. | This extension was unpublished by its developer, and might be unsafe. Remove it from Delta so it can no longer see and change your data on sites you visit, including your personal info. | re-keyed |
| IDS_EXTENSIONS_SAFETY_CHECK_PRIMARY_LABEL | Chromium recommends you review this extension | Delta recommends you review this extension | re-keyed |
| IDS_EXTENSIONS_SAFETY_CHECK_OFFSTORE | Chromium can't verify where this extension comes from, and it might be unsafe. Remove it from Chromium so it can no longer see and change your data on sites you visit, including personal info. | Delta can't verify where this extension comes from, and it might be unsafe. Remove it from Delta so it can no longer see and change your data on sites you visit, including personal info. | re-keyed |
| IDS_EXTENSIONS_SAFETY_CHECK_OFFSTORE_ON | On • Chromium can't verify where this extension comes from | On • Delta can't verify where this extension comes from | re-keyed |
| IDS_EXTENSIONS_SAFETY_CHECK_OFFSTORE_OFF | Off • Chromium can't verify where this extension comes from | Off • Delta can't verify where this extension comes from | re-keyed |
| IDS_EXTENSIONS_SAFETY_CHECK_NO_PRIVACY_PRACTICES | This extension hasn't published privacy practices, such as how it collects and uses data. Chromium recommends that you remove it. | This extension hasn't published privacy practices, such as how it collects and uses data. Delta recommends that you remove it. | re-keyed |
| IDS_EXTENSIONS_SC_DESCRIPTION | {NUM_EXTENSIONS, plural, =1 {Chromium recommends that you remove it} other {Chromium recommends that you remove them}} | {NUM_EXTENSIONS, plural, =1 {Delta recommends that you remove it} other {Delta recommends that you remove them}} | re-keyed |
| IDS_EXTENSIONS_ITEM_SHOW_ACCESS_REQUESTS_IN_TOOLBAR | Allow extension to show access requests in the Chromium toolbar | Allow extension to show access requests in the Delta toolbar | re-keyed |
| IDS_EXTENSIONS_INCOGNITO_WARNING | Warning: Chromium cannot prevent extensions from recording your browsing history. To disable this extension in Incognito mode, unselect this option. | Warning: Delta cannot prevent extensions from recording your browsing history. To disable this extension in Incognito mode, unselect this option. | re-keyed |
| IDS_EXTENSIONS_ISOLATED_MODE_WARNING | Warning: Chromium cannot prevent extensions from recording your browsing history. To disable this extension in Isolated mode, unselect this option. | Warning: Delta cannot prevent extensions from recording your browsing history. To disable this extension in Isolated mode, unselect this option. | re-keyed |
| IDS_EXTENSIONS_UNINSTALL | Remove from Chromium | Remove from Delta | re-keyed |
| IDS_EXTENSIONS_SHORTCUT_SCOPE_IN_CHROME | In Chromium | In Delta | re-keyed |
| IDS_PENDING_CHANGE_WARNING | Changes to this setting will be applied once Chromium restarts. | Changes to this setting will be applied once Delta restarts. | re-keyed |
| IDS_EXTENSIONS_MULTIPLE_UNSUPPORTED_DISABLED_BODY | To make Chromium safer, we disabled some extensions that aren't listed in the {IDS_EXTENSION_WEB_STORE_TITLE} and may have been added without your knowledge. | To make Delta safer, we disabled some extensions that aren't listed in the {IDS_EXTENSION_WEB_STORE_TITLE} and may have been added without your knowledge. | re-keyed |
| IDS_EXTENSIONS_SINGLE_UNSUPPORTED_DISABLED_BODY | To make Chromium safer, we disabled the following extension that isn't listed in the {IDS_EXTENSION_WEB_STORE_TITLE} and may have been added without your knowledge. | To make Delta safer, we disabled the following extension that isn't listed in the {IDS_EXTENSION_WEB_STORE_TITLE} and may have been added without your knowledge. | re-keyed |
| IDS_APPMENU_TOOLTIP | Customize and control Chromium | Customize and control Delta | re-keyed |
| IDS_APPMENU_TOOLTIP_UPDATE_AVAILABLE | Customize and control Chromium. Update is available. | Customize and control Delta. Update is available. | re-keyed |
| IDS_APPMENU_TOOLTIP_ALERT | Customize and control Chromium. Something needs your attention - click for details. | Customize and control Delta. Something needs your attention - click for details. | re-keyed |
| IDS_OPEN_IN_CHROME | &amp;Open in Chromium | &amp;Open in Delta | re-keyed |
| IDS_ABOUT | About &amp;Chromium | About &amp;Delta | re-keyed |
| IDS_RELAUNCH_TO_UPDATE | Relaunch to Update &amp;Chromium | Relaunch to Update &amp;Delta | re-keyed |
| IDS_ABOUT | About &amp;Chromium | About &amp;Delta | re-keyed |
| IDS_RELAUNCH_TO_UPDATE | Relaunch to update &amp;Chromium | Relaunch to update &amp;Delta | re-keyed |
| IDS_ABOUT | About &amp;Chromium | About &amp;Delta | re-keyed |
| IDS_APP_MENU_PRODUCT_NAME | Chromium | Delta | re-keyed |
| IDS_HELPER_NAME | Chromium Helper | Delta Helper | re-keyed |
| IDS_SHORT_HELPER_NAME | Chromium Helper | Delta Helper | re-keyed |
| IDS_CUSTOMIZE_CHROME | C&amp;ustomize your Chromium | C&amp;ustomize your Delta | re-keyed |
| IDS_OTHER_CHROME_PROFILES_TITLE | Other Chromium profiles | Other Delta profiles | re-keyed |
| IDS_MANAGE_CHROME_PROFILES | &amp;Manage Chromium profiles | &amp;Manage Delta profiles | re-keyed |
| IDS_CHROME_SIGNIN_TITLE | Chromium | Delta | re-keyed |
| IDS_PROFILES_DICE_SYNC_PROMO | Sync and personalize Chromium across your devices | Sync and personalize Delta across your devices | re-keyed |
| IDS_SYNC_WRONG_EMAIL | You were signed in to Chromium as {USER_EMAIL_ADDRESS}. Please use the same account to sign in again. | You were signed in to Delta as {USER_EMAIL_ADDRESS}. Please use the same account to sign in again. | re-keyed |
| IDS_SYNC_USED_PROFILE_ERROR | Someone previously signed in to Chromium on this computer as {ACCOUNT_EMAIL_LAST}. Please create a new Chromium user to keep your information separate. | Someone previously signed in to Delta on this computer as {ACCOUNT_EMAIL_LAST}. Please create a new Delta user to keep your information separate. | re-keyed |
| IDS_SESSION_RESTORE_TURN_OFF_RESTORE_FROM_SESSION | Continue where you left off: Chromium restored your tabs from your last session. You can turn this off in | Continue where you left off: Delta restored your tabs from your last session. You can turn this off in | re-keyed |
| IDS_SESSION_RESTORE_TURN_OFF_RESTORE_FROM_RESTART | Continue where you left off: Chromium restores your tabs every time you restart. To turn this off, go to | Continue where you left off: Delta restores your tabs every time you restart. To turn this off, go to | re-keyed |
| IDS_SESSION_RESTORE_TURN_ON | Continue where you left off: Chromium can restore your tabs every time you restart. To turn this on, go to | Continue where you left off: Delta can restore your tabs every time you restart. To turn this on, go to | re-keyed |
| IDS_ENTERPRISE_VALUE_PROPOSITION_PROFILE_REQUIRED_BY_ORG_TITLE | Your organization requires you to sign into Chromium | Your organization requires you to sign into Delta | re-keyed |
| IDS_AI_SIGNIN_PROMO_SUBTITLE | You can keep chatting with AI Mode without switching tabs. To get started, sign in to Chromium. You'll also get your passwords and more on all your devices. | You can keep chatting with AI Mode without switching tabs. To get started, sign in to Delta. You'll also get your passwords and more on all your devices. | re-keyed |
| IDS_AI_SIGNIN_PROMO_AVATAR_PILL_TEXT | Sign in to Chromium? | Sign in to Delta? | re-keyed |
| IDS_ENTERPRISE_SIGNIN_TITLE | Link your Chromium data to this account? | Link your Delta data to this account? | re-keyed |
| IDS_ENTERPRISE_SIGNIN_EXPLANATION_WITHOUT_PROFILE_CREATION | You are signing in with a managed account and giving its administrator control over your Chromium profile. Your Chromium data, such as your apps, bookmarks, history, passwords, and other settings will become permanently tied to {USER_NAME}. You will be able to delete this data via the Google Accounts Dashboard, but you will not be able to associate this data with another account. {LEARN_MORE} | You are signing in with a managed account and giving its administrator control over your Delta profile. Your Delta data, such as your apps, bookmarks, history, passwords, and other settings will become permanently tied to {USER_NAME}. You will be able to delete this data via the Google Accounts Dashboard, but you will not be able to associate this data with another account. {LEARN_MORE} | re-keyed |
| IDS_ENTERPRISE_SIGNIN_EXPLANATION_WITH_PROFILE_CREATION | You are signing in with a managed account and giving its administrator control over your Chromium profile. Your Chromium data, such as your apps, bookmarks, history, passwords, and other settings will become permanently tied to {USER_NAME}. You will be able to delete this data via the Google Accounts Dashboard, but you will not be able to associate this data with another account. You can optionally create a new profile to keep your existing Chromium data separate. {LEARN_MORE} | You are signing in with a managed account and giving its administrator control over your Delta profile. Your Delta data, such as your apps, bookmarks, history, passwords, and other settings will become permanently tied to {USER_NAME}. You will be able to delete this data via the Google Accounts Dashboard, but you will not be able to associate this data with another account. You can optionally create a new profile to keep your existing Delta data separate. {LEARN_MORE} | re-keyed |
| IDS_ENTERPRISE_VALUE_PROPOSITION_PROFILE_REQUIRED_BY_ORG_KNOWN_DOMAIN_TITLE | Your organization, {MANAGER}, requires you to sign into Chromium | Your organization, {MANAGER}, requires you to sign into Delta | re-keyed |
| IDS_ENTERPRISE_VALUE_PROPOSITION_PROFILE_SUGGESTED_TITLE | Sign in to Chromium? | Sign in to Delta? | re-keyed |
| IDS_MANAGEMENT_DIALOG_BROWSER_MANAGED | Your organization manages Chromium | Your organization manages Delta | re-keyed |
| IDS_MANAGEMENT_DIALOG_BROWSER_MANAGED_BY | {MANAGER} manages Chromium | {MANAGER} manages Delta | re-keyed |
| IDS_MANAGEMENT_DIALOG_BROWSER_MANAGED_BY_MULTIPLE_ORGANIZATIONS | Multiple organizations manage Chromium | Multiple organizations manage Delta | re-keyed |
| IDS_MANAGED_PROFILE_INTERSTITIAL_PRIMARY_PARAGRAPH | To continue, sign in to Chromium as {EMAIL}. This makes sure that you've got your organization's policies. | To continue, sign in to Delta as {EMAIL}. This makes sure that you've got your organization's policies. | re-keyed |
| IDS_EXTENSION_ASKS_IDENTITY_WHILE_SIGNED_IN_WEB_ONLY_TITLE | The extension "{EXTENSION_NAME}" wants you to sign in to Chromium | The extension "{EXTENSION_NAME}" wants you to sign in to Delta | re-keyed |
| IDS_EXTENSION_ASKS_IDENTITY_WHILE_SIGNED_IN_WEB_ONLY_BODY_PART_1 | To use this extension as {USER_EMAIL_ADDRESS}, sign in to Chromium. | To use this extension as {USER_EMAIL_ADDRESS}, sign in to Delta. | re-keyed |
| IDS_EXTENSION_ASKS_IDENTITY_WHILE_SIGNED_IN_WEB_ONLY_TITLE_FALLBACK | An extension wants you to sign in to Chromium | An extension wants you to sign in to Delta | re-keyed |
| IDS_ABOUT_BROWSER_SWITCH_DESCRIPTION_UNKNOWN_BROWSER | Your system administrator has configured Chromium to open an alternative browser to access {TARGET_URL_HOSTNAME}. | Your system administrator has configured Delta to open an alternative browser to access {TARGET_URL_HOSTNAME}. | re-keyed |
| IDS_ABOUT_BROWSER_SWITCH_DESCRIPTION_KNOWN_BROWSER | Your system administrator has configured Chromium to open {ALTERNATIVE_BROWSER_NAME} to access {TARGET_URL_HOSTNAME}. | Your system administrator has configured Delta to open {ALTERNATIVE_BROWSER_NAME} to access {TARGET_URL_HOSTNAME}. | re-keyed |
| IDS_NTP_CUSTOMIZE_TOOLBAR_CATEGORY_YOUR_CHROME | Your Chromium | Your Delta | re-keyed |
| IDS_NTP_CUSTOMIZE_BUTTON_LABEL | Customize Chromium | Customize Delta | re-keyed |
| IDS_NTP_MODULES_SETUP_LIST_TITLE | Make Chromium Yours | Make Delta Yours | re-keyed |
| IDS_NTP_CUSTOMIZE_CHROME_RESET_TO_CLASSIC_CHROME_LABEL | Reset to Default Chromium | Reset to Default Delta | re-keyed |
| IDS_NTP_CUSTOMIZATION_PROMO | Customize Chromium to give your browser a new look | Customize Delta to give your browser a new look | re-keyed |
| IDS_NTP_MOBILE_PROMO_TITLE | Get Chromium on your phone | Get Delta on your phone | re-keyed |
| IDS_NTP_MOBILE_PROMO_PASSWORDS_TITLE | Get the Chromium app to save passwords on the go | Get the Delta app to save passwords on the go | re-keyed |
| IDS_IPH_CUSTOMIZE_CHROME_AUTO_OPEN_BODY | Customize Chromium to give it a new look | Customize Delta to give it a new look | re-keyed |
| IDS_IPH_CUSTOMIZE_CHROME_AUTO_OPEN_SCREENREADER | Click the Customize Chromium button on the New Tab Page to give Chromium a new look | Click the Customize Delta button on the New Tab Page to give Delta a new look | re-keyed |
| IDS_SIGNIN_EMAIL_CONFIRMATION_TITLE | {USER_EMAIL_ADDRESS} was previously using Chromium | {USER_EMAIL_ADDRESS} was previously using Delta | re-keyed |
| IDS_AVATAR_BUTTON_INTERCEPT_BUBBLE_CHROME_SIGNIN_TEXT | Sign in to Chromium? | Sign in to Delta? | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNIN_TITLE | Make Chromium your own | Make Delta your own | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNIN_DECLINE_TEXT | Use Chromium without an account | Use Delta without an account | re-keyed |
| IDS_AVATAR_BUTTON_INTERCEPT_BUBBLE_CHROME_SIGNIN_TEXT | Sign In to Chromium? | Sign In to Delta? | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNIN_TITLE | Make Chromium Your Own | Make Delta Your Own | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNIN_DECLINE_TEXT | Use Chromium Without an Account | Use Delta Without an Account | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_CREATE_BUBBLE_TITLE_V2 | Sign in to Chromium in a new profile? | Sign in to Delta in a new profile? | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_SWITCH_BUBBLE_TITLE | Switch to existing Chromium profile? | Switch to existing Delta profile? | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_SWITCH_BUBBLE_DESC_V2 | You're already signed in as {USER_EMAIL_ADDRESS} in another Chromium profile | You're already signed in as {USER_EMAIL_ADDRESS} in another Delta profile | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_SWITCH_BUBBLE_DESC_V2_SUPERVISED | To stay safer online with your parent’s choices, switch to your Chromium profile where you’re already signed in as {USER_EMAIL_ADDRESS} | To stay safer online with your parent’s choices, switch to your Delta profile where you’re already signed in as {USER_EMAIL_ADDRESS} | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_CONSUMER_BUBBLE_DESC | {EXISTING_USER} is already signed in to this Chromium profile. To keep your browsing separate, Chromium can create your own profile for you. | {EXISTING_USER} is already signed in to this Delta profile. To keep your browsing separate, Delta can create your own profile for you. | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_CREATE_BUBBLE_DESC | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_PASSWORDS_WITH_DEVICE | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your passwords and more from {DEVICE}. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your passwords and more from {DEVICE}. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_BOOKMARKS_WITH_DEVICE | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your bookmarks and more from {DEVICE}. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your bookmarks and more from {DEVICE}. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_SAVED_INFO_WITH_DEVICE | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your saved info and more from {DEVICE}. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your saved info and more from {DEVICE}. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_READING_LIST_WITH_DEVICE | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your reading list and more from {DEVICE}. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your reading list and more from {DEVICE}. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_EXTENSIONS_WITH_DEVICE | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your extensions and more from {DEVICE}. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your extensions and more from {DEVICE}. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_PASSWORDS | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your passwords and more on all your devices. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your passwords and more on all your devices. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_BOOKMARKS | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your bookmarks and more on all your devices. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your bookmarks and more on all your devices. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_SAVED_INFO | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your saved info and more on all your devices. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your saved info and more on all your devices. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_READING_LIST | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your reading list and more on all your devices. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your reading list and more on all your devices. | re-keyed |
| IDS_ACCOUNT_PREVIEW_PROFILE_SEPARATION_SUBTITLE_EXTENSIONS | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Chromium in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your extensions and more on all your devices. | {EXISTING_USER} is already signed in. To keep your browsing separate, sign in to Delta in your own profile as {USER_EMAIL_ADDRESS}. You’ll also get your extensions and more on all your devices. | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_PASSWORDS_WITH_DEVICE | To get your passwords and more from {DEVICE}, sign in to Chromium | To get your passwords and more from {DEVICE}, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_BOOKMARKS_WITH_DEVICE | To get your bookmarks and more from {DEVICE}, sign in to Chromium | To get your bookmarks and more from {DEVICE}, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_SAVED_INFO_WITH_DEVICE | To get your saved info and more from {DEVICE}, sign in to Chromium | To get your saved info and more from {DEVICE}, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_READING_LIST_WITH_DEVICE | To get your reading list and more from {DEVICE}, sign in to Chromium | To get your reading list and more from {DEVICE}, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_EXTENSIONS_WITH_DEVICE | To get your extensions and more from {DEVICE}, sign in to Chromium | To get your extensions and more from {DEVICE}, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_PASSWORDS | To get your passwords and more on all your devices, sign in to Chromium | To get your passwords and more on all your devices, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_BOOKMARKS | To get your bookmarks and more on all your devices, sign in to Chromium | To get your bookmarks and more on all your devices, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_SAVED_INFO | To get your saved info and more on all your devices, sign in to Chromium | To get your saved info and more on all your devices, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_READING_LIST | To get your reading list and more on all your devices, sign in to Chromium | To get your reading list and more on all your devices, sign in to Delta | re-keyed |
| IDS_ACCOUNT_PREVIEW_SETTINGS_PROMO_SUBTITLE_EXTENSIONS | To get your extensions and more on all your devices, sign in to Chromium | To get your extensions and more on all your devices, sign in to Delta | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNIN_SUBTITLE_WITH_BOOKMARKS | To get your passwords, bookmarks, and more on all your devices, sign in to Chromium | To get your passwords, bookmarks, and more on all your devices, sign in to Delta | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNIN_SUBTITLE_SUPERVISED | To stay safer online with your parent’s choices, sign in to Chromium | To stay safer online with your parent’s choices, sign in to Delta | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNIN_IPH_TEXT_SIGNIN_REMINDER | While you're signed in, you can use your passwords and more from your Google Account in Chromium. To change this, go to “Your account in Chromium”. | While you're signed in, you can use your passwords and more from your Google Account in Delta. To change this, go to “Your account in Delta”. | re-keyed |
| IDS_SIGNIN_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNIN_IPH_TEXT_SIGNIN_REMINDER_SCREENREADER | While you're signed in, you can use your passwords and more from your Google Account in Chromium. {SHORTCUT} can change your Google services settings. | While you're signed in, you can use your passwords and more from your Google Account in Delta. {SHORTCUT} can change your Google services settings. | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_NO_UNSYNCED_TITLE | Sign out of Chromium? | Sign out of Delta? | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_NO_UNSYNCED_BODY | Your passwords, payment methods, and addresses that you saved in your Google Account will be removed from this device. To use them again in Chromium, sign back in. | Your passwords, payment methods, and addresses that you saved in your Google Account will be removed from this device. To use them again in Delta, sign back in. | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_NO_UNSYNCED_DATA_BODY | Your passwords and other Chromium data that you saved in your Google Account will be removed from this device. To use them again in Chromium, sign back in. | Your passwords and other Delta data that you saved in your Google Account will be removed from this device. To use them again in Delta, sign back in. | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_VERIFY_BODY | Chromium needs to verify it’s you before some data can be saved in your Google Account and used on all your devices. If you sign out now, this data will be deleted. | Delta needs to verify it’s you before some data can be saved in your Google Account and used on all your devices. If you sign out now, this data will be deleted. | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_VERIFY_BODY_WITH_COUNT | {count, plural, =1 {Chromium needs to verify it’s you before some data can be saved in your Google Account and used on all your devices. If you sign out now, this data (1 item) will be deleted.} other {Chromium needs to verify it’s you before some data can be saved in your Google Account and used on all your devices. If you sign out now, this data ({count} items) will be deleted.}} | {count, plural, =1 {Delta needs to verify it’s you before some data can be saved in your Google Account and used on all your devices. If you sign out now, this data (1 item) will be deleted.} other {Delta needs to verify it’s you before some data can be saved in your Google Account and used on all your devices. If you sign out now, this data ({count} items) will be deleted.}} | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_UNSYNCED_BODY | Some of your Chromium data hasn't been saved in your Google Account yet. Try waiting a few minutes before signing out. If you sign out now, this data will be deleted. | Some of your Delta data hasn't been saved in your Google Account yet. Try waiting a few minutes before signing out. If you sign out now, this data will be deleted. | re-keyed |
| IDS_CHROME_SIGNOUT_CONFIRMATION_PROMPT_UNSYNCED_BODY_WITH_COUNT | {count, plural, =1 {Some of your Chromium data hasn't been saved in your Google Account yet. Try waiting a few minutes before signing out. If you sign out now, this data (1 item) will be deleted.} other {Some of your Chromium data hasn't been saved in your Google Account yet. Try waiting a few minutes before signing out. If you sign out now, this data ({count} items) will be deleted.}} | {count, plural, =1 {Some of your Delta data hasn't been saved in your Google Account yet. Try waiting a few minutes before signing out. If you sign out now, this data (1 item) will be deleted.} other {Some of your Delta data hasn't been saved in your Google Account yet. Try waiting a few minutes before signing out. If you sign out now, this data ({count} items) will be deleted.}} | re-keyed |
| IDS_CLOSE_WARNING_FOR_CLEAR_COOKIES_ON_EXIT_TEXT | You’ll be signed out of most sites when you close all Chromium windows, except your Google Account if you’re signed in to Chromium. To let sites remember you, {SETTINGS_LINK}. | You’ll be signed out of most sites when you close all Delta windows, except your Google Account if you’re signed in to Delta. To let sites remember you, {SETTINGS_LINK}. | re-keyed |
| IDS_AVATAR_BUTTON_INTERCEPT_BUBBLE_CHROME_SIGNIN_ACCESSIBILITY_LABEL | Click to close the Chromium sign-in dialog | Click to close the Delta sign-in dialog | re-keyed |
| IDS_AVATAR_BUTTON_SIGNIN_PENDING_ACCESSIBILITY_LABEL | Chromium account requires re-authentication | Delta account requires re-authentication | re-keyed |
| IDS_AUTOFILL_SIGNIN_PROMO_SUBTITLE_PASSWORD | To get your passwords and more on all your devices, sign in to Chromium. This password will be saved in your Google Account after you sign in. | To get your passwords and more on all your devices, sign in to Delta. This password will be saved in your Google Account after you sign in. | re-keyed |
| IDS_AUTOFILL_SIGNIN_PROMO_SUBTITLE_ADDRESS | To get your addresses and more on all your devices, sign in to Chromium. This address will be saved in your Google Account after you sign in. | To get your addresses and more on all your devices, sign in to Delta. This address will be saved in your Google Account after you sign in. | re-keyed |
| IDS_SYNC_PASSPHRASE_DIALOG_FOOTER | If you forgot your passphrase or want to change this setting, {SETTINGS_LINK} the Chromium data in your account | If you forgot your passphrase or want to change this setting, {SETTINGS_LINK} the Delta data in your account | re-keyed |
| IDS_SYNC_PASSPHRASE_DIALOG_FOOTER_LINK_ACC | Clear the Chromium data in your account | Clear the Delta data in your account | re-keyed |
| IDS_SYNC_PASSPHRASE_DIALOG_BODY | Your data is encrypted with your passphrase. Enter it to use and save Chromium data in your Google Account. | Your data is encrypted with your passphrase. Enter it to use and save Delta data in your Google Account. | re-keyed |
| IDS_PROFILE_CUSTOMIZATION_TEXT | Customize your new Chromium profile | Customize your new Delta profile | re-keyed |
| IDS_PROFILE_CUSTOMIZATION_TITLE_V2 | Customize your Chromium profile | Customize your Delta profile | re-keyed |
| IDS_SYNC_SIGN_IN_ERROR_BUBBLE_VIEW_MESSAGE_2 | ChromiumOS could not save Chromium data in your Google Account because your account sign-in details are out of date | ChromiumOS could not save Delta data in your Google Account because your account sign-in details are out of date | re-keyed |
| IDS_SYNC_OTHER_SIGN_IN_ERROR_BUBBLE_VIEW_MESSAGE_2 | ChromiumOS could not save Chromium data in your Google Account due to an error signing in | ChromiumOS could not save Delta data in your Google Account due to an error signing in | re-keyed |
| IDS_SYNC_PASSPHRASE_ERROR_BUBBLE_VIEW_MESSAGE_2 | To use and save Chromium data in your Google Account, enter your passphrase | To use and save Delta data in your Google Account, enter your passphrase | re-keyed |
| IDS_SYNC_NEEDS_KEYS_FOR_EVERYTHING_ERROR_BUBBLE_VIEW_MESSAGE_2 | To use and save Chromium data in your Google Account, verify it's you | To use and save Delta data in your Google Account, verify it's you | re-keyed |
| IDS_SYNC_RECOVERABILITY_DEGRADED_FOR_EVERYTHING_ERROR_BUBBLE_VIEW_MESSAGE_2 | To make sure you can always use and save Chromium data in your Google Account, verify it's you | To make sure you can always use and save Delta data in your Google Account, verify it's you | re-keyed |
| IDS_PROFILE_MENU_SIGNIN_PROMO_BUTTON | Sign in to Chromium | Sign in to Delta | re-keyed |
| IDS_PROFILE_MENU_PLACEHOLDER_PROFILE_NAME | Your Chromium | Your Delta | re-keyed |
| IDS_PROFILE_MENU_SIGN_OUT_WHEN_SIGNIN_PENDING | Remove account from Chromium | Remove account from Delta | re-keyed |
| IDS_PROFILE_MENU_PROFILES_LIST_TITLE | Other Chromium profiles | Other Delta profiles | re-keyed |
| IDS_PROFILE_MENU_MANAGE_PROFILES | Manage Chromium profiles | Manage Delta profiles | re-keyed |
| IDS_PROFILE_MENU_SIGN_OUT | Sign out of Chromium | Sign out of Delta | re-keyed |
| IDS_PROFILE_MENU_ADD_PROFILE | Add Chromium profile | Add Delta profile | re-keyed |
| IDS_PROFILE_MENU_SIGN_OUT_WHEN_SIGNIN_PENDING | Remove Account from Chromium | Remove Account from Delta | re-keyed |
| IDS_PROFILE_MENU_PROFILES_LIST_TITLE | Other Chromium Profiles | Other Delta Profiles | re-keyed |
| IDS_PROFILE_MENU_MANAGE_PROFILES | Manage Chromium Profiles | Manage Delta Profiles | re-keyed |
| IDS_PROFILE_MENU_SIGN_OUT | Sign Out of Chromium | Sign Out of Delta | re-keyed |
| IDS_PROFILE_MENU_ADD_PROFILE | Add Chromium Profile | Add Delta Profile | re-keyed |
| IDS_QR_CODE_BUBBLE_SIGNIN_ON_PHONE_TITLE | Sign in to Chromium on your phone | Sign in to Delta on your phone | re-keyed |
| IDS_QR_CODE_BUBBLE_SIGNIN_ON_PHONE_QR_CODE_ALT_TEXT | QR code to sign in to Chromium as {USER_NAME} | QR code to sign in to Delta as {USER_NAME} | re-keyed |
| IDS_APP_LIST_EXTENSIONS_UNINSTALL | Remove from Chromium... | Remove from Delta... | re-keyed |
| IDS_APP_ALSO_DELETE_APPS_DATA | Remove this app's data from Chromium | Remove this app's data from Delta | re-keyed |
| IDS_APP_SHORTCUTS_SUBDIR_NAME | Chromium Apps | Delta Apps | re-keyed |
| IDS_APP_SHORTCUTS_SUBDIR_NAME_CANARY | Chromium Apps | Delta Apps | re-keyed |
| IDS_MEDIA_STREAM_STATUS_TRAY_TEXT_AUDIO_AND_VIDEO | Chromium is using your camera and microphone. | Delta is using your camera and microphone. | re-keyed |
| IDS_MEDIA_STREAM_STATUS_TRAY_TEXT_AUDIO_ONLY | Chromium is using your microphone. | Delta is using your microphone. | re-keyed |
| IDS_MEDIA_STREAM_STATUS_TRAY_TEXT_VIDEO_ONLY | Chromium is using your camera. | Delta is using your camera. | re-keyed |
| IDS_WEBHID_SYSTEM_TRAY_ICON_TITLE | {NUM_DEVICES, plural, =0 {1 HID device was being accessed by one or more Chromium extensions} =1 {1 HID device is being accessed by one or more Chromium extensions} other {# HID devices are being accessed by one or more Chromium extensions}} | {NUM_DEVICES, plural, =0 {1 HID device was being accessed by one or more Delta extensions} =1 {1 HID device is being accessed by one or more Delta extensions} other {# HID devices are being accessed by one or more Delta extensions}} | re-keyed |
| IDS_WEBUSB_SYSTEM_TRAY_ICON_TITLE | {NUM_DEVICES, plural, =0 {1 USB device was being accessed by one or more Chromium extensions} =1 {1 USB device is being accessed by one or more Chromium extensions} other {# USB devices are being accessed by one or more Chromium extensions}} | {NUM_DEVICES, plural, =0 {1 USB device was being accessed by one or more Delta extensions} =1 {1 USB device is being accessed by one or more Delta extensions} other {# USB devices are being accessed by one or more Delta extensions}} | re-keyed |
| IDS_PROFILE_IN_USE_POSIX | The profile appears to be in use by another Chromium process ({PROCESS_ID}) on another computer ({HOST_NAME}). Chromium has locked the profile so that it doesn't get corrupted. If you are sure no other processes are using this profile, you can unlock the profile and relaunch Chromium. | The profile appears to be in use by another Delta process ({PROCESS_ID}) on another computer ({HOST_NAME}). Delta has locked the profile so that it doesn't get corrupted. If you are sure no other processes are using this profile, you can unlock the profile and relaunch Delta. | re-keyed |
| IDS_FIRSTRUN_DLG_MAC_SET_DEFAULT_BROWSER_LABEL | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_LOGIN_POD_USER_REMOVE_WARNING_SYNC | This person's browsing data will be deleted from this device. To recover the data, sign in to Chromium as {USER_EMAIL}. | This person's browsing data will be deleted from this device. To recover the data, sign in to Delta as {USER_EMAIL}. | re-keyed |
| IDS_USER_MANAGER_TUTORIAL_SLIDE_INTRO_TITLE | Chromium just got better | Delta just got better | re-keyed |
| IDS_USER_MANAGER_TUTORIAL_SLIDE_INTRO_TEXT | Now it's easier to use Chromium with your Google Account and on shared computers. | Now it's easier to use Delta with your Google Account and on shared computers. | re-keyed |
| IDS_USER_MANAGER_TUTORIAL_SLIDE_YOUR_CHROME_TITLE | This is your Chromium | This is your Delta | re-keyed |
| IDS_USER_MANAGER_TUTORIAL_SLIDE_YOUR_CHROME_TEXT | Your web, bookmarks, and other Chromium stuff live here. | Your web, bookmarks, and other Delta stuff live here. | re-keyed |
| IDS_USER_MANAGER_TUTORIAL_SLIDE_GUEST_TEXT | Guests can use Chromium without leaving anything behind. | Guests can use Delta without leaving anything behind. | re-keyed |
| IDS_USER_MANAGER_TUTORIAL_SLIDE_FRIENDS_TEXT | If you share a computer, friends and family can browse separately and set up Chromium just the way they want. | If you share a computer, friends and family can browse separately and set up Delta just the way they want. | re-keyed |
| IDS_USER_MANAGER_TUTORIAL_SLIDE_OUTRO_TEXT | Click your name to open Chromium and start browsing. | Click your name to open Delta and start browsing. | re-keyed |
| IDS_USER_MANAGER_TUTORIAL_SLIDE_OUTRO_ADD_USER | Add yourself to Chromium | Add yourself to Delta | re-keyed |
| IDS_TUTORIAL_PASSWORD_MANAGER_OPEN_APP_MENU | Click the Chromium menu | Click the Delta menu | re-keyed |
| IDS_EXTENSIONS_SETTINGS_API_SECOND_LINE_START_PAGES | ''' It also controls what page is shown when you start Chromium. ''' | ''' It also controls what page is shown when you start Delta. ''' | re-keyed |
| IDS_EXTENSIONS_SETTINGS_API_SECOND_LINE_START_AND_SEARCH | ''' It also controls what page is shown when you start Chromium or search from the Omnibox. ''' | ''' It also controls what page is shown when you start Delta or search from the Omnibox. ''' | re-keyed |
| IDS_SETTINGS_SEARCH_EXTENSION_ENGINES_ACTIVE_SHORTCUTS_EXPLANATION | To search a specific Chromium feature or extension, type its shortcut in the address bar, followed by your selected keyboard key | To search a specific Delta feature or extension, type its shortcut in the address bar, followed by your selected keyboard key | re-keyed |
| IDS_SETTINGS_SEARCH_EXTENSION_ENGINES_INACTIVE_SHORTCUTS_EXPLANATION | Some Chromium features and extensions come with shortcuts. You can choose to turn them back on. | Some Delta features and extensions come with shortcuts. You can choose to turn them back on. | re-keyed |
| IDS_WEBSTORE_APP_DESCRIPTION | Discover great apps, games, extensions and themes for Chromium. | Discover great apps, games, extensions and themes for Delta. | re-keyed |
| IDS_INBOUND_MDNS_RULE_NAME | Chromium (mDNS-In) | Delta (mDNS-In) | re-keyed |
| IDS_INBOUND_MDNS_RULE_DESCRIPTION | Inbound rule for Chromium to allow mDNS traffic. | Inbound rule for Delta to allow mDNS traffic. | re-keyed |
| IDS_CONTENT_CONTEXT_ACCESSIBILITY_LABELS_BUBBLE_TEXT | If an image doesn’t have a useful description, Chromium will try to provide one for you. To create descriptions, images are sent to Google. You can turn this off in settings at any time. | If an image doesn’t have a useful description, Delta will try to provide one for you. To create descriptions, images are sent to Google. You can turn this off in settings at any time. | re-keyed |
| IDS_CONTENT_CONTEXT_ACCESSIBILITY_LABELS_BUBBLE_TEXT_ONCE | If an image doesn’t have a useful description, Chromium will try to provide one for you. To create descriptions, images are sent to Google. | If an image doesn’t have a useful description, Delta will try to provide one for you. To create descriptions, images are sent to Google. | re-keyed |
| IDS_CONTENT_CONTEXT_OPENLINKNEWTAB_INAPP | Open link in new Chromium &amp;tab | Open link in new Delta &amp;tab | re-keyed |
| IDS_CONTENT_CONTEXT_OPENLINKOFFTHERECORD_INAPP | Open link in Chromium inco&amp;gnito window | Open link in Delta inco&amp;gnito window | re-keyed |
| IDS_CONTENT_CONTEXT_OPENLINKOFFTHERECORD_INAPP_V2 | Open link in Chromium Inco&amp;gnito window | Open link in Delta Inco&amp;gnito window | re-keyed |
| IDS_CONTENT_CONTEXT_OPENLINKNEWTAB_INAPP | Open Link in New Chromium &amp;tab | Open Link in New Delta &amp;tab | re-keyed |
| IDS_CONTENT_CONTEXT_OPENLINKOFFTHERECORD_INAPP | Open Link in Chromium Inco&amp;gnito Window | Open Link in Delta Inco&amp;gnito Window | re-keyed |
| IDS_CONTENT_CONTEXT_OPENLINKOFFTHERECORD_INAPP_V2 | Open Link in Chromium Inco&amp;gnito Window | Open Link in Delta Inco&amp;gnito Window | re-keyed |
| IDS_AVATAR_BUTTON_MAKING_CHROME_YOURS | Making Chromium yours... | Making Delta yours... | re-keyed |
| IDS_AVATAR_BUTTON_SIGNIN_PROMO | Sign in to Chromium? | Sign in to Delta? | re-keyed |
| IDS_AVATAR_BUTTON_SIGNIN_PROMO | Sign In to Chromium? | Sign In to Delta? | re-keyed |
| IDS_UPDATE_RECOMMENDED_DIALOG_TITLE | Relaunch Chromium | Relaunch Delta | re-keyed |
| IDS_UPDATE_RECOMMENDED | {COUNT, plural, =0 {A new update for Chromium is available and will be applied as soon as you relaunch.} =1 {A new update for Chromium is available and will be applied as soon as you relaunch. Your Incognito window won't reopen.} other {A new update for Chromium is available and will be applied as soon as you relaunch. Your # Incognito windows won't reopen.}} | {COUNT, plural, =0 {A new update for Delta is available and will be applied as soon as you relaunch.} =1 {A new update for Delta is available and will be applied as soon as you relaunch. Your Incognito window won't reopen.} other {A new update for Delta is available and will be applied as soon as you relaunch. Your # Incognito windows won't reopen.}} | re-keyed |
| IDS_UPDATE_RECOMMENDED_ISOLATED | {COUNT, plural, =1 {A new update for Chromium is available and will be applied as soon as you relaunch. Your Isolated window won't reopen.} other {A new update for Chromium is available and will be applied as soon as you relaunch. Your # Isolated windows won't reopen.}} | {COUNT, plural, =1 {A new update for Delta is available and will be applied as soon as you relaunch. Your Isolated window won't reopen.} other {A new update for Delta is available and will be applied as soon as you relaunch. Your # Isolated windows won't reopen.}} | re-keyed |
| IDS_UPDATE_RECOMMENDED_INCOGNITO_AND_ISOLATED | {COUNT, plural, =1 {A new update for Chromium is available and will be applied as soon as you relaunch. There is Incognito or Isolated window open. It won't reopen after you relaunch.} other {A new update for Chromium is available and will be applied as soon as you relaunch. There are # Incognito and Isolated windows open across profiles. They won't reopen after you relaunch.}} | {COUNT, plural, =1 {A new update for Delta is available and will be applied as soon as you relaunch. There is Incognito or Isolated window open. It won't reopen after you relaunch.} other {A new update for Delta is available and will be applied as soon as you relaunch. There are # Incognito and Isolated windows open across profiles. They won't reopen after you relaunch.}} | re-keyed |
| IDS_UPDATE_RECOMMENDED_DIALOG_TITLE_ALT | Not used in Chromium. Placeholder to keep resource maps in sync. | Not used in Delta. Placeholder to keep resource maps in sync. | re-keyed |
| IDS_UPDATE_RECOMMENDED_ALT | Not used in Chromium. Placeholder to keep resource maps in sync. | Not used in Delta. Placeholder to keep resource maps in sync. | re-keyed |
| IDS_UPDATE_RECOMMENDED_ALT_ISOLATED | Not used in Chromium. Placeholder to keep resource maps in sync. | Not used in Delta. Placeholder to keep resource maps in sync. | re-keyed |
| IDS_UPDATE_RECOMMENDED_ALT_INCOGNITO_AND_ISOLATED | Not used in Chromium. Placeholder to keep resource maps in sync. | Not used in Delta. Placeholder to keep resource maps in sync. | re-keyed |
| IDS_REINSTALL_APP | Reinstall Chromium | Reinstall Delta | re-keyed |
| IDS_UPGRADE_BUBBLE_MENU_ITEM | Chromium is Out of Date | Delta is Out of Date | re-keyed |
| IDS_UPGRADE_BUBBLE_MENU_ITEM | Chromium is out of date | Delta is out of date | re-keyed |
| IDS_UPGRADE_BUBBLE_TITLE | Can't update Chromium | Can't update Delta | re-keyed |
| IDS_UPGRADE_BUBBLE_TEXT | Chromium couldn't update to the latest version, so you're missing out on new features and security fixes. | Delta couldn't update to the latest version, so you're missing out on new features and security fixes. | re-keyed |
| IDS_SYNC_ERROR_USER_MENU_UPGRADE_BUTTON | Update Chromium | Update Delta | re-keyed |
| IDS_SYNC_ERROR_PASSPHRASE_USER_MENU_ERROR_DESCRIPTION | Enter your passphrase to use and save Chromium data in your account, {ACCOUNT_EMAIL} | Enter your passphrase to use and save Delta data in your account, {ACCOUNT_EMAIL} | re-keyed |
| IDS_SYNC_ERROR_TRUSTED_VAULT_USER_MENU_ERROR_DESCRIPTION | Verify it's you to use and save Chromium data in your account, {ACCOUNT_EMAIL} | Verify it's you to use and save Delta data in your account, {ACCOUNT_EMAIL} | re-keyed |
| IDS_SYNC_ERROR_UPGRADE_CLIENT_USER_MENU_TITLE | To use and save Chromium data in your Google Account, update Chromium | To use and save Delta data in your Google Account, update Delta | re-keyed |
| IDS_SYNC_ERROR_UPGRADE_CLIENT_USER_MENU_ERROR_DESCRIPTION | Update Chromium to keeping using the Chromium data in your Google Account, {ACCOUNT_EMAIL} | Update Delta to keeping using the Delta data in your Google Account, {ACCOUNT_EMAIL} | re-keyed |
| IDS_SYNC_UPGRADE_CLIENT | Update Chromium to start sync | Update Delta to start sync | re-keyed |
| IDS_SYNC_UPGRADE_CLIENT_BUTTON | Update Chromium | Update Delta | re-keyed |
| IDS_RECOVERY_BUBBLE_TITLE | Chromium is out of date | Delta is out of date | re-keyed |
| IDS_RUN_RECOVERY | Update Chromium | Update Delta | re-keyed |
| IDS_RUN_RECOVERY | Update Chromium | Update Delta | re-keyed |
| IDS_CRITICAL_NOTIFICATION_TITLE | Chromium will restart in {REMAINING_TIME} | Delta will restart in {REMAINING_TIME} | re-keyed |
| IDS_CRITICAL_NOTIFICATION_TITLE_ALTERNATE | Please restart Chromium now | Please restart Delta now | re-keyed |
| IDS_CRITICAL_NOTIFICATION_TEXT | A special security update for Chromium was just applied. Restart now and we'll restore your tabs. | A special security update for Delta was just applied. Restart now and we'll restore your tabs. | re-keyed |
| IDS_SEARCHBOX_PICKER_HEADLINE | Choose what to share with Chromium | Choose what to share with Delta | re-keyed |
| IDS_DESKTOP_MEDIA_PICKER_SOURCE_TYPE_TAB | Chromium Tab | Delta Tab | re-keyed |
| IDS_DESKTOP_MEDIA_PICKER_SCREEN_PERMISSION_TEXT_MAC | To share your screen, allow screen recording for Chromium in System Settings | To share your screen, allow screen recording for Delta in System Settings | re-keyed |
| IDS_DESKTOP_MEDIA_PICKER_SCREEN_PERMISSION_TEXT_PERIOD_MAC | To share your screen, allow screen recording for Chromium in System Settings. | To share your screen, allow screen recording for Delta in System Settings. | re-keyed |
| IDS_DESKTOP_MEDIA_PICKER_WINDOW_PERMISSION_TEXT_MAC | To share your window, allow screen recording for Chromium in System Settings | To share your window, allow screen recording for Delta in System Settings | re-keyed |
| IDS_DESKTOP_MEDIA_PICKER_WINDOW_PERMISSION_TEXT_PERIOD_MAC | To share your window, allow screen recording for Chromium in System Settings. | To share your window, allow screen recording for Delta in System Settings. | re-keyed |
| IDS_DESKTOP_MEDIA_PICKER_PERMISSION_RESTART_TEXT_MAC | You'll then need to restart Chromium. | You'll then need to restart Delta. | re-keyed |
| IDS_DESKTOP_MEDIA_PICKER_SYSTEM_AUDIO_PERMISSION_TEXT_MAC | To share system audio, open System Settings and allow 'System Audio Recording Only' for Chromium. You'll then need to restart Chromium. | To share system audio, open System Settings and allow 'System Audio Recording Only' for Delta. You'll then need to restart Delta. | re-keyed |
| IDS_MISSING_STORAGE_PERMISSION_DOWNLOAD_EDUCATION_TEXT | Chromium needs storage access to download files | Delta needs storage access to download files | re-keyed |
| IDS_MESSAGE_MISSING_AR_CAMERA_PERMISSION_TEXT | Chromium needs camera permission to create a 3D map of your surroundings | Delta needs camera permission to create a 3D map of your surroundings | re-keyed |
| IDS_MESSAGE_MISSING_CAMERA_PERMISSION_TEXT | Chromium needs camera permission for this site | Delta needs camera permission for this site | re-keyed |
| IDS_MESSAGE_MISSING_HAND_TRACKING_PERMISSION_TEXT | Chromium needs permission to track your hands | Delta needs permission to track your hands | re-keyed |
| IDS_MESSAGE_MISSING_MICROPHONE_PERMISSION_TEXT | Chromium needs microphone permission for this site | Delta needs microphone permission for this site | re-keyed |
| IDS_MESSAGE_MISSING_MICROPHONE_CAMERA_PERMISSIONS_TEXT | Chromium needs camera and microphone permissions for this site | Delta needs camera and microphone permissions for this site | re-keyed |
| IDS_MESSAGE_MISSING_LOCATION_PERMISSION_TEXT | Chromium needs location permission for this site | Delta needs location permission for this site | re-keyed |
| IDS_MESSAGE_MISSING_LOCAL_NETWORK_PERMISSION_TEXT | Chromium needs access to your local network to discover and use nearby devices | Delta needs access to your local network to discover and use nearby devices | re-keyed |
| IDS_MESSAGE_STORAGE_ACCESS_PERMISSION_TEXT | Chromium needs storage access permission to download files | Delta needs storage access permission to download files | re-keyed |
| IDS_MESSAGE_MISSING_XR_PERMISSION_TEXT | Chromium needs permission to map your surroundings and track your hands | Delta needs permission to map your surroundings and track your hands | re-keyed |
| IDS_RUNTIME_PERMISSION_OS_REASON_TEXT | Once Chromium has access, websites will be able to ask you for access. | Once Delta has access, websites will be able to ask you for access. | re-keyed |
| IDS_SIDE_PANEL_CUSTOMIZE_CHROME_TITLE | Customize Chromium | Customize Delta | re-keyed |
| IDS_HISTORY_HISTORY_MENU_ITEM | Chromium history | Delta history | re-keyed |
| IDS_LENS_PERMISSION_BUBBLE_DIALOG_LEARN_MORE_ABOUT_GOOGLE_LENS_LINK | Learn more about searching with Image Search in Chromium | Learn more about searching with Image Search in Delta | re-keyed |
| IDS_INSTALLING_UPDATE | Please wait while Chromium installs the latest system updates. | Please wait while Delta installs the latest system updates. | re-keyed |
| IDS_WIN_NOTIFICATION_SETTINGS_CONTEXT_MENU_ITEM_NAME | Go to Chromium notification settings | Go to Delta notification settings | re-keyed |
| IDS_RELAUNCH_RECOMMENDED_TITLE | {0, plural, =0 {A Chromium update is available} =1 {A Chromium update is available} other {A Chromium update has been available for # days}} | {0, plural, =0 {A Delta update is available} =1 {A Delta update is available} other {A Delta update has been available for # days}} | re-keyed |
| IDS_RELAUNCH_RECOMMENDED_BODY | {COUNT, plural, =0 {Your administrator asks that you relaunch Chromium to apply this update} =1 {Your administrator asks that you relaunch Chromium to apply this update. Your Incognito window won't reopen.} other {Your administrator asks that you relaunch Chromium to apply this update. Your # Incognito windows won't reopen.}} | {COUNT, plural, =0 {Your administrator asks that you relaunch Delta to apply this update} =1 {Your administrator asks that you relaunch Delta to apply this update. Your Incognito window won't reopen.} other {Your administrator asks that you relaunch Delta to apply this update. Your # Incognito windows won't reopen.}} | re-keyed |
| IDS_RELAUNCH_RECOMMENDED_BODY_ISOLATED | {COUNT, plural, =1 {Your administrator asks that you relaunch Chromium to apply this update. Your Isolated window won't reopen.} other {Your administrator asks that you relaunch Chromium to apply this update. Your # Isolated windows won't reopen.}} | {COUNT, plural, =1 {Your administrator asks that you relaunch Delta to apply this update. Your Isolated window won't reopen.} other {Your administrator asks that you relaunch Delta to apply this update. Your # Isolated windows won't reopen.}} | re-keyed |
| IDS_RELAUNCH_RECOMMENDED_BODY_INCOGNITO_AND_ISOLATED | {COUNT, plural, =1 {Your administrator asks that you relaunch Chromium to apply this update. There is Incognito or Isolated window open. It won't reopen after you relaunch.} other {Your administrator asks that you relaunch Chromium to apply this update. There are # Incognito and Isolated windows open across profiles. They won't reopen after you relaunch.}} | {COUNT, plural, =1 {Your administrator asks that you relaunch Delta to apply this update. There is Incognito or Isolated window open. It won't reopen after you relaunch.} other {Your administrator asks that you relaunch Delta to apply this update. There are # Incognito and Isolated windows open across profiles. They won't reopen after you relaunch.}} | re-keyed |
| IDS_RELAUNCH_RECOMMENDED_SCHEDULED_IDLE_TOAST | Chromium will update when your screen is unused | Delta will update when your screen is unused | re-keyed |
| IDS_RELAUNCH_RECOMMENDED_SCHEDULED_TITLE | Update Chromium to stay secure | Update Delta to stay secure | re-keyed |
| IDS_RELAUNCH_RECOMMENDED_BODY_SCHEDULE | An {IMPORTANT_UPDATE} is ready. You can relaunch now, or set Chromium to update the next time your screen remains on and unused for {IDLE_DURATION}. | An {IMPORTANT_UPDATE} is ready. You can relaunch now, or set Delta to update the next time your screen remains on and unused for {IDLE_DURATION}. | re-keyed |
| IDS_RELAUNCH_REQUIRED_TITLE_DAYS | {0, plural, =1 {Relaunch Chromium within a day} other {Relaunch Chromium within # days}} | {0, plural, =1 {Relaunch Delta within a day} other {Relaunch Delta within # days}} | re-keyed |
| IDS_RELAUNCH_REQUIRED_TITLE_HOURS | {0, plural, =1 {Chromium will relaunch in an hour} other {Chromium will relaunch in # hours}} | {0, plural, =1 {Delta will relaunch in an hour} other {Delta will relaunch in # hours}} | re-keyed |
| IDS_RELAUNCH_REQUIRED_TITLE_MINUTES | {0, plural, =1 {Chromium will relaunch in 1 minute} other {Chromium will relaunch in # minutes}} | {0, plural, =1 {Delta will relaunch in 1 minute} other {Delta will relaunch in # minutes}} | re-keyed |
| IDS_RELAUNCH_REQUIRED_TITLE_SECONDS | {0, plural, =0 {Chromium will relaunch now} =1 {Chromium will relaunch in 1 second} other {Chromium will relaunch in # seconds}} | {0, plural, =0 {Delta will relaunch now} =1 {Delta will relaunch in 1 second} other {Delta will relaunch in # seconds}} | re-keyed |
| IDS_RELAUNCH_REQUIRED_BODY | {COUNT, plural, =0 {Your administrator requires that you relaunch Chromium to apply an update} =1 {Your administrator requires that you relaunch Chromium to apply an update. Your Incognito window won't reopen.} other {Your administrator requires that you relaunch Chromium to apply an update. Your # Incognito windows won't reopen.}} | {COUNT, plural, =0 {Your administrator requires that you relaunch Delta to apply an update} =1 {Your administrator requires that you relaunch Delta to apply an update. Your Incognito window won't reopen.} other {Your administrator requires that you relaunch Delta to apply an update. Your # Incognito windows won't reopen.}} | re-keyed |
| IDS_RELAUNCH_REQUIRED_BODY_ISOLATED | {COUNT, plural, =1 {Your administrator requires that you relaunch Chromium to apply an update. Your Isolated window won't reopen.} other {Your administrator requires that you relaunch Chromium to apply an update. Your # Isolated windows won't reopen.}} | {COUNT, plural, =1 {Your administrator requires that you relaunch Delta to apply an update. Your Isolated window won't reopen.} other {Your administrator requires that you relaunch Delta to apply an update. Your # Isolated windows won't reopen.}} | re-keyed |
| IDS_RELAUNCH_REQUIRED_BODY_INCOGNITO_AND_ISOLATED | {COUNT, plural, =1 {Your administrator requires that you relaunch Chromium to apply an update. There is Incognito or Isolated window open. It won't reopen after you relaunch.} other {Your administrator requires that you relaunch Chromium to apply an update. There are # Incognito and Isolated windows open across profiles. They won't reopen after you relaunch.}} | {COUNT, plural, =1 {Your administrator requires that you relaunch Delta to apply an update. There is Incognito or Isolated window open. It won't reopen after you relaunch.} other {Your administrator requires that you relaunch Delta to apply an update. There are # Incognito and Isolated windows open across profiles. They won't reopen after you relaunch.}} | re-keyed |
| IDS_ADVANCED_PROTECTION_RELAUNCH_REQUIRED_BODY | {COUNT, plural, =0 {Advanced Protection requires that you relaunch Chromium to apply an update} =1 {Advanced Protection requires that you relaunch Chromium to apply an update. Your Incognito window won't reopen.} other {Advanced Protection requires that you relaunch Chromium to apply an update. Your # Incognito windows won't reopen.}} | {COUNT, plural, =0 {Advanced Protection requires that you relaunch Delta to apply an update} =1 {Advanced Protection requires that you relaunch Delta to apply an update. Your Incognito window won't reopen.} other {Advanced Protection requires that you relaunch Delta to apply an update. Your # Incognito windows won't reopen.}} | re-keyed |
| IDS_ADVANCED_PROTECTION_RELAUNCH_REQUIRED_BODY_ISOLATED | {COUNT, plural, =1 {Advanced Protection requires that you relaunch Chromium to apply an update. Your Isolated window won't reopen.} other {Advanced Protection requires that you relaunch Chromium to apply an update. Your # Isolated windows won't reopen.}} | {COUNT, plural, =1 {Advanced Protection requires that you relaunch Delta to apply an update. Your Isolated window won't reopen.} other {Advanced Protection requires that you relaunch Delta to apply an update. Your # Isolated windows won't reopen.}} | re-keyed |
| IDS_ADVANCED_PROTECTION_RELAUNCH_REQUIRED_BODY_INCOGNITO_AND_ISOLATED | {COUNT, plural, =1 {Advanced Protection requires that you relaunch Chromium to apply an update. There is Incognito or Isolated window open. It won't reopen after you relaunch.} other {Advanced Protection requires that you relaunch Chromium to apply an update. There are # Incognito and Isolated windows open across profiles. They won't reopen after you relaunch.}} | {COUNT, plural, =1 {Advanced Protection requires that you relaunch Delta to apply an update. There is Incognito or Isolated window open. It won't reopen after you relaunch.} other {Advanced Protection requires that you relaunch Delta to apply an update. There are # Incognito and Isolated windows open across profiles. They won't reopen after you relaunch.}} | re-keyed |
| IDS_ENTERPRISE_STARTUP_CLOUD_POLICY_ENROLLMENT_TOOLTIP | Launching Chromium... | Launching Delta... | re-keyed |
| IDS_ENTERPRISE_STARTUP_CLOUD_POLICY_ENROLLMENT_ERROR | Couldn't launch Chromium. Try again. | Couldn't launch Delta. Try again. | re-keyed |
| IDS_ENTERPRISE_STARTUP_RELAUNCH_BUTTON | Relaunch Chromium | Relaunch Delta | re-keyed |
| IDS_DESKTOP_MEDIA_PICKER_TITLE_WEB_CONTENTS_ONLY | Share a Chromium tab | Share a Delta tab | re-keyed |
| IDS_IDLE_BUBBLE_TITLE_CLOSE | Chromium was automatically closed | Delta was automatically closed | re-keyed |
| IDS_IDLE_BUBBLE_BODY_CLOSE_AND_CLEAR | Your organization closes Chromium when it isn't used for {TIMEOUT_DURATION}. Browsing data was deleted. This could include history, autofill, and downloads. | Your organization closes Delta when it isn't used for {TIMEOUT_DURATION}. Browsing data was deleted. This could include history, autofill, and downloads. | re-keyed |
| IDS_IDLE_BUBBLE_BODY_CLEAR | Your organization deletes Chromium data when it isn't used for {TIMEOUT_DURATION}. This could include history, autofill, and downloads. | Your organization deletes Delta data when it isn't used for {TIMEOUT_DURATION}. This could include history, autofill, and downloads. | re-keyed |
| IDS_IDLE_BUBBLE_BODY_CLOSE | Your organization closes Chromium when it isn't used for {TIMEOUT_DURATION}. | Your organization closes Delta when it isn't used for {TIMEOUT_DURATION}. | re-keyed |
| IDS_IDLE_TIMEOUT_CLOSE_TITLE | Chromium will soon close | Delta will soon close | re-keyed |
| IDS_IDLE_TIMEOUT_CLEAR_TITLE | Chromium will soon delete browsing data | Delta will soon delete browsing data | re-keyed |
| IDS_IDLE_TIMEOUT_CLOSE_AND_CLEAR_TITLE | Chromium will soon close and delete data | Delta will soon close and delete data | re-keyed |
| IDS_IDLE_TIMEOUT_CLOSE_BODY | {COUNT, plural, =1 {Your organization automatically closes Chromium when it isn't used for 1 minute.} other {Your organization automatically closes Chromium when it isn't used for # minutes.}} | {COUNT, plural, =1 {Your organization automatically closes Delta when it isn't used for 1 minute.} other {Your organization automatically closes Delta when it isn't used for # minutes.}} | re-keyed |
| IDS_IDLE_TIMEOUT_CLEAR_BODY | {COUNT, plural, =1 {Your organization automatically deletes browsing data when Chromium isn't used for 1 minute. This could include history, autofill, and downloads. Your tabs will stay open.} other {Your organization automatically deletes browsing data when Chromium isn't used for # minutes. This could include history, autofill, and downloads. Your tabs will stay open.}} | {COUNT, plural, =1 {Your organization automatically deletes browsing data when Delta isn't used for 1 minute. This could include history, autofill, and downloads. Your tabs will stay open.} other {Your organization automatically deletes browsing data when Delta isn't used for # minutes. This could include history, autofill, and downloads. Your tabs will stay open.}} | re-keyed |
| IDS_IDLE_TIMEOUT_CLOSE_AND_CLEAR_BODY | {COUNT, plural, =1 {Your organization automatically closes Chromium when it isn't used for 1 minute. Browsing data is deleted. This could include history, autofill, and downloads.} other {Your organization automatically closes Chromium when it isn't used for # minutes. Browsing data is deleted. This could include history, autofill, and downloads.}} | {COUNT, plural, =1 {Your organization automatically closes Delta when it isn't used for 1 minute. Browsing data is deleted. This could include history, autofill, and downloads.} other {Your organization automatically closes Delta when it isn't used for # minutes. Browsing data is deleted. This could include history, autofill, and downloads.}} | re-keyed |
| IDS_IDLE_DISMISS_BUTTON | Continue using Chromium | Continue using Delta | re-keyed |
| IDS_HATS_BUBBLE_TITLE | Help us improve Chromium | Help us improve Delta | re-keyed |
| IDS_EXTENSION_PERMISSIONS_BLOCKED_BY_PARENT_PROMPT_MESSAGE | Your parent has turned off "Permissions for sites, apps and extensions" for Chromium | Your parent has turned off "Permissions for sites, apps and extensions" for Delta | re-keyed |
| IDS_ENTERPRISE_WELCOME_PROFILE_INFORMATION_DETAILS | Your organization can see and manage browsing data, such as your bookmarks, history, and passwords. It can't see browsing data in other Chromium profiles | Your organization can see and manage browsing data, such as your bookmarks, history, and passwords. It can't see browsing data in other Delta profiles | re-keyed |
| IDS_PROFILE_PICKER_MAIN_VIEW_TITLE | Welcome to Chromium profiles | Welcome to Delta profiles | re-keyed |
| IDS_PROFILE_PICKER_MAIN_VIEW_TITLE_V2 | Who's using Chromium? | Who's using Delta? | re-keyed |
| IDS_PROFILE_PICKER_MAIN_VIEW_SUBTITLE | With Chromium profiles, you can separate all your Chromium stuff. Create profiles for friends and family, or split between work and fun. | With Delta profiles, you can separate all your Delta stuff. Create profiles for friends and family, or split between work and fun. | re-keyed |
| IDS_PROFILE_PICKER_PROFILE_CREATION_FLOW_PROFILE_TYPE_CHOICE_TITLE | Set up your new Chromium profile | Set up your new Delta profile | re-keyed |
| IDS_PROFILE_PICKER_IPH_FOR_PROFILES_TEXT | Each profile holds its own Chromium info like bookmarks, history, passwords, and more | Each profile holds its own Delta info like bookmarks, history, passwords, and more | re-keyed |
| IDS_PROFILE_PICKER_IPH_FOR_ADD_PROFILE_TEXT | If you share a device, friends and family can browse separately and set up Chromium just the way they want | If you share a device, friends and family can browse separately and set up Delta just the way they want | re-keyed |
| IDS_PROFILE_PICKER_PROFILE_SWITCH_TITLE | Switch to existing Chromium profile? | Switch to existing Delta profile? | re-keyed |
| IDS_PROFILE_PICKER_PROFILE_SWITCH_SUBTITLE | A Chromium profile with this account already exists on this device | A Delta profile with this account already exists on this device | re-keyed |
| IDS_PROFILE_PICKER_FORCE_SIGN_IN_ERROR_DIALOG_NOT_SUPPORTED_BY_GLIC_FLOW_BODY | To use this profile with Glic, open Chromium and sign in | To use this profile with Glic, open Delta and sign in | re-keyed |
| IDS_FRE_WELCOME_START_BUTTON_LABEL | Start Chromium | Start Delta | re-keyed |
| IDS_FRE_SIGN_IN_TITLE_0 | Sign in to Chromium | Sign in to Delta | re-keyed |
| IDS_FRE_DEFAULT_BROWSER_TITLE | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_FRE_DEFAULT_BROWSER_AND_PINNING_TITLE | Use Chromium by default and get it pinned | Use Delta by default and get it pinned | re-keyed |
| IDS_FRE_DEFAULT_BROWSER_SUBTITLE_NEW | Use Chromium anytime you click links in messages, documents, and other apps | Use Delta anytime you click links in messages, documents, and other apps | re-keyed |
| IDS_FRE_DEFAULT_BROWSER_AND_PINNING_SUBTITLE | Open links in Chromium from any app. Plus for easy access, it gets pinned to your taskbar. | Open links in Delta from any app. Plus for easy access, it gets pinned to your taskbar. | re-keyed |
| IDS_FRE_DEFAULT_BROWSER_ILLUSTRATION_ALT_TEXT | Chromium logo inside a computer screen. | Delta logo inside a computer screen. | re-keyed |
| IDS_APP_MENU_TOOLTIP_DEFAULT_PROMPT | Customize and control Chromium. Set Chromium as your default. | Customize and control Delta. Set Delta as your default. | re-keyed |
| IDS_APP_MENU_BUTTON_DEFAULT_PROMPT | Set Chromium as your default | Set Delta as your default | re-keyed |
| IDS_SET_BROWSER_AS_DEFAULT_MENU_ITEM | Set Chromium as your default browser | Set Delta as your default browser | re-keyed |
| IDS_FRE_REFRESH_DEFAULT_BROWSER_TITLE | Set Chromium as default and pin it to taskbar | Set Delta as default and pin it to taskbar | re-keyed |
| IDS_FRE_REFRESH_DEFAULT_BROWSER_SUBTITLE | Open links in Chromium from any app and keep the browser accessible on your taskbar | Open links in Delta from any app and keep the browser accessible on your taskbar | re-keyed |
| IDS_PROFILE_SWITCH_PROMO | You can switch between Chromium profiles here | You can switch between Delta profiles here | re-keyed |
| IDS_PROFILE_SWITCH_PROMO_SCREENREADER | {SHORTCUT} can switch between Chromium profiles | {SHORTCUT} can switch between Delta profiles | re-keyed |
| IDS_PASSWORD_MANAGER_IPH_BODY_WEB_APP_PROFILE_SWITCH | You can switch to see passwords from another Chromium profile | You can switch to see passwords from another Delta profile | re-keyed |
| IDS_SIGNOUT_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNOUT_IPH_TEXT | To remove your Google Account from Chromium, sign out | To remove your Google Account from Delta, sign out | re-keyed |
| IDS_SIGNOUT_DICE_WEB_INTERCEPT_BUBBLE_CHROME_SIGNOUT_IPH_TEXT_SCREENREADER | To remove your Google Account from Chromium, sign out of Chromium in the Settings page | To remove your Google Account from Delta, sign out of Delta in the Settings page | re-keyed |
| IDS_FEATURE_SHOWCASE_PASSWORD_MANAGER_SUBTITLE | Built into Chromium to help you create, save, and autofill strong passwords. Add the shortcut for easy access. | Built into Delta to help you create, save, and autofill strong passwords. Add the shortcut for easy access. | re-keyed |
| IDS_FEATURE_SHOWCASE_GEMINI_TITLE | Ask anything, right where you are, with Gemini in Chromium | Ask anything, right where you are, with Gemini in Delta | re-keyed |
| IDS_FEATURE_SHOWCASE_THEMES_TITLE | Make Chromium yours | Make Delta yours | re-keyed |
| IDS_CHROMELABS_RELAUNCH_FOOTER_MESSAGE | Your changes will take effect the next time you relaunch Chromium. | Your changes will take effect the next time you relaunch Delta. | re-keyed |
| IDS_SERIAL_DEVICE_CHOOSER_AUTHORIZE_BLUETOOTH | Chromium needs Bluetooth access to explore &#10; Bluetooth devices. {IDS_SERIAL_DEVICE_CHOOSER_AUTHORIZE_BLUETOOTH_LINK} | Delta needs Bluetooth access to explore &#10; Bluetooth devices. {IDS_SERIAL_DEVICE_CHOOSER_AUTHORIZE_BLUETOOTH_LINK} | re-keyed |
| IDS_TAILORED_SECURITY_UNCONSENTED_PROMOTION_NOTIFICATION_TITLE | Get Chromium's strongest security | Get Delta's strongest security | re-keyed |
| IDS_TAILORED_SECURITY_UNCONSENTED_PROMOTION_MESSAGE_TITLE | Get Chromium's strongest security | Get Delta's strongest security | re-keyed |
| IDS_SETTINGS_FOREGROUND_LAUNCH_ON_STARTUP_LABEL | Launch Chromium when Windows starts | Launch Delta when Windows starts | re-keyed |
| IDS_SETTINGS_FOREGROUND_LAUNCH_ON_STARTUP_SUB_LABEL | Launch Chromium automatically to begin browsing instantly. | Launch Delta automatically to begin browsing instantly. | re-keyed |
| IDS_STARTUP_LAUNCH_INFOBAR_OPT_IN_TITLE | Begin browsing instantly: Chromium can now launch when Windows starts. | Begin browsing instantly: Delta can now launch when Windows starts. | re-keyed |
| IDS_STARTUP_LAUNCH_INFOBAR_OPT_OUT_TITLE | Chromium now launches when Windows starts so you can begin browsing instantly. You can turn this off in settings. | Delta now launches when Windows starts so you can begin browsing instantly. You can turn this off in settings. | re-keyed |
| IDS_SETTINGS_SECURITY_JAVASCRIPT_OPTIMIZATION_LINK_ROW_ENABLED | Speeds up sites with Chromium's V8 engine but makes Chromium slightly less resistant to attacks. This setting is on. | Speeds up sites with Delta's V8 engine but makes Delta slightly less resistant to attacks. This setting is on. | re-keyed |
| IDS_SETTINGS_SECURITY_JAVASCRIPT_OPTIMIZATION_LINK_ROW_DISABLED | Speeds up sites with Chromium's V8 engine but makes Chromium slightly less resistant to attacks. This setting is off. | Speeds up sites with Delta's V8 engine but makes Delta slightly less resistant to attacks. This setting is off. | re-keyed |
| IDS_SETTINGS_SITE_SETTINGS_JAVASCRIPT_OPTIMIZER_DESCRIPTION | Speeds up sites with Chromium's V8 engine but makes Chromium slightly less resistant to attacks | Speeds up sites with Delta's V8 engine but makes Delta slightly less resistant to attacks | re-keyed |
| IDS_SETTINGS_SITE_SETTINGS_JAVASCRIPT_OPTIMIZER_ALLOWED_SUB_LABEL | Chromium runs faster and features that use JavaScript should work as designed | Delta runs faster and features that use JavaScript should work as designed | re-keyed |
| IDS_SETTINGS_SITE_SETTINGS_JAVASCRIPT_OPTIMIZER_BLOCKED_SUB_LABEL | Reduces performance but makes Chromium more resistant to attacks | Reduces performance but makes Delta more resistant to attacks | re-keyed |
| IDS_FRIENDLY_COMPANY_NAME | Chromium | Delta | re-keyed |
| IDS_UPDATER_SERVICE_DISPLAY_NAME | Chromium Updater Service | Delta Updater Service | re-keyed |
| IDS_INTERNAL_UPDATER_SERVICE_DISPLAY_NAME | Chromium Updater Internal Service | Delta Updater Internal Service | re-keyed |
| IDS_UPDATER_SERVICE_DESCRIPTION | Keeps your Chromium software up to date. If this service is disabled or stopped, your Chromium software will not be kept up to date, meaning security vulnerabilities that may arise cannot be fixed and features may not work. This service uninstalls itself when there is no Chromium software using it. | Keeps your Delta software up to date. If this service is disabled or stopped, your Delta software will not be kept up to date, meaning security vulnerabilities that may arise cannot be fixed and features may not work. This service uninstalls itself when there is no Delta software using it. | re-keyed |
| IDS_MEMORY_SAVER_DIALOG_BODY | While this tab was inactive, memory was freed up to keep Chromium fast. You can choose to always exclude this site from being inactive. | While this tab was inactive, memory was freed up to keep Delta fast. You can choose to always exclude this site from being inactive. | re-keyed |
| IDS_MEMORY_SAVER_MODE_PROMO_TITLE | Make Chromium faster | Make Delta faster | re-keyed |
| IDS_PERFORMANCE_INTERVENTION_DIALOG_BODY_V1 | These tabs are using extra resources. To improve your performance, let Chromium make them inactive. | These tabs are using extra resources. To improve your performance, let Delta make them inactive. | re-keyed |
| IDS_PERFORMANCE_INTERVENTION_DIALOG_BODY_SINGULAR_V1 | This tab is using extra resources. To improve your performance, let Chromium make it inactive. | This tab is using extra resources. To improve your performance, let Delta make it inactive. | re-keyed |
| IDS_PERFORMANCE_INTERVENTION_DIALOG_TITLE_UPDATED_V3 | {NUM_TABS, plural, =1 {Chromium Recommends Pausing the Tab Slowing Your Browser} other {Chromium Recommends Pausing the Tabs Slowing Your Browser}} | {NUM_TABS, plural, =1 {Delta Recommends Pausing the Tab Slowing Your Browser} other {Delta Recommends Pausing the Tabs Slowing Your Browser}} | re-keyed |
| IDS_PERFORMANCE_INTERVENTION_DIALOG_TITLE_UPDATED_V3 | {NUM_TABS, plural, =1 {Chromium recommends pausing the tab slowing your browser} other {Chromium recommends pausing the tabs slowing your browser}} | {NUM_TABS, plural, =1 {Delta recommends pausing the tab slowing your browser} other {Delta recommends pausing the tabs slowing your browser}} | re-keyed |
| IDS_SETTINGS_CLEAR_BROWSING_DATA_SIGNED_IN | To delete browsing data from this device only, while keeping it in your Google Account, {BEGIN_LINK}sign out of Chromium{END_LINK}. | To delete browsing data from this device only, while keeping it in your Google Account, {BEGIN_LINK}sign out of Delta{END_LINK}. | re-keyed |
| IDS_CREATE_SHORTCUT_NOT_APPS_DIALOG_SUBTITLE | Shortcuts open in Chromium | Shortcuts open in Delta | re-keyed |
| IDS_CHROMIUM_SHORCUT_DESCRIPTION | Chromium Shortcut | Delta Shortcut | re-keyed |
| IDS_CLEAR_BROWSING_DATA_TOAST_BODY | Cleared Chromium data | Cleared Delta data | re-keyed |
| IDS_SKILL_SAVED_TOAST_BUTTON | Try with Gemini in Chromium | Try with Gemini in Delta | re-keyed |
| IDS_GLIC_PROMO_TITLE | Try Gemini in Chromium | Try Gemini in Delta | re-keyed |
| IDS_GLIC_TAB_STRIP_BUTTON_TOOLTIP | Open Gemini in Chromium | Open Gemini in Delta | re-keyed |
| IDS_GLIC_TAB_STRIP_BUTTON_TOOLTIP_CLOSE | Close Gemini in Chromium | Close Gemini in Delta | re-keyed |
| IDS_GLIC_THREE_DOT_MENU_ITEM | Open Gemini in Chromium | Open Gemini in Delta | re-keyed |
| IDS_GLIC_STATUS_ICON_TOOLTIP | Open Gemini in Chromium | Open Gemini in Delta | re-keyed |
| IDS_GLIC_STATUS_ICON_TOOLTIP_CLOSE | Close Gemini in Chromium | Close Gemini in Delta | re-keyed |
| IDS_GLIC_STATUS_ICON_TOOLTIP_TOGGLE | Toggle Gemini in Chromium | Toggle Gemini in Delta | re-keyed |
| IDS_GLIC_STATUS_ICON_MENU_SHOW | Open Gemini in Chromium | Open Gemini in Delta | re-keyed |
| IDS_GLIC_STATUS_ICON_MENU_CLOSE | Close Gemini in Chromium | Close Gemini in Delta | re-keyed |
| IDS_GLIC_STATUS_ICON_MENU_TOGGLE | Toggle Gemini in Chromium | Toggle Gemini in Delta | re-keyed |
| ? | To use Gemini in Chromium, sign in with a different Google Account | To use Gemini in Delta, sign in with a different Google Account | re-keyed |
| IDS_SETTINGS_GLIC_PAGE_TITLE | Gemini in Chromium | Gemini in Delta | re-keyed |
| IDS_SETTINGS_GLIC_SECTION_TITLE | Gemini in Chromium | Gemini in Delta | re-keyed |
| IDS_SETTINGS_GLIC_ROW_LABEL | Gemini in Chromium | Gemini in Delta | re-keyed |
| IDS_SETTINGS_GLIC_BUTTON_TOGGLE_SUBLABEL | Quickly open Gemini in Chromium whenever you need it | Quickly open Gemini in Delta whenever you need it | re-keyed |
| IDS_SETTINGS_GLIC_OS_WIDGET_TOGGLE | Show Gemini in Chromium in Mac menu bar and turn on keyboard shortcut | Show Gemini in Delta in Mac menu bar and turn on keyboard shortcut | re-keyed |
| IDS_SETTINGS_GLIC_OS_WIDGET_TOGGLE_SHORTCUT_EXCLUDED | Show Gemini in Chromium in Mac menu bar | Show Gemini in Delta in Mac menu bar | re-keyed |
| IDS_SETTINGS_GLIC_OS_WIDGET_TOGGLE | Show Gemini in Chromium in system tray and turn on keyboard shortcut | Show Gemini in Delta in system tray and turn on keyboard shortcut | re-keyed |
| IDS_SETTINGS_GLIC_OS_WIDGET_TOGGLE_SHORTCUT_EXCLUDED | Show Gemini in Chromium in system tray | Show Gemini in Delta in system tray | re-keyed |
| IDS_SETTINGS_GEIC_SECTION_TITLE | Gemini Enterprise in Chromium | Gemini Enterprise in Delta | re-keyed |
| IDS_SETTINGS_GEIC_ENABLED_BY_DEVICE_POLICY_TOGGLE_SUBLABEL | You can switch to the Gemini assistant originally associated with your Google Account and not managed by {DOMAIN}. Answers will no longer be grounded in files or services managed by {DOMAIN} and your chat history won’t carry over. It may not be suitable to use for work. Switching requires relaunching Chromium. | You can switch to the Gemini assistant originally associated with your Google Account and not managed by {DOMAIN}. Answers will no longer be grounded in files or services managed by {DOMAIN} and your chat history won’t carry over. It may not be suitable to use for work. Switching requires relaunching Delta. | re-keyed |
| IDS_SETTINGS_GEIC_ENABLED_BY_DEVICE_POLICY_BUTTON | Relaunch Chromium to switch | Relaunch Delta to switch | re-keyed |
| IDS_SETTINGS_GLIC_SWITCH_TO_GEIC_TOGGLE_SUBLABEL | This managed browser can use a Gemini assistant set up for work by {DOMAIN}. It can find info and provide answers grounded in the organization’s files and approved services. Using it with a personal profile may not be recommended. Chat history won’t carry over. Switching requires relaunching Chromium. | This managed browser can use a Gemini assistant set up for work by {DOMAIN}. It can find info and provide answers grounded in the organization’s files and approved services. Using it with a personal profile may not be recommended. Chat history won’t carry over. Switching requires relaunching Delta. | re-keyed |
| IDS_OMNIBOX_EVERYWHERE_STATUS_ICON_MENU_TOGGLE | Open Search with Chromium | Open Search with Delta | re-keyed |
| IDS_OMNIBOX_EVERYWHERE_STATUS_ICON_MENU_TOGGLE | Open search with Chromium | Open search with Delta | re-keyed |
| IDS_OMNIBOX_EVERYWHERE_STATUS_ICON_TOOLTIP | Search with Chromium | Search with Delta | re-keyed |
| IDS_OMNIBOX_EVERYWHERE_PROFILE_TOOLTIP | Chromium profile | Delta profile | re-keyed |
| IDS_OMNIBOX_EVERYWHERE_NAME | Search with Chromium | Search with Delta | re-keyed |
| IDS_OMNIBOX_EVERYWHERE_NAME_BETA | Search with Chromium Beta | Search with Delta Beta | re-keyed |
| IDS_OMNIBOX_EVERYWHERE_NAME_DEV | Search with Chromium Dev | Search with Delta Dev | re-keyed |
| IDS_OMNIBOX_EVERYWHERE_NAME_CANARY | Search with Chromium Canary | Search with Delta Canary | re-keyed |
| IDS_SETTINGS_OMNIBOX_EVERYWHERE_TOGGLE | Show search with Chromium in Mac menu bar and turn on keyboard shortcut | Show search with Delta in Mac menu bar and turn on keyboard shortcut | re-keyed |
| IDS_SETTINGS_OMNIBOX_EVERYWHERE_TOGGLE | Show search with Chromium in system tray and turn on keyboard shortcut | Show search with Delta in system tray and turn on keyboard shortcut | re-keyed |
| IDS_SETTINGS_OMNIBOX_EVERYWHERE_TOGGLE_SUBLABEL | Search and ask questions from anywhere, even if Chromium is minimized. Allows Chromium to run in the background. | Search and ask questions from anywhere, even if Delta is minimized. Allows Delta to run in the background. | re-keyed |
| IDS_SETTINGS_OMNIBOX_EVERYWHERE_SHOW_SHORTCUTS_TITLE | Show Chromium site shortcuts | Show Delta site shortcuts | re-keyed |
| IDS_LOOMNIBOX_FRE_TITLE | Search with Chromium from anywhere | Search with Delta from anywhere | re-keyed |
| IDS_LOOMNIBOX_FRE_LENS_SECONDARY | Ask about content outside of Chromium, like other apps or files | Ask about content outside of Delta, like other apps or files | re-keyed |
| IDS_LOOMNIBOX_FRE_TO_SEARCH_OR_CUSTOMIZE | to search with Chromium or customize in {BEGIN_LINK}Settings{END_LINK} | to search with Delta or customize in {BEGIN_LINK}Settings{END_LINK} | re-keyed |
| IDS_LOOMNIBOX_FRE_REMINDER_TO_SEARCH | to search with Chromium. | to search with Delta. | re-keyed |
| IDS_SETTINGS_GLIC_OS_WIDGET_TOGGLE_SUBLABEL | Easy access to use Gemini in Chromium across your device, even if Chromium is minimized. | Easy access to use Gemini in Delta across your device, even if Delta is minimized. | re-keyed |
| IDS_SETTINGS_GLIC_KEYBOARD_SHORTCUT_SUBLABEL | Open Gemini in Chromium with a keyboard shortcut. | Open Gemini in Delta with a keyboard shortcut. | re-keyed |
| IDS_SETTINGS_GLIC_NAVIGATION_SHORTCUT_SUBLABEL | Use your keyboard to navigate between Gemini in Chromium and your open tab. | Use your keyboard to navigate between Gemini in Delta and your open tab. | re-keyed |
| IDS_SETTINGS_GLIC_KEEP_SIDEPANEL_OPEN_ON_NEW_TABS_SUBLABEL | If Gemini in Chromium is open, the side panel stays open when creating new tabs | If Gemini in Delta is open, the side panel stays open when creating new tabs | re-keyed |
| IDS_SETTINGS_GLIC_SELECTION_SHORTCUT_SUBLABEL | To select part of the screen in Gemini in Chromium, use keyboard shortcut. | To select part of the screen in Gemini in Delta, use keyboard shortcut. | re-keyed |
| IDS_PROFILE_PICKER_MAIN_VIEW_TITLE_GLIC | Choose a Chromium profile to use with {START_GLIC_STYLING}Glic{END_GLIC_STYLING} | Choose a Delta profile to use with {START_GLIC_STYLING}Glic{END_GLIC_STYLING} | re-keyed |
| IDS_PROFILE_PICKER_MAIN_VIEW_TITLE_GLIC_NO_PROFILE | Sign into Chromium with your Google Account to use {START_GLIC_STYLING}Glic{END_GLIC_STYLING} | Sign into Delta with your Google Account to use {START_GLIC_STYLING}Glic{END_GLIC_STYLING} | re-keyed |
| IDS_PROFILE_PICKER_MAIN_VIEW_SUBTITLE_GLIC | Select the Chromium profile linked to your Google Account to personalize your Glic experience | Select the Delta profile linked to your Google Account to personalize your Glic experience | re-keyed |
| IDS_PROFILE_PICKER_MAIN_VIEW_SUBTITLE_GLIC_NO_PROFILE | To add a new profile and use it with Glic, sign in to Chromium with a Google Account. {BEGIN_LINK}Learn how to sign in to Chromium{END_LINK} | To add a new profile and use it with Glic, sign in to Delta with a Google Account. {BEGIN_LINK}Learn how to sign in to Delta{END_LINK} | re-keyed |
| IDS_PROFILE_PICKER_ADD_PROFILE_HELPER_GLIC | To add a new profile and use it with Glic, sign in to Chromium with a different Google Account. {BEGIN_LINK}Learn how to add a new Chromium profile{END_LINK} | To add a new profile and use it with Glic, sign in to Delta with a different Google Account. {BEGIN_LINK}Learn how to add a new Delta profile{END_LINK} | re-keyed |
| IDS_GLIC_CONTEXTUAL_CUEING_ANNOUNCEMENT | To open Gemini in Chromium, press {GLOBAL_HOTKEY} | To open Gemini in Delta, press {GLOBAL_HOTKEY} | re-keyed |
| IDS_EXTENSION_INSTALLED_PROMO_EXPLICIT_SIGNIN_MESSAGE | To get this extension and more on all your computers, sign in to Chromium | To get this extension and more on all your computers, sign in to Delta | re-keyed |
| IDS_BOOKMARK_INSTALLED_PROMO_EXPLICIT_SIGNIN_MESSAGE | To get this bookmark and more on all your devices, sign in to Chromium | To get this bookmark and more on all your devices, sign in to Delta | re-keyed |
| IDS_BOOKMARK_INSTALLED_BUBBLE_PROMO_EXPLICIT_SIGNIN_MESSAGE | To get your bookmarks and more on all your devices, sign in to Chromium. This bookmark will be saved in your Google Account after you sign in. | To get your bookmarks and more on all your devices, sign in to Delta. This bookmark will be saved in your Google Account after you sign in. | re-keyed |
| IDS_DICE_MIGRATION_CONFIRMATION_TOAST_MESSAGE | You now have more features available in Chromium | You now have more features available in Delta | re-keyed |
| IDS_PROFILE_MENU_ACCOUNT_SETTINGS_BUTTON | Your Account in Chromium | Your Account in Delta | re-keyed |
| IDS_PROFILE_MENU_ACCOUNT_SETTINGS_BUTTON | Your account in Chromium | Your account in Delta | re-keyed |
| IDS_DICTATION_ONBOARDING_TITLE | Turn your spoken thoughts into polished text with Chromium | Turn your spoken thoughts into polished text with Delta | re-keyed |
| IDS_DICTATION_ONBOARDING_BULLET_MICROPHONE | Chromium will use your microphone to capture your voice and fill in text fields with cleaned up text. | Delta will use your microphone to capture your voice and fill in text fields with cleaned up text. | re-keyed |
| IDS_IOS_DESKTOP_ESB_PROMO_BUBBLE_DESCRIPTION_REMINDER | Stay safer on the go with Enhanced Safe Browsing on Chromium for iOS | Stay safer on the go with Enhanced Safe Browsing on Delta for iOS | re-keyed |
| IDS_IOS_DESKTOP_ESB_PROMO_BUBBLE_TITLE_QR | Extend Enhanced Safe Browsing with Chromium on your phone | Extend Enhanced Safe Browsing with Delta on your phone | re-keyed |
| IDS_IOS_DESKTOP_PASSWORD_PROMO_BUBBLE_FOOTER_DESCRIPTION_REMINDER | Sign in faster to sites using saved passwords for Chromium on iOS | Sign in faster to sites using saved passwords for Delta on iOS | re-keyed |
| IDS_IOS_DESKTOP_PASSWORD_PROMO_BUBBLE_FOOTER_TITLE | Use your passwords with Chromium on your phone | Use your passwords with Delta on your phone | re-keyed |
| IDS_IOS_DESKTOP_PROMO_BUBBLE_BUTTON_ACCEPT_QR | Get the Chromium App | Get the Delta App | re-keyed |
| IDS_IOS_DESKTOP_PROMO_BUBBLE_BUTTON_ACCEPT_QR | Get the Chromium app | Get the Delta app | re-keyed |
| IDS_IOS_DESKTOP_PROMO_QR_CODE_ALT_TEXT | QR code to download Chromium browser on mobile devices | QR code to download Delta browser on mobile devices | re-keyed |
| IDS_IOS_DESKTOP_PROMO_REMINDER_CONFIRMATION | You'll see a prompt to try {FEATURE_NAME} next time you open Chromium iOS. | You'll see a prompt to try {FEATURE_NAME} next time you open Delta iOS. | re-keyed |
| IDS_IOS_DESKTOP_PASSWORD_PROMO_REMINDER_CONFIRMATION | Next time you open Chromium on your {DEVICE_TYPE}, you'll see a prompt to use Google Password Manager. | Next time you open Delta on your {DEVICE_TYPE}, you'll see a prompt to use Google Password Manager. | re-keyed |
| IDS_IOS_DESKTOP_LENS_PROMO_BUBBLE_DESCRIPTION_REMINDER | Shop, translate and identify what you see with your camera on the Chromium iOS app | Shop, translate and identify what you see with your camera on the Delta iOS app | re-keyed |
| IDS_IOS_DESKTOP_LENS_PROMO_BUBBLE_TITLE_QR | Try Google Lens with Chromium on your phone | Try Google Lens with Delta on your phone | re-keyed |
| IDS_IOS_DESKTOP_PASSWORD_PROMO_BUBBLE_FOOTER_DESCRIPTION_QR | To use your saved passwords, follow the QR code, download Chromium for iOS and sign in to your Google Account | To use your saved passwords, follow the QR code, download Delta for iOS and sign in to your Google Account | re-keyed |
| IDS_IOS_DESKTOP_PRICE_TRACKING_DESCRIPTION_QR | Download Chromium on your phone to track prices and get alerts when the price drops on any site | Download Delta on your phone to track prices and get alerts when the price drops on any site | re-keyed |
| IDS_IOS_DESKTOP_PRICE_TRACKING_PROMO_BUBBLE_TITLE_QR | Get price tracking alerts with Chromium on your phone | Get price tracking alerts with Delta on your phone | re-keyed |
| IDS_IOS_DESKTOP_PRICE_TRACKING_REMINDER_CONFIRMATION | Next time you open Chromium on your {DEVICE_TYPE}, you’ll see a prompt to enable price tracking alerts. | Next time you open Delta on your {DEVICE_TYPE}, you’ll see a prompt to enable price tracking alerts. | re-keyed |
| IDS_IOS_DESKTOP_TAB_GROUPS_PROMO_BUBBLE_DESCRIPTION_QR | Download Chromium on your phone to open or create new tab groups on the go. | Download Delta on your phone to open or create new tab groups on the go. | re-keyed |
| IDS_IOS_DESKTOP_TAB_GROUPS_REMINDER_CONFIRMATION | Next time you open Chromium on your {DEVICE_TYPE}, you’ll see a prompt to use tab groups. | Next time you open Delta on your {DEVICE_TYPE}, you’ll see a prompt to use tab groups. | re-keyed |
| IDS_IOS_DESKTOP_AI_PROMO_BUBBLE_DESCRIPTION_QR | Scan the QR code with your phone to download Chromium and sign in to your Google Account. | Scan the QR code with your phone to download Delta and sign in to your Google Account. | re-keyed |
| IDS_IOS_DESKTOP_AI_PROMO_BUBBLE_TITLE_QR | Use Google's best AI tools with the Chromium app on your phone | Use Google's best AI tools with the Delta app on your phone | re-keyed |
| IDS_IOS_DESKTOP_AI_PROMO_BUBBLE_DESCRIPTION_REMINDER | Take your favorite Google AI tools on the go with Chromium on iOS. | Take your favorite Google AI tools on the go with Delta on iOS. | re-keyed |
| IDS_IOS_DESKTOP_AI_PROMO_BUBBLE_TITLE_REMINDER | Get the power of AI when you use the Chromium app on your {DEVICE_TYPE} | Get the power of AI when you use the Delta app on your {DEVICE_TYPE} | re-keyed |
| IDS_IOS_DESKTOP_AI_PROMO_NOTIFICATION_BODY | Use the Chromium app to take the best AI tools on the go | Use the Delta app to take the best AI tools on the go | re-keyed |
| IDS_IOS_DESKTOP_BEST_OF_GOOGLE_PROMO_BUBBLE_DESCRIPTION_QR | Scan the QR code with your phone to download Chromium and sign in to your Google Account. | Scan the QR code with your phone to download Delta and sign in to your Google Account. | re-keyed |
| IDS_IOS_DESKTOP_BEST_OF_GOOGLE_PROMO_BUBBLE_TITLE_QR | Get the best of Google with the Chromium app on your phone | Get the best of Google with the Delta app on your phone | re-keyed |
| IDS_IOS_DESKTOP_BEST_OF_GOOGLE_PROMO_BUBBLE_DESCRIPTION_REMINDER | Seamlessly work with your favorite apps like Google Drive and YouTube on the go with Chromium. | Seamlessly work with your favorite apps like Google Drive and YouTube on the go with Delta. | re-keyed |
| IDS_IOS_DESKTOP_BEST_OF_GOOGLE_PROMO_BUBBLE_TITLE_REMINDER | Get the best of Google with the Chromium app on your {DEVICE_TYPE} | Get the best of Google with the Delta app on your {DEVICE_TYPE} | re-keyed |
| IDS_IOS_DESKTOP_BEST_OF_GOOGLE_PROMO_NOTIFICATION_BODY | Access all of your Google favorites with Chromium on your {DEVICE_TYPE} | Access all of your Google favorites with Delta on your {DEVICE_TYPE} | re-keyed |
| IDS_IOS_DESKTOP_SAFETY_PROMO_BUBBLE_DESCRIPTION_QR | Scan the QR code with your phone to download Chromium and sign in to your Google Account. | Scan the QR code with your phone to download Delta and sign in to your Google Account. | re-keyed |
| IDS_IOS_DESKTOP_SAFETY_PROMO_BUBBLE_TITLE_QR | Get Google's best safety features on the go, with the Chromium app on your phone | Get Google's best safety features on the go, with the Delta app on your phone | re-keyed |
| IDS_IOS_DESKTOP_SAFETY_PROMO_BUBBLE_DESCRIPTION_REMINDER | Get Google’s best safety features on the go with Chromium. | Get Google’s best safety features on the go with Delta. | re-keyed |
| IDS_IOS_DESKTOP_SAFETY_PROMO_BUBBLE_TITLE_REMINDER | Take the safety of Google on the go with the Chromium app on your {DEVICE_TYPE} | Take the safety of Google on the go with the Delta app on your {DEVICE_TYPE} | re-keyed |
| IDS_IOS_DESKTOP_SAFETY_PROMO_NOTIFICATION_BODY | Use the Chromium app to take the safety of Google on the go | Use the Delta app to take the safety of Google on the go | re-keyed |
| IDS_IOS_DESKTOP_SHOPPING_PROMO_BUBBLE_DESCRIPTION_QR | Scan the QR code with your phone to download Chromium and sign in to your Google Account. | Scan the QR code with your phone to download Delta and sign in to your Google Account. | re-keyed |
| IDS_IOS_DESKTOP_SHOPPING_PROMO_BUBBLE_TITLE_QR | Get price drop alerts on items you're interested in with the Chromium app on your phone | Get price drop alerts on items you're interested in with the Delta app on your phone | re-keyed |
| IDS_IOS_DESKTOP_SHOPPING_PROMO_BUBBLE_DESCRIPTION_REMINDER | Discover products with your camera, track price drops and more on the go with Chromium on iOS. | Discover products with your camera, track price drops and more on the go with Delta on iOS. | re-keyed |
| IDS_IOS_DESKTOP_SHOPPING_PROMO_BUBBLE_TITLE_REMINDER | Get more out of online shopping when you use the Chromium app on your {DEVICE_TYPE} | Get more out of online shopping when you use the Delta app on your {DEVICE_TYPE} | re-keyed |
| IDS_IOS_DESKTOP_SHOPPING_PROMO_NOTIFICATION_BODY | Use the Chromium app to take the best shopping tools on the go | Use the Delta app to take the best shopping tools on the go | re-keyed |
| IDS_IOS_DESKTOP_YOUR_CHROME_PROMO_BUBBLE_DESCRIPTION_QR | Scan the QR code with your phone to download Chromium and sign in to your Google Account. | Scan the QR code with your phone to download Delta and sign in to your Google Account. | re-keyed |
| IDS_IOS_DESKTOP_YOUR_CHROME_PROMO_BUBBLE_TITLE_QR | Take your passwords, tabs and more on the go with the Chromium app on your phone | Take your passwords, tabs and more on the go with the Delta app on your phone | re-keyed |
| IDS_IOS_DESKTOP_YOUR_CHROME_PROMO_BUBBLE_DESCRIPTION_REMINDER | Pick up right where you left off with Chromium on iOS. | Pick up right where you left off with Delta on iOS. | re-keyed |
| IDS_IOS_DESKTOP_YOUR_CHROME_PROMO_BUBBLE_TITLE_REMINDER | Take your passwords, tabs and more on the go with the Chromium app on your {DEVICE_TYPE} | Take your passwords, tabs and more on the go with the Delta app on your {DEVICE_TYPE} | re-keyed |
| IDS_IOS_DESKTOP_YOUR_CHROME_PROMO_NOTIFICATION_BODY | Use the Chromium app to keep browsing on the go | Use the Delta app to keep browsing on the go | re-keyed |
| IDS_DEFAULT_SEARCH_ENGINE_RESET_NOTIFICATION_BODY | Your search engine was changed from outside of Chromium. To protect you, Chromium reset it to its original default. {LEARN_MORE_LINK} | Your search engine was changed from outside of Delta. To protect you, Delta reset it to its original default. {LEARN_MORE_LINK} | re-keyed |
| IDS_JS_OPTIMIZATION_BUBBLE_BODY_NON_POLICY_BODY | For security, Chromium turns off JavaScript optimization when you visit a site for the first time.&#xA; If this page isn’t working as expected, try allowing optimization. | For security, Delta turns off JavaScript optimization when you visit a site for the first time.&#xA; If this page isn’t working as expected, try allowing optimization. | re-keyed |
| IDS_SEND_TAB_TO_SELF_SIGN_IN_PROMO_TITLE | Sign in to Chromium | Sign in to Delta | re-keyed |
| IDS_SEND_TAB_TO_SELF_SIGN_IN_PROMO_BUTTON_LABEL | Sign in to Chromium | Sign in to Delta | re-keyed |
| IDS_SEND_TAB_TO_SELF_NO_TARGET_DEVICE_LABEL | To send this tab to another device, sign in to Chromium there | To send this tab to another device, sign in to Delta there | re-keyed |
| IDS_CONTEXT_MENU_SEND_TAB_TO_SELF_SIGN_IN | Sign in to Chromium | Sign in to Delta | re-keyed |
| IDS_CONTEXT_MENU_SEND_TAB_TO_SELF_SIGN_IN | Sign In to Chromium | Sign In to Delta | re-keyed |
| IDS_ENTERPRISE_DEVICE_SIGNALS_DISCLAIMER_TITLE | Your work secured on Chromium | Your work secured on Delta | re-keyed |
| IDS_ENTERPRISE_DEVICE_SIGNALS_DISCLAIMER_SUBTITLE | To secure your work on Chromium, your organization will be able to view or manage certain information when you’re signed-in to Chromium. | To secure your work on Delta, your organization will be able to view or manage certain information when you’re signed-in to Delta. | re-keyed |
| IDS_CONTEXTUAL_TASKS_MENU_SIGN_IN_TO_CHROME | Sign in to Chromium | Sign in to Delta | re-keyed |

### chrome/app/settings_chromium_strings.grdp (121 messages)

| Name | Old text | New text | Translations |
|---|---|---|---|
| IDS_RELAUNCH_CONFIRMATION_DIALOG_TITLE | Relaunch Chromium? | Relaunch Delta? | re-keyed |
| IDS_SETTINGS_ABOUT_PROGRAM | About Chromium | About Delta | re-keyed |
| IDS_SETTINGS_GET_HELP_USING_CHROME | Get help with Chromium | Get help with Delta | re-keyed |
| IDS_SETTINGS_UPGRADE_UPDATING | Updating Chromium | Updating Delta | re-keyed |
| IDS_SETTINGS_UPGRADE_UPDATING_PERCENT | Updating Chromium ({PROGRESS_PERCENT}) | Updating Delta ({PROGRESS_PERCENT}) | re-keyed |
| IDS_SETTINGS_UPGRADE_SUCCESSFUL_RELAUNCH | Nearly up to date! Relaunch Chromium to finish updating. | Nearly up to date! Relaunch Delta to finish updating. | re-keyed |
| IDS_SETTINGS_UPGRADE_UP_TO_DATE | Chromium is up to date | Delta is up to date | re-keyed |
| IDS_SETTINGS_SIGNED_OUT_USER_LABEL | To check if your passwords are safe from data breaches and other security issues, {BEGIN_LINK}sign in to Chromium{END_LINK}. | To check if your passwords are safe from data breaches and other security issues, {BEGIN_LINK}sign in to Delta{END_LINK}. | re-keyed |
| IDS_SETTINGS_AUTOFILL_AI_WHEN_ON_USE_TO_FILL | Later, Chromium can ask if you want to use saved info to autofill forms for you | Later, Delta can ask if you want to use saved info to autofill forms for you | re-keyed |
| IDS_SETTINGS_DEFAULT_BROWSER_DEFAULT | Chromium is your default browser | Delta is your default browser | re-keyed |
| IDS_SETTINGS_DEFAULT_BROWSER_DEFAULT_THANK_YOU | Thanks for choosing Chromium as your default browser! | Thanks for choosing Delta as your default browser! | re-keyed |
| IDS_SETTINGS_DEFAULT_BROWSER_MAKE_DEFAULT | Make Chromium the default browser | Make Delta the default browser | re-keyed |
| IDS_SETTINGS_DEFAULT_BROWSER_MAKE_DEFAULT_USER_VALUE | You can use Chromium anytime you click links in messages, documents, and other apps | You can use Delta anytime you click links in messages, documents, and other apps | re-keyed |
| IDS_SETTINGS_DEFAULT_BROWSER_MAKE_DEFAULT_AND_PIN | Make Chromium the default browser and pin to the taskbar | Make Delta the default browser and pin to the taskbar | re-keyed |
| IDS_SETTINGS_DEFAULT_BROWSER_MAKE_DEFAULT_AND_PIN_USER_VALUE | You can use Chromium anytime you click links in messages, documents, and other apps. It will also be pinned to your taskbar. | You can use Delta anytime you click links in messages, documents, and other apps. It will also be pinned to your taskbar. | re-keyed |
| IDS_SETTINGS_DEFAULT_BROWSER_ERROR | Chromium cannot determine or set the default browser | Delta cannot determine or set the default browser | re-keyed |
| IDS_SETTINGS_DEFAULT_BROWSER_SECONDARY | This is a secondary installation of Chromium, and cannot be made your default browser. | This is a secondary installation of Delta, and cannot be made your default browser. | re-keyed |
| IDS_SETTINGS_PRELOAD_PAGES_STANDARD_PRELOADING_WHEN_ON_BULLET_TWO | Chromium preloads pages you're likely to visit, so that they load more quickly when you visit them | Delta preloads pages you're likely to visit, so that they load more quickly when you visit them | re-keyed |
| IDS_SETTINGS_PRELOAD_PAGES_EXTENDED_PRELOADING_WHEN_ON_BULLET_TWO | Chromium preloads even more pages that you're likely to visit, so that they load more quickly when you visit them | Delta preloads even more pages that you're likely to visit, so that they load more quickly when you visit them | re-keyed |
| IDS_SETTINGS_PRELOAD_PAGES_EXTENDED_PRELOADING_THINGS_TO_CONSIDER_BULLET_TWO | When a site asks to privately preload links on their page, Chromium uses Google servers. This hides your identity from the preloaded site, but Google learns what sites get preloaded. | When a site asks to privately preload links on their page, Delta uses Google servers. This hides your identity from the preloaded site, but Google learns what sites get preloaded. | re-keyed |
| IDS_SETTINGS_PRELOAD_PAGES_THINGS_TO_CONSIDER_BULLET_ONE | If you allow cookies, Chromium may use them when preloading | If you allow cookies, Delta may use them when preloading | re-keyed |
| IDS_SETTINGS_SPELLING_PREF_DESC | To fix spelling errors, Chromium sends the text you type in text fields to Google | To fix spelling errors, Delta sends the text you type in text fields to Google | re-keyed |
| IDS_SETTINGS_RESTART_TO_APPLY_CHANGES | To apply your changes, relaunch Chromium | To apply your changes, relaunch Delta | re-keyed |
| IDS_SETTINGS_SIGNIN_ALLOWED | Allow Chromium sign-in | Allow Delta sign-in | re-keyed |
| IDS_SETTINGS_SIGNIN_ALLOWED_DESC | By turning this off, you can sign in to Google sites like Gmail without signing in to Chromium | By turning this off, you can sign in to Google sites like Gmail without signing in to Delta | re-keyed |
| IDS_SETTINGS_SIGNIN_ALLOWED_DESC_2 | Shows prompts to sign in to Chromium | Shows prompts to sign in to Delta | re-keyed |
| IDS_SETTINGS_SITE_SETTINGS_PDFS_BLOCKED | Open PDFs in Chromium | Open PDFs in Delta | re-keyed |
| IDS_SETTINGS_SITE_SITE_DETAILS_CAMERA_BLOCKED_BY_OS | To use your camera, give Chromium access in {BEGIN_LINK}system settings{END_LINK} | To use your camera, give Delta access in {BEGIN_LINK}system settings{END_LINK} | re-keyed |
| IDS_SETTINGS_SITE_SITE_DETAILS_MICROPHONE_BLOCKED_BY_OS | To use your microphone, give Chromium access in {BEGIN_LINK}system settings{END_LINK} | To use your microphone, give Delta access in {BEGIN_LINK}system settings{END_LINK} | re-keyed |
| IDS_SETTINGS_SITE_SITE_DETAILS_LOCATION_BLOCKED_BY_OS | To use your location, give Chromium access in {BEGIN_LINK}system settings{END_LINK} | To use your location, give Delta access in {BEGIN_LINK}system settings{END_LINK} | re-keyed |
| IDS_SETTINGS_SITE_SETTINGS_CAMERA_BLOCKED_BY_OS | To use your camera on these sites, give Chromium access in {BEGIN_LINK}system settings{END_LINK} | To use your camera on these sites, give Delta access in {BEGIN_LINK}system settings{END_LINK} | re-keyed |
| IDS_SETTINGS_SITE_SETTINGS_LOCATION_BLOCKED_BY_OS | To use your location on these sites, give Chromium access in {BEGIN_LINK}system settings{END_LINK} | To use your location on these sites, give Delta access in {BEGIN_LINK}system settings{END_LINK} | re-keyed |
| IDS_SETTINGS_SITE_SETTINGS_MIC_BLOCKED_BY_OS | To use your microphone on these sites, give Chromium access in {BEGIN_LINK}system settings{END_LINK} | To use your microphone on these sites, give Delta access in {BEGIN_LINK}system settings{END_LINK} | re-keyed |
| IDS_SETTINGS_SITE_DATA_PAGE_CLEAR_ON_EXIT_WITH_EXCEPTION_RADIO_SUBLABEL | Sites will probably work as expected. You'll be signed out of most sites when you close all Chromium windows, except your Google Account if you're signed in to Chromium. | Sites will probably work as expected. You'll be signed out of most sites when you close all Delta windows, except your Google Account if you're signed in to Delta. | re-keyed |
| IDS_SETTINGS_SITE_DATA_PAGE_DELETE_ON_EXIT_EXCEPTIONS_SUB_HEADING | Always delete site data from your device when you close Chromium | Always delete site data from your device when you close Delta | re-keyed |
| IDS_SETTINGS_PRIVACY_GUIDE_PROMO_BODY | Review key privacy and security controls in Chromium | Review key privacy and security controls in Delta | re-keyed |
| IDS_SETTINGS_PRIVACY_GUIDE_SAFE_BROWSING_CARD_STANDARD_PROTECTION_FEATURE_DESCRIPTION2 | Checks URLs with a list of unsafe sites stored in Chromium | Checks URLs with a list of unsafe sites stored in Delta | re-keyed |
| IDS_SETTINGS_PRIVACY_GUIDE_SAFE_BROWSING_CARD_STANDARD_PROTECTION_PRIVACY_DESCRIPTION1 | If a site tries to steal your password, or when you download a harmful file, Chromium may also send URLs, including bits of page content, to Safe Browsing | If a site tries to steal your password, or when you download a harmful file, Delta may also send URLs, including bits of page content, to Safe Browsing | re-keyed |
| IDS_SETTINGS_PRIVACY_GUIDE_COMPLETION_CARD_WAA_SUB_LABEL | Choose whether to include Chromium history for more personalized experiences in Google services | Choose whether to include Delta history for more personalized experiences in Google services | re-keyed |
| IDS_SETTINGS_PRIVACY_GUIDE_MSBB_FEATURE_DESCRIPTION3 | If you also save your bookmarks in your Google Account, you can track product prices in Chromium and get notified when the price drops | If you also save your bookmarks in your Google Account, you can track product prices in Delta and get notified when the price drops | re-keyed |
| IDS_SETTINGS_PRIVACY_GUIDE_MSBB_PRIVACY_DESCRIPTION2 | If you also share Chromium usage reports, those reports include the URLs you visit | If you also share Delta usage reports, those reports include the URLs you visit | re-keyed |
| IDS_SETTINGS_SAFETY_CHECK_UNUSED_SITE_PERMISSIONS_SETTING_SUBLABEL | To protect your data, let Chromium remove permissions from sites you haven't visited recently. Doesn't stop notifications. | To protect your data, let Delta remove permissions from sites you haven't visited recently. Doesn't stop notifications. | re-keyed |
| IDS_SETTINGS_SAFETY_CHECK_UNUSED_SITE_PERMISSIONS_AND_NOTIFICATIONS_SETTING_SUBLABEL | To protect your data, let Chromium remove permissions from sites you haven't visited recently. | To protect your data, let Delta remove permissions from sites you haven't visited recently. | re-keyed |
| IDS_SETTINGS_SAFEBROWSING_ENHANCED_BULLET_TWO | Keeps you safe on Chromium and may be used to improve your security in other Google apps when you are signed in | Keeps you safe on Delta and may be used to improve your security in other Google apps when you are signed in | re-keyed |
| IDS_SETTINGS_SAFEBROWSING_STANDARD_BULLET_TWO | Checks URLs with a list of unsafe sites stored in Chromium. If a site tries to steal your password, or when you download a harmful file, Chromium may also send URLs, including bits of page content, to Safe Browsing. | Checks URLs with a list of unsafe sites stored in Delta. If a site tries to steal your password, or when you download a harmful file, Delta may also send URLs, including bits of page content, to Safe Browsing. | re-keyed |
| IDS_SETTINGS_SAFEBROWSING_ENHANCED_WHEN_ON_BULLET_ONE | Warns you about dangerous sites, even ones Google didn't know about before, by analyzing more data from sites than standard protection. You can choose to skip Chromium warnings. | Warns you about dangerous sites, even ones Google didn't know about before, by analyzing more data from sites than standard protection. You can choose to skip Delta warnings. | re-keyed |
| IDS_SETTINGS_SAFEBROWSING_ENHANCED_LEARN_MORE_LABEL | Learn more about {BEGIN_LINK}how Chromium keeps your data private{END_LINK} | Learn more about {BEGIN_LINK}how Delta keeps your data private{END_LINK} | re-keyed |
| IDS_SETTINGS_SECURE_DNS_DESCRIPTION | Make it harder for people with access to your internet traffic to see which sites you visit. Chromium uses a secure connection to look up a site's IP address in the DNS (Domain Name System). | Make it harder for people with access to your internet traffic to see which sites you visit. Delta uses a secure connection to look up a site's IP address in the DNS (Domain Name System). | re-keyed |
| IDS_SETTINGS_SYNC_DISCONNECT_DELETE_PROFILE_WARNING_WITH_COUNTS_SINGULAR | This will delete 1 item from this device. To retrieve your data later, sign in to Chromium as {USER_EMAIL}. | This will delete 1 item from this device. To retrieve your data later, sign in to Delta as {USER_EMAIL}. | re-keyed |
| IDS_SETTINGS_SYNC_DISCONNECT_DELETE_PROFILE_WARNING_WITH_COUNTS_PLURAL | This will delete {ITEMS_COUNT} items from this device. To retrieve your data later, sign in to Chromium as {USER_EMAIL}. | This will delete {ITEMS_COUNT} items from this device. To retrieve your data later, sign in to Delta as {USER_EMAIL}. | re-keyed |
| IDS_SETTINGS_SYNC_DISCONNECT_DELETE_PROFILE_WARNING_WITHOUT_COUNTS | This will delete your browsing data from this device. To retrieve your data later, sign in to Chromium as {USER_EMAIL}. | This will delete your browsing data from this device. To retrieve your data later, sign in to Delta as {USER_EMAIL}. | re-keyed |
| IDS_SETTINGS_CUSTOMIZE_YOUR_CHROME_PROFILE | Customize your Chromium profile | Customize your Delta profile | re-keyed |
| IDS_SETTING_NAME_YOUR_PROFILE | Name your Chromium profile | Name your Delta profile | re-keyed |
| IDS_SETTINGS_PEOPLE_SIGN_IN_PROMPT_SECONDARY_WITH_ACCOUNT | Sync and personalize Chromium across your devices | Sync and personalize Delta across your devices | re-keyed |
| IDS_SETTINGS_PEOPLE_EXPLICIT_SIGN_IN_PROMPT_SECONDARY_WITH_NO_ACCOUNT | To get your passwords and more on all your devices, sign in to Chromium | To get your passwords and more on all your devices, sign in to Delta | re-keyed |
| IDS_SETTINGS_PEOPLE_EXPLICIT_SIGN_IN_PROMPT_SECONDARY_WITH_NO_ACCOUNT_WITH_BOOKMARKS | To get your passwords, bookmarks, and more on all your devices, sign in to Chromium | To get your passwords, bookmarks, and more on all your devices, sign in to Delta | re-keyed |
| IDS_SETTINGS_PEOPLE_ACCOUNT_AWARE_SIGNIN_ACCOUNT_ROW_TITLE | Your Chromium | Your Delta | re-keyed |
| IDS_SETTINGS_ACCOUNT_MANAGER_DESCRIPTION_V2 | You can manage your signed-in Google Accounts. Your Google Accounts are used for Chromium browser, Play Store, Gmail, and more. If you want to add an account for someone else, like a family member, add a new person to your {DEVICE_TYPE} instead. {LINK_BEGIN}Learn more{LINK_END} | You can manage your signed-in Google Accounts. Your Google Accounts are used for Delta browser, Play Store, Gmail, and more. If you want to add an account for someone else, like a family member, add a new person to your {DEVICE_TYPE} instead. {LINK_BEGIN}Learn more{LINK_END} | re-keyed |
| IDS_SETTINGS_SIGNIN_CHROME_SIGNIN_OPTIONS_TITLE | Sign in to Chromium when you sign in to other Google services | Sign in to Delta when you sign in to other Google services | re-keyed |
| IDS_SETTINGS_SIGNIN_CHROME_SIGNIN_OPTIONS_DESC | When signing into Google services like Gmail or Youtube with {USER_EMAIL}, you can automatically sign in to Chromium with the same account | When signing into Google services like Gmail or Youtube with {USER_EMAIL}, you can automatically sign in to Delta with the same account | re-keyed |
| IDS_SETTINGS_PEOPLE_SIGNIN_SECTION_SIGNED_OUT_TITLE | Make Chromium your own | Make Delta your own | re-keyed |
| IDS_SETTINGS_SYNC_DATA_ENCRYPTED_TEXT | For added security, Chromium will encrypt your data. | For added security, Delta will encrypt your data. | re-keyed |
| IDS_SETTINGS_SYNC_DISCONNECT_TITLE | Sign out of Chromium? | Sign out of Delta? | re-keyed |
| IDS_SETTINGS_SUGGEST_PREF_DESC | When you type in the address bar or search box, Chromium sends what you type to your default search engine to get better suggestions. This is off in Incognito. | When you type in the address bar or search box, Delta sends what you type to your default search engine to get better suggestions. This is off in Incognito. | re-keyed |
| IDS_SETTINGS_SEARCH_AGGREGATOR_PREF_DESC | When you type in the address bar or search box, Chromium sends what you type to your organization's search, AI, and agent tools to get suggestions. | When you type in the address bar or search box, Delta sends what you type to your organization's search, AI, and agent tools to get suggestions. | re-keyed |
| IDS_SETTINGS_PERSONALIZE_GOOGLE_SERVICES_DESC | To get personalization, include Chromium in Web &#38; App Activity | To get personalization, include Delta in Web &#38; App Activity | re-keyed |
| IDS_SETTINGS_PERSONALIZE_GOOGLE_SERVICES_DESC_WITH_LINKED_SERVICES | To get personalization and other features, include Chromium in Web &#38; App Activity and linked Google services | To get personalization and other features, include Delta in Web &#38; App Activity and linked Google services | re-keyed |
| IDS_SETTINGS_PERSONALIZE_GOOGLE_SERVICES_LINKED_SERVICES_DESC | Link Chromium and other Google services for personalization and other purposes | Link Delta and other Google services for personalization and other purposes | re-keyed |
| IDS_SETTINGS_ERROR_PASSPHRASE_USER_ERROR_DESCRIPTION | To use and save Chromium data in your Google Account, enter your passphrase | To use and save Delta data in your Google Account, enter your passphrase | re-keyed |
| IDS_SETTINGS_ERROR_TRUSTED_VAULT_USER_ERROR_DESCRIPTION | To use and save Chromium data in your Google Account, verify it's you | To use and save Delta data in your Google Account, verify it's you | re-keyed |
| IDS_SETTINGS_ERROR_UPGRADE_CLIENT_USER_ERROR_DESCRIPTION | To use and save Chromium data in your Google Account, update Chromium | To use and save Delta data in your Google Account, update Delta | re-keyed |
| IDS_SETTINGS_PENDING_STATE_DESCRIPTION | Verify it's you to use and save Chromium data in your account, {ACCOUNT_EMAIL} | Verify it's you to use and save Delta data in your account, {ACCOUNT_EMAIL} | re-keyed |
| IDS_SETTINGS_ERROR_PASSPHRASE_USER_ERROR_DESCRIPTION_WITH_EMAIL | Enter your passphrase to use and save Chromium data in your account, {USER_EMAIL} | Enter your passphrase to use and save Delta data in your account, {USER_EMAIL} | re-keyed |
| IDS_SETTINGS_SIGN_OUT | Sign out of Chromium | Sign out of Delta | re-keyed |
| IDS_SETTINGS_ACCOUNT_DATA_DASHBOARD | Chromium data in your account | Delta data in your account | re-keyed |
| IDS_SETTINGS_ENCRYPT_ACCOUNT_DATA_WITH_PASSPHRASE_LABEL | Use your {BEGIN_LINK}own passphrase{END_LINK} to encrypt all the Chromium data in your Google Account. Payment methods and addresses from Google Pay won’t be encrypted. Browsing history from Chromium won’t sync. | Use your {BEGIN_LINK}own passphrase{END_LINK} to encrypt all the Delta data in your Google Account. Payment methods and addresses from Google Pay won’t be encrypted. Browsing history from Delta won’t sync. | re-keyed |
| IDS_SETTINGS_ENCRYPT_ACCOUNT_DATA_WITH_PASSPHRASE_EXPLANATION_TEXT | Only someone with your passphrase can read your encrypted data. The passphrase is not sent to or stored by Google. If you forget your passphrase or want to change this setting, you’ll need to {BEGIN_LINK}delete the Chromium data in your account{END_LINK}. | Only someone with your passphrase can read your encrypted data. The passphrase is not sent to or stored by Google. If you forget your passphrase or want to change this setting, you’ll need to {BEGIN_LINK}delete the Delta data in your account{END_LINK}. | re-keyed |
| IDS_SETTINGS_PASSPHRASE_RESET_HINT_ACCOUNT_DATA_ENCRYPTION | If you forgot your passphrase or want to change this setting, {BEGIN_LINK}delete the Chromium data in your account{END_LINK} | If you forgot your passphrase or want to change this setting, {BEGIN_LINK}delete the Delta data in your account{END_LINK} | re-keyed |
| IDS_SETTINGS_PERFORMANCE_MEMORY_SAVER_MODE_SETTING_DESCRIPTION | Chromium frees up memory from inactive tabs. This gives active tabs and other apps more computer resources and keeps Chromium fast. Your inactive tabs automatically become active again when you go back to them. {BEGIN_LINK}Learn more about Memory Saver{END_LINK} | Delta frees up memory from inactive tabs. This gives active tabs and other apps more computer resources and keeps Delta fast. Your inactive tabs automatically become active again when you go back to them. {BEGIN_LINK}Learn more about Memory Saver{END_LINK} | re-keyed |
| IDS_SETTINGS_PERFORMANCE_BATTERY_SAVER_MODE_SETTING_DESCRIPTION | Chromium conserves battery power by limiting background activity and visual effects, such as smooth scrolling and video frame rates. {BEGIN_LINK}Learn more about Energy Saver{END_LINK} | Delta conserves battery power by limiting background activity and visual effects, such as smooth scrolling and video frame rates. {BEGIN_LINK}Learn more about Energy Saver{END_LINK} | re-keyed |
| IDS_SETTINGS_PERFORMANCE_PRELOAD_TOGGLE_SUMMARY | Chromium preloads pages which makes browsing and searching faster. {BEGIN_LINK}Learn more about preload pages{END_LINK} | Delta preloads pages which makes browsing and searching faster. {BEGIN_LINK}Learn more about preload pages{END_LINK} | re-keyed |
| IDS_SETTINGS_LANGUAGES_IS_DISPLAYED_IN_THIS_LANGUAGE | This language is used to display menus, settings, alerts, and other text in Chromium | This language is used to display menus, settings, alerts, and other text in Delta | re-keyed |
| IDS_SETTINGS_LANGUAGES_DISPLAY_IN_THIS_LANGUAGE | Display Chromium in this language | Display Delta in this language | re-keyed |
| IDS_SETTINGS_SYSTEM_BACKGROUND_APPS_LABEL | Continue running background apps when Chromium is closed | Continue running background apps when Delta is closed | re-keyed |
| IDS_SETTINGS_SYSTEM_ISOLATION_STATE_LABEL | Isolate Chromium from other apps | Isolate Delta from other apps | re-keyed |
| IDS_SETTINGS_SYSTEM_ISOLATION_STATE_SUBLABEL | Protects Chromium's memory from other applications on your computer. | Protects Delta's memory from other applications on your computer. | re-keyed |
| IDS_SETTINGS_RESET_PROFILE_FEEDBACK | Help make Chromium better by reporting the {BEGIN_LINK}current settings{END_LINK} | Help make Delta better by reporting the {BEGIN_LINK}current settings{END_LINK} | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_ENTRY_POINT_NOTHING_TO_DO | Chromium regularly checks to make sure your browser has the safest settings. We'll let you know if anything needs your review. | Delta regularly checks to make sure your browser has the safest settings. We'll let you know if anything needs your review. | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_ENTRY_POINT_HEADER | Chromium found some safety recommendations for your review | Delta found some safety recommendations for your review | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_EMPTY_STATE_MODULE_SUBHEADER | Chromium will let you know if anything needs your review | Delta will let you know if anything needs your review | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_VERSION_MODULE_UPPERCASE_NAME | Chromium update | Delta update | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_VERSION_MODULE_LOWERCASE_NAME | Chromium update | Delta update | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_PASSWORD_CHECK_SUBHEADER_NO_PASSWORDS | Chromium can check your passwords when you save them | Delta can check your passwords when you save them | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_USER_EDU_MODULE_HEADER | Learn how Chromium keeps you safe | Learn how Delta keeps you safe | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_USER_EDU_DATA_HEADER | Chromium's safety tools | Delta's safety tools | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_USER_EDU_DATA_SUBHEADER | With {BEGIN_LINK}tools from Chromium{END_LINK}, you can browse safely and stay in control | With {BEGIN_LINK}tools from Delta{END_LINK}, you can browse safely and stay in control | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_USER_EDU_INCOGNITO_HEADER | Chromium Incognito | Delta Incognito | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_USER_EDU_SAFE_BROWSING_SUBHEADER | {BEGIN_LINK}Chromium warns you{END_LINK} about unsafe sites and downloads | {BEGIN_LINK}Delta warns you{END_LINK} about unsafe sites and downloads | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_VERSION_CARD_HEADER_RESTART | Chromium is out of date | Delta is out of date | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_VERSION_CARD_HEADER_UPDATED | Chromium is up to date | Delta is up to date | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_VERSION_NAVIGATION_ARIA_LABEL | Go to About Chromium page | Go to About Delta page | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_VERSION_RELAUNCH_ARIA_LABEL | Relaunch Chromium | Relaunch Delta | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_UNUSED_SITE_PERMISSIONS_REMOVED_ONE_PERMISSION_LABEL | You haven't visited recently. Chromium removed {PERMISSION}. | You haven't visited recently. Delta removed {PERMISSION}. | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_UNUSED_SITE_PERMISSIONS_REMOVED_TWO_PERMISSIONS_LABEL | You haven't visited recently. Chromium removed {PERMISSION_1}, {PERMISSION_2}. | You haven't visited recently. Delta removed {PERMISSION_1}, {PERMISSION_2}. | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_UNUSED_SITE_PERMISSIONS_REMOVED_THREE_PERMISSIONS_LABEL | You haven't visited recently. Chromium removed {PERMISSION_1}, {PERMISSION_2}, {PERMISSION_3}. | You haven't visited recently. Delta removed {PERMISSION_1}, {PERMISSION_2}, {PERMISSION_3}. | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_UNUSED_SITE_PERMISSIONS_REMOVED_FOUR_OR_MORE_PERMISSIONS_LABEL | You haven't visited recently. Chromium removed {PERMISSION_1}, {PERMISSION_2}, and {COUNT} more. | You haven't visited recently. Delta removed {PERMISSION_1}, {PERMISSION_2}, and {COUNT} more. | re-keyed |
| IDS_SETTINGS_SAFETY_HUB_ABUSIVE_NOTIFICATION_PERMISSIONS_SETTING_SUBLABEL | Dangerous site. Chromium removed notifications. | Dangerous site. Delta removed notifications. | re-keyed |
| IDS_SETTINGS_SECURE_CONNECTIONS_SECTION_DESCRIPTION | Chromium upgrades insecure connections to HTTPS automatically when possible | Delta upgrades insecure connections to HTTPS automatically when possible | re-keyed |
| IDS_SETTINGS_HTTPS_FIRST_MODE_SUBTITLE | Chromium will try to upgrade navigations to HTTPS | Delta will try to upgrade navigations to HTTPS | re-keyed |
| IDS_SETTINGS_HTTPS_FIRST_MODE_ENABLED_FULL_SUBLABEL | Chromium will warn you before loading any site using an insecure connection | Delta will warn you before loading any site using an insecure connection | re-keyed |
| IDS_SETTINGS_HTTPS_FIRST_MODE_ENABLED_INCOGNITO_SUBLABEL | When browsing in Incognito mode, Chromium will warn you before loading a site using an insecure connection | When browsing in Incognito mode, Delta will warn you before loading a site using an insecure connection | re-keyed |
| IDS_SETTINGS_HTTPS_FIRST_MODE_DISABLED_SUBLABEL | When HTTPS isn't available, Chromium will use an insecure connection without warning you | When HTTPS isn't available, Delta will use an insecure connection without warning you | re-keyed |
| IDS_SETTINGS_SKILLS_SETTING_LABEL | Skills in Chromium | Skills in Delta | re-keyed |
| IDS_SETTINGS_SKILLS_TOGGLE_LABEL | Enable Skills in Chromium | Enable Skills in Delta | re-keyed |
| IDS_SETTINGS_SYNC_SKILLS_SEPARATE_INFORMATION | AI innovations like skills are saved to your Google Account and managed separately from Chromium sync | AI innovations like skills are saved to your Google Account and managed separately from Delta sync | re-keyed |
| IDS_SETTINGS_SKILLS_WHEN_ON_BULLET_TWO | Use them alongside other Gemini features in Chromium | Use them alongside other Gemini features in Delta | re-keyed |
| IDS_SETTINGS_DICTATION_SETTING_SUBLABEL | Chromium uses your microphone to capture your voice and fill in text fields with cleaned up content | Delta uses your microphone to capture your voice and fill in text fields with cleaned up content | re-keyed |
| IDS_SETTINGS_SIDE_PANEL_ALIGNMENT_CONTEXTUAL_TASKS_IN_CHROME | Google Search in Chromium | Google Search in Delta | re-keyed |
| IDS_SETTINGS_SYSTEM_FEATURE_ON_DEVICE_AI_ENABLED_SUB_LABEL | To power features like scam detection, Chromium can use AI models that run directly on your device. When this is off, these features might not work. {BEGIN_LINK}Learn more about on-device AI{END_LINK} | To power features like scam detection, Delta can use AI models that run directly on your device. When this is off, these features might not work. {BEGIN_LINK}Learn more about on-device AI{END_LINK} | re-keyed |
| IDS_SETTINGS_ON_DEVICE_AI_ROW_SUB_LABEL | To power features like scam detection, Chromium can use AI models that run directly on your device | To power features like scam detection, Delta can use AI models that run directly on your device | re-keyed |
| IDS_SETTINGS_ON_DEVICE_AI_CAPABILITIES_LABEL | On-device AI capabilities in Chromium | On-device AI capabilities in Delta | re-keyed |

### components/components_chromium_strings.grd (20 messages)

| Name | Old text | New text | Translations |
|---|---|---|---|
| IDS_ERRORPAGES_SUGGESTION_NETWORK_PREDICTION_BODY | Go to the Chromium menu &gt; {SETTINGS_TITLE} &gt; {ADVANCED_TITLE} and deselect &quot;{NO_PREFETCH_DESCRIPTION}.&quot; If this does not resolve the issue, we recommend selecting this option again for improved performance. | Go to the Delta menu &gt; {SETTINGS_TITLE} &gt; {ADVANCED_TITLE} and deselect &quot;{NO_PREFETCH_DESCRIPTION}.&quot; If this does not resolve the issue, we recommend selecting this option again for improved performance. | re-keyed |
| IDS_ERRORPAGES_SUGGESTION_FIREWALL_CONFIG_HEADER | Allow Chromium to access the network in your firewall or antivirus settings. | Allow Delta to access the network in your firewall or antivirus settings. | re-keyed |
| IDS_ERRORPAGES_SUMMARY_BLOCKED_BY_CLIENT | This page has been blocked by Chromium | This page has been blocked by Delta | re-keyed |
| IDS_ERRORPAGES_SUGGESTION_PROXY_DISABLE_PLATFORM | Go to the Chromium menu &gt; {SETTINGS_TITLE} &gt; {SYSTEM_TITLE} &gt; {PROXIES_TITLE} and make sure your configuration is set to &quot;no proxy&quot; or &quot;direct.&quot; | Go to the Delta menu &gt; {SETTINGS_TITLE} &gt; {SYSTEM_TITLE} &gt; {PROXIES_TITLE} and make sure your configuration is set to &quot;no proxy&quot; or &quot;direct.&quot; | re-keyed |
| IDS_ERRORPAGES_SUGGESTION_PROXY_DISABLE_PLATFORM | Go to the Chromium menu &gt; {SETTINGS_TITLE} &gt; {SYSTEM_TITLE} &gt; {PROXIES_TITLE} &gt; Network &amp; internet &gt; Proxy and deselect &quot;Automatically detect settings&quot;. | Go to the Delta menu &gt; {SETTINGS_TITLE} &gt; {SYSTEM_TITLE} &gt; {PROXIES_TITLE} &gt; Network &amp; internet &gt; Proxy and deselect &quot;Automatically detect settings&quot;. | re-keyed |
| IDS_PAYMENTS_AUTOFILL_MANDATORY_REAUTH_PROMPT | Chromium is trying to modify settings for filling payment methods. | Delta is trying to modify settings for filling payment methods. | re-keyed |
| IDS_PAYMENTS_AUTOFILL_EDIT_CARD_MANDATORY_REAUTH_PROMPT | Chromium is trying to edit payment methods. | Delta is trying to edit payment methods. | re-keyed |
| IDS_FLAGS_UI_RELAUNCH_NOTICE | Your changes will take effect the next time you relaunch Chromium. | Your changes will take effect the next time you relaunch Delta. | re-keyed |
| IDS_CRASH_DISABLED_MESSAGE | Crash reporting is not available in Chromium. | Crash reporting is not available in Delta. | re-keyed |
| IDS_SHORT_PRODUCT_LOGO_ALT_TEXT | Chromium logo | Delta logo | re-keyed |
| IDS_VERSION_UI_LICENSE | Chromium is made possible by the {BEGIN_LINK_CHROMIUM}Chromium{END_LINK_CHROMIUM} open source project and other {BEGIN_LINK_OSS}open source software{END_LINK_OSS}. | Delta is made possible by the {BEGIN_LINK_CHROMIUM}Chromium{END_LINK_CHROMIUM} open source project and other {BEGIN_LINK_OSS}open source software{END_LINK_OSS}. | dropped |
| IDS_VERSION_UI_LICENSE_CHROMIUM | Chromium is made possible by the {BEGIN_LINK_CHROMIUM}Chromium{END_LINK_CHROMIUM} open source project. | Delta is made possible by the {BEGIN_LINK_CHROMIUM}Chromium{END_LINK_CHROMIUM} open source project. | dropped |
| IDS_VERSION_UI_LICENSE_OTHER | Chromium is also made possible by other {BEGIN_LINK_OSS}open source software{END_LINK_OSS}. | Delta is also made possible by other {BEGIN_LINK_OSS}open source software{END_LINK_OSS}. | re-keyed |
| IDS_PAGE_INFO_INTERNAL_PAGE | You're viewing a secure Chromium page | You're viewing a secure Delta page | re-keyed |
| IDS_SESSION_CRASHED_VIEW_MESSAGE | Chromium didn't shut down correctly. | Delta didn't shut down correctly. | re-keyed |
| IDS_BLUETOOTH_DEVICE_CHOOSER_AUTHORIZE_BLUETOOTH | Chromium needs Bluetooth access to continue &#10; pairing. {IDS_BLUETOOTH_DEVICE_CHOOSER_AUTHORIZE_BLUETOOTH_LINK} | Delta needs Bluetooth access to continue &#10; pairing. {IDS_BLUETOOTH_DEVICE_CHOOSER_AUTHORIZE_BLUETOOTH_LINK} | re-keyed |
| IDS_INTERNAL_DEBUG_PAGES_DISABLED_BODY | These pages are intended for use by Chromium developers, and may not be actively maintained or tested. To enable them, navigate to {BEGIN_LINK}chrome://chrome-urls{LINK_END}, click the button to enable debug pages, and then navigate to this page again. | These pages are intended for use by Delta developers, and may not be actively maintained or tested. To enable them, navigate to {BEGIN_LINK}chrome://chrome-urls{LINK_END}, click the button to enable debug pages, and then navigate to this page again. | re-keyed |
| IDS_IOS_DESKTOP_PASSWORD_PROMO_NOTIFICATION_TITLE | Chromium Tip: Save Passwords | Delta Tip: Save Passwords | re-keyed |
| IDS_IOS_DESKTOP_SAFE_BROWSING_PROMO_NOTIFICATION_TITLE | Chromium Tip: Enhanced Safe Browsing | Delta Tip: Enhanced Safe Browsing | re-keyed |
| IDS_IOS_DESKTOP_LENS_PROMO_NOTIFICATION_TITLE | Chromium Tip: Search With Lens | Delta Tip: Search With Lens | re-keyed |

### extensions/strings/extensions_chromium_strings.grdp (5 messages)

| Name | Old text | New text | Translations |
|---|---|---|---|
| IDS_EXTENSION_EXTERNAL_INSTALL_PROMPT_TITLE_APP | Another program on your computer added an app that may change the way Chromium works. {EXTENSION_NAME} | Another program on your computer added an app that may change the way Delta works. {EXTENSION_NAME} | re-keyed |
| IDS_EXTENSION_EXTERNAL_INSTALL_PROMPT_TITLE_EXTENSION | Another program on your computer added an extension that may change the way Chromium works. {EXTENSION_NAME} | Another program on your computer added an extension that may change the way Delta works. {EXTENSION_NAME} | re-keyed |
| IDS_EXTENSION_EXTERNAL_INSTALL_PROMPT_TITLE_THEME | Another program on your computer added a theme that may change the way Chromium works. {EXTENSION_NAME} | Another program on your computer added a theme that may change the way Delta works. {EXTENSION_NAME} | re-keyed |
| IDS_EXTENSION_EXTERNAL_INITIAL_INSTALL_PROMPT_TITLE_EXTENSION | {PARTNER_NAME} has added an extension that may change the way Chromium works. {EXTENSION_NAME} | {PARTNER_NAME} has added an extension that may change the way Delta works. {EXTENSION_NAME} | re-keyed |
| IDS_EXTENSION_EXTERNAL_INSTALL_PROMPT_ABORT_BUTTON | Remove from Chromium | Remove from Delta | re-keyed |

## 3. Icons and logos

Source: `branding/icons/png/{full,mono}-N.png`. Rule: exact-size source if it exists (16 20 24 32 40 48 64 96 128 150 192 256 512 1024), else LANCZOS from the next larger. Output PNGs keep the original pixel size and mode; where the original is palette mode (`P`) the result is quantised to a 256-colour palette with transparency (max channel error against the RGBA render at most 30/255). Each target's size and mode is checked against the tag first; a mismatch is a drift error.

| File (under `chrome/app/theme/`, or `comp:` = `components/resources/`) | Size, mode | Content |
|---|---|---|
| `chromium/product_logo_16.png` | 16x16 P | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `chromium/product_logo_24.png` | 24x24 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `chromium/product_logo_48.png` | 48x48 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `chromium/product_logo_64.png` | 64x64 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `chromium/product_logo_128.png` | 128x128 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `chromium/product_logo_256.png` | 256x256 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `chromium/product_logo_22_mono.png` | 22x22 RGBA | mono mark tinted RGB(35,35,35) like the original |
| `default_100_percent/chromium/product_logo_16.png` | 16x16 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `default_100_percent/chromium/product_logo_32.png` | 32x32 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `default_200_percent/chromium/product_logo_16.png` | 32x32 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `default_200_percent/chromium/product_logo_32.png` | 64x64 P | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `default_100_percent/chromium/product_logo_name_22.png` | 97x22 RGBA | mark + word "Delta" (Segoe UI) left-aligned on transparent canvas, colour (0, 0, 0, 210) |
| `default_100_percent/chromium/product_logo_name_22_white.png` | 97x22 RGBA | mark + word "Delta" (Segoe UI) left-aligned on transparent canvas, colour (255, 255, 255, 255) |
| `default_200_percent/chromium/product_logo_name_22.png` | 194x44 RGBA | mark + word "Delta" (Segoe UI) left-aligned on transparent canvas, colour (0, 0, 0, 210) |
| `default_200_percent/chromium/product_logo_name_22_white.png` | 194x44 RGBA | mark + word "Delta" (Segoe UI) left-aligned on transparent canvas, colour (255, 255, 255, 255) |
| `comp:default_100_percent/chromium/favicon_product.png` | 16x16 P | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `comp:default_200_percent/chromium/favicon_product.png` | 32x32 RGBA | full-colour mark (exact-size source, else LANCZOS from next larger) |
| `comp:default_100_percent/chromium/product_logo.png` | 171x32 P | mark + word "Delta" (Segoe UI) left-aligned on transparent canvas, colour (95, 98, 103, 255) |
| `comp:default_100_percent/chromium/product_logo_white.png` | 171x32 P | mark + word "Delta" (Segoe UI) left-aligned on transparent canvas, colour (255, 255, 255, 255) |
| `comp:default_200_percent/chromium/product_logo.png` | 342x64 P | mark + word "Delta" (Segoe UI) left-aligned on transparent canvas, colour (95, 98, 103, 255) |
| `comp:default_200_percent/chromium/product_logo_white.png` | 342x64 P | mark + word "Delta" (Segoe UI) left-aligned on transparent canvas, colour (255, 255, 255, 255) |
| `chromium/win/tiles/Logo.png` | 600x600 RGBA | full mark scaled so its visible box equals the original logo box (190, 190, 410, 410), centred there |
| `chromium/win/tiles/SmallLogo.png` | 176x176 RGBA | full mark scaled so its visible box equals the original logo box (29, 29, 147, 147), centred there |
| `chromium/product_logo.svg`, `chromium/product_logo_animation.svg` | SVG | `delta-browser.svg` (static; the upstream animated logo is replaced by the still mark) |
| `chromium/win/chromium.ico` | frames 16, 32, 48, 256 | full-16/32/48/256 |
| `chromium/win/chromium_doc.ico`, `chromium/win/chromium_pdf.ico` | frames 16, 32, 48, 256 | document page drawn from scratch (so a rerun is bit-identical) with the Delta mark where the Chromium disc was, geometry copied from the upstream icon; the PDF one gets the dark "PDF" badge (text from 32 px up) |

ICO writing: 32-bit BMP frames below 256 and a PNG frame at 256, the layout upstream uses. Upstream also carries duplicate 8-bit palette frames per size; those are dropped, so the frame size set is identical (`16,32,48,256`) but the entry count goes from 7 to 4. Wordmarks use Segoe UI from `%WINDIR%\Fonts` (falls back to Arial, Calibri, then DejaVu; with no font at all the text is skipped and a warning is printed); the PDF badge uses Arial Bold.

Kept on purpose (not the product logo, or not in a Windows build):
- `win/app_list.ico`, `win/incognito.ico`, `win/isolated.ico`, `win/omnibox_everywhere.ico`: glyph icons without the logo (incognito has odd 17x16/33x33/49x48 frames).
- `chrome/installer/mini_installer/mini_installer.ico`, `chrome/installer/setup/setup.ico`: generic installer box.
- `default_100_percent/chromium/webstore_icon*.png`, `default_200_percent/chromium/webstore_icon*.png`: the Chrome Web Store bag, which is still the store Delta uses (the bag contains the Chromium disc; v2 candidate).
- `default_*_percent/chromium/favicon_password_manager.png`: key glyph.
- Linux, Mac, Chrome OS only: `chromium/linux/**`, `chromium/mac/**`, `chromium/chromeos/**`, `default_100_percent/chromium/linux/product_logo_*.png`.
- Design sources, not compiled: `chromium/chromium.ai`, `chromium/product_logo.ai`.

Verification: every changed PNG has the same size and mode as the original (23/23); ICO frame size sets unchanged; the ICOs reload in Pillow. The results were inspected by eye (app icon, document and PDF icons at all four sizes, the wordmarks, tray icon, tile logos).

## 4. Research item 5: uBlock Origin Lite preinstall

Findings, all at tag `159.0.8154.59`:
- The Windows external-extension registry loader is hard-coded to Chrome's key: `chrome/browser/extensions/external_registry_loader_win.cc` line 38, `kRegistryExtensions[] = L"Software\\Google\\Chrome\\Extensions"` (HKLM 32-bit view and HKCU). It does not follow `install_static`, so renaming the product path does not move it, and using it would require the installer or first run to write registry values; there is no data-only way. https://github.com/chromium/chromium/blob/159.0.8154.59/chrome/browser/extensions/external_registry_loader_win.cc#L38
- `external_extensions.json` / `DIR_EXTERNAL_EXTENSIONS` is not read on Windows: in `external_provider_impl.cc` the Windows branch (lines 895-901) only creates the registry provider; the `ExternalPrefLoader(DIR_EXTERNAL_EXTENSIONS ...)` provider is in the `#else` (line 906). https://github.com/chromium/chromium/blob/159.0.8154.59/chrome/browser/extensions/external_provider_impl.cc#L895-L910 . `chrome.release` does list `Extensions\*.*: %(VersionDir)s\Extensions\` (line 44), but nothing on Windows consumes that folder. https://github.com/chromium/chromium/blob/159.0.8154.59/chrome/installer/mini_installer/chrome.release#L44
- `initial_preferences` is not packaged: `chrome.release` has no entry for it and `chrome/installer/util/BUILD.gn` only builds the reader (`initial_preferences.cc`). Shipping the file would need a GN/installer change. https://github.com/chromium/chromium/blob/159.0.8154.59/chrome/installer/mini_installer/chrome.release
- The mechanism that fits is `preinstalled_extensions::Provider`, registered for every non-Chrome-OS build (`external_provider_impl.cc` line 933) and compiled for all of them (`chrome/browser/extensions/BUILD.gn` line 761). It installs a hard-coded list from the Web Store for brand-new profiles only (`WasCreatedByVersionOrLater`), as `ManifestLocation::kInternal` with `FROM_WEBSTORE | WAS_INSTALLED_BY_DEFAULT`: not policy-installed, so no "managed by your organization", and the user can remove or disable it. Chromium's list is empty because the only `AddExtension` call (line 208, Docs Offline) sits inside `#if BUILDFLAG(GOOGLE_CHROME_BRANDING)`, and the whole provider is gated by the profile pref `default_apps == "install"` (line 117), which only `initial_preferences` sets. https://github.com/chromium/chromium/blob/159.0.8154.59/chrome/browser/extensions/preinstalled_extensions.cc#L110-L118 and https://github.com/chromium/chromium/blob/159.0.8154.59/chrome/browser/extensions/preinstalled_extensions.cc#L204-L209
- Implemented: two exact-anchored edits in that one file, no GN. The gate becomes `!= "noinstall"` (an `initial_preferences` or later pref `default_apps = noinstall` still opts out) and one `AddExtension("ddkjiahejlhfcafbddmgiahcphecmpfh", prefs)` runs for new profiles in every build. `AddExtension` takes `const std::string&`, so the literal compiles; it uses `extension_urls::GetWebstoreUpdateUrl()` like Docs Offline does. No policy, no registry, no installer change.
- Limits: locales ending CN, TR, IR are skipped (`IsLocaleSupported`, lines 49-61); existing profiles are not touched; a user who removes the extension does not get it back (the install state `kAlreadyInstalledPreinstalledExtensions` is stored once). Not testable without a build: that the Web Store install of an MV3 extension works in this Chromium-branded build, and the side effect in risk 2 below.

## 5. Research item 6: native messaging registry key

With product path `Delta`, Delta still reads host registrations from Chromium's key, not from `Software\Delta`. In `chrome/browser/extensions/api/messaging/launch_context_win.cc`, `GetManifestPathWithFlags` (lines 61-83), for `BUILDFLAG(CHROMIUM_BRANDING)` builds (what Delta compiles) first tries `SOFTWARE\Chromium\NativeMessagingHosts\<host name>` (lines 66-67) and, if that fails, falls back to `SOFTWARE\Google\Chrome\NativeMessagingHosts\<host name>` (lines 78-79). Both are string literals, independent of `install_static`. The key's default value is the full path of the host manifest JSON. Lookup order: HKCU first (when user-level registration is permitted), then HKLM (lines 188-196), each in the 32-bit view first and then the 64-bit view (lines 89-91). https://github.com/chromium/chromium/blob/159.0.8154.59/chrome/browser/extensions/api/messaging/launch_context_win.cc#L61-L92 and https://github.com/chromium/chromium/blob/159.0.8154.59/chrome/browser/extensions/api/messaging/launch_context_win.cc#L186-L197

So Delta Downloader should register its host under `HKCU\Software\Chromium\NativeMessagingHosts\<name>` (works with no Delta code change; a real Chromium install on the same machine reads the same key). The uninstaller keeps `Extensions` and `NativeMessagingHosts` below `install_static::GetRegistryPath()` (now `Software\Delta`), `chrome/installer/setup/uninstall.cc` lines 561-562, so a `Software\Delta\NativeMessagingHosts` key would survive uninstall but is never read by the browser. A Delta-specific lookup would be a small edit in `launch_context_win.cc` (v2).

## 6. Local test (scratch mirror, Python 3.9.13, Pillow 11.3)

Mirror: every file the script touches (fetched from the tag), the grit package (`tools/grit/grit/**`, 73 files), the 8 locales named above, and empty stub .xtb files for the other 73 locales so the file list of each .grd is honoured.
- Run 1: 59 files changed (BRANDING, 2 C++, 4 grd/grdp, 24 xtb, 23 PNG, 2 SVG, 3 ICO). Run 2: `done: 0 file(s) changed`, exit 0.
- Drift: with `extensions_chromium_strings.grdp` deleted, with a `.xtb` deleted, and with the `kProductPathName` line altered, each run exits 2 with a one-line message naming the missing file or anchor; nothing in the tree was written by those runs.
- `--dry-run` reports the same 59 files and writes nothing.
- XML: all changed .grd, .grdp, .xtb files parse; grit parses the three .grd files; the .grd/.grdp skeletons outside message bodies are identical to the originals.
- PNG: 23/23 same size and mode. ICO frame size sets unchanged. The C++ and BRANDING diffs above are the complete diffs.
- Not run locally: Python 3.12, a real 81-locale tree, a real compile, `rc.exe` on the produced ICOs (not installed here).

## 7. Open risks and v2 follow-ups

Risks (look at these on the first CI run):
1. ICO validity under `rc.exe` or Chromium's rc wrapper was not compiled locally. The layout is the classic one (40-byte BITMAPINFOHEADER, doubled height, 32 bpp BGRA bottom-up, zero AND mask; PNG at 256). If it fails, the three ICO edits are independent of everything else.
2. `DidPerformNewInstallationForProfile` (now true for every new profile) is also read by `chrome/browser/web_applications/extensions/extensions_manager_impl.cc` (`DidPreinstalledAppsPerformNewInstallation`). The preinstalled web-app manager additionally requires `default_apps == "install"`, which stays unset, so it should not start installing web apps; not verified by running.
3. Wordmark and PDF badge text need a TrueType font on the runner (Segoe UI and Arial Bold exist on windows-2025). Without them only the text is skipped (warning); compilation is unaffected.
4. Translation fallbacks: about 4% of the translated strings in ja and about 1% in most other locales fall back to English because the locale spells the product differently; extend the replacement rule per locale if that matters.
5. System-level installs share Chromium's elevator and tracing COM ids (section 1). Per-user installs are fine.

Follow-ups, not done (not clearly safe, or not needed for v1):
- Native messaging: add a `SOFTWARE\Delta\NativeMessagingHosts` lookup in `launch_context_win.cc`.
- Replace the remaining GUIDs (elevator, tracing) together with `elevation_service_idl.idl`, the other install-mode headers and unit tests; update `install_util_unittest.cc` and `chrome/test/mini_installer/variable_expander.py` to the new toast CLSID.
- Bump `kCurrentProfileIconVersion` in `chrome/browser/profiles/profile_shortcut_manager_win.cc` (the README next to `chromium.ico` asks for it when the icon changes; it only matters for profiles made by an older build).
- Delta-styled replacements for the Web Store bag icons and the generic installer box; animated `product_logo_animation.svg`; tray-icon colour variants.
- Strings outside the four files and in C++ that still say Chromium or Chrome (window class names, policy templates, `chrome://` pages fed by other resources) were not audited; `MAC_*` BRANDING keys untouched; "Chrome" inside upstream translations of unchanged messages is not touched.
- No update channel exists (`ChannelStrategy::UNSUPPORTED`).

## 6. Built-in extensions (hub, PDF, vault): `apply_extensions.py`

Called from `apply_branding.py` main() as step 6 (`--extensions <dir>`, default `../extensions`); also runnable alone (`python apply_extensions.py --src <src> [--extensions <dir>] [--dry-run]`). Same rules as above: all in memory, exact anchors, exit 2 and nothing written on drift (also when a manifest key does not give the id in `extensions/keys.json`), second run changes 0 files. `Tree.commit` now creates missing parent directories (only change to existing behaviour).

Research at the tag (all under `https://chromium.googlesource.com/chromium/src/+/refs/tags/159.0.8154.59/`):
- `chrome/browser/extensions/component_loader.cc`: `Add(int manifest_resource_id, FilePath)` lines 344-355 checks `IsComponentExtensionAllowlisted(int)` and reads the manifest from the pak; the root is `DIR_RESOURCES/<dir>` (lines 234-243). Defaults are added in `AddDefaultComponentExtensions` (lines 703-733, inside `if (!skip_session_components)`).
- `component_extensions_allowlist/allowlist.cc`: an unknown manifest resource id hits `NOTREACHED` (lines 96-134), so the three `IDR_DELTA_*_MANIFEST` cases are added; ids are also added to `kAllowed` (lines 41-74).
- `chrome_component_extension_resource_manager.cc` lines 110-126, 209-219: lookups use `kComponentExtensionResources` from `component_extension_resources.grd`, key = `resource_path`, must be unique and ASCII.
- `tools/gritsettings/resource_ids.spec` is left alone. Its numbers are fake start ids that only fix the order (tools/gritsettings/README.md, "Updating resource_ids.spec"); at build time `update_resource_ids` counts the real `<include>`s of each grd, following `<part>` files (tools/grit/grit/tool/update_resource_ids/reader.py), so the ~220 new files get their room automatically. (An earlier draft moved the range to 13000 with META sizes; removed in review.)
- Toolbar: `toolbar_actions_model.cc` `ShouldAddExtension` (349-360) only needs an action; no component exclusion found there or in `extension_action_manager.cc`. `ToolbarActionsModel::OnExtensionInstalled` is NOT usable for pinning: the model observes the registry only after `OnReady()` (328-338), after component extensions loaded. `ExtensionPrefs::GetPinnedExtensions` reads the user value only (extension_prefs.cc 2369-2386), so a pref default does not work. Pinning is done in `InitializeActionList()` before `pinned_action_ids_` is computed, once per profile, marked by `SetWasPinnedByDefault(hub,false)`.
- Pinned ids that are not installed are harmless: `GetFilteredPinnedActionIds` (756-770) drops ids without an action but the pref keeps them; `OnExtensionLoaded` -> `AddAction` -> `UpdateAndNotifyPinnedActionIdsChanged` shows them when the Web Store download finishes. Only an explicit uninstall (`RemovePref`, line 244) removes the id. Pinned: hub + every id in delta.json `preinstall` (uBlock Origin Lite, Proton VPN).
- APIs: `_api_features.json` `tabs` / `_permission_features.json` `tabs`, `proxy` have no location restriction (type "extension"), so chrome.tabs and chrome.proxy work for component extensions. `csp_info.cc` line 50: 'wasm-unsafe-eval' is part of the MV3 minimum CSP; the manifest CSP may list it. `tabs.create` of another extension's `chrome-extension://` page is allowed for an extension.

Tree changes: new `chrome/browser/resources/delta_extensions/{delta_extensions.grdp,hub/,pdf/,vault/}`; edited `component_extension_resources.grd`, `resources/BUILD.gn` (managed `BEGIN/END delta_extensions` block in the grit inputs so ninja knows the files), `component_loader.cc`, `allowlist.cc`, `toolbar_actions_model.cc`.
