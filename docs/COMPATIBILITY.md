# Browser compatibility

*Русский: [COMPATIBILITY_RU.md](COMPATIBILITY_RU.md) · Oʻzbekcha: [COMPATIBILITY_UZ.md](COMPATIBILITY_UZ.md)*

There are two builds from the same source code:

| Build | File / folder | Format |
|---|---|---|
| **Firefox** | `persdata-guard-<version>-firefox.zip` / `.xpi`, folder `dist/firefox` | Manifest V2 |
| **Chromium** (Chrome, Edge, Yandex Browser, etc.) | `persdata-guard-<version>-chromium.zip`, folder `dist/chromium` | Manifest V3 |

## Which build for which browser

| Browser | Supported versions | Build | Tested |
|---|---|---|---|
| Firefox | **140 and newer**, including ESR 140 | firefox | ✅ Firefox 162 (Linux): paste, send, manual hiding, hashes, a claude.ai-style editor |
| Firefox ESR | 140 ESR | firefox | ⚠️ not tested separately; the APIs used are available since version 140 |
| Firefox < 140 (including ESR 115 and 128) | not supported | — | the store requires the `data_collection_permissions` manifest key, which appeared in Firefox 140 |
| Google Chrome | **102 and newer** (Windows, macOS, Linux) | chromium | ✅ Chrome for Testing 158 (Linux): paste, send, "as is", manual hiding, hashes, popup, settings |
| Chromium | 102 and newer | chromium | ✅ same engine as the tested Chrome |
| Microsoft Edge | **102 and newer** (the Edge version number matches the Chromium version) | chromium | ⚠️ not tested, same engine |
| Yandex Browser | versions based on **Chromium 102+**, roughly every version since mid-2022 (22.7 and newer) | chromium | ⚠️ not tested |
| Opera, Vivaldi, Brave | based on Chromium 102+ | chromium | ⚠️ not tested, should work |
| Chrome < 102, Edge < 102 | not supported | — | no `chrome.storage.session` |
| Mobile browsers (Chrome/Yandex on Android, iOS) | not supported | — | extensions are unavailable or limited there |
| Firefox for Android | 142 and newer in the manifest, not officially supported | firefox | not tested |

### How to check your version

* **Firefox:** menu → Help → About Firefox (or `about:support`).
* **Chrome / Edge:** `chrome://version` / `edge://version`, the first number. Edge 120.x is Chromium 120.
* **Yandex Browser:** `browser://version`. Look for the Chromium version (or "Chrome/1xx" in the User-Agent); it must be **≥ 102**.
  The Yandex Browser version itself (for example 25.x) does not match the Chromium version.

## Why these minimum versions

* Firefox 140 (Firefox for Android 142) is the first version that supports the `data_collection_permissions` manifest key, which addons.mozilla.org requires.
* The replacement table is kept in `storage.session`: available in Chrome since 102 and in Firefox since 115.
* Regular expressions use lookbehind, `\p{…}` and the `d` flag: available in Chrome since 90 and in Firefox since 91.
* Chrome has turned off Manifest V2 extensions (since version 138), so Chromium browsers use the Manifest V3 build.
  Firefox still supports V2, and that build is simpler to install: site permissions are granted right away.

## Installation

* **Firefox (temporary):** `about:debugging#/runtime/this-firefox` → "Load Temporary Add-on" → `dist/firefox/manifest.json` or the zip.
  It is removed when Firefox restarts.
* **Firefox (permanent):** Developer Edition / Nightly / ESR: `about:config` → `xpinstall.signatures.required = false` →
  `about:addons` → ⚙ → "Install Add-on From File" → `.xpi`. Regular Firefox requires a signature from addons.mozilla.org
  (free, "unlisted" channel: `npx web-ext sign --channel=unlisted …`).
* **Chrome / Chromium / Edge / Yandex:** unzip `…-chromium.zip` (or use `dist/chromium`) → the extensions page
  (`chrome://extensions`, `edge://extensions`, `browser://extensions`) → "Developer mode" → "Load unpacked" → the folder.
  The extension stays after a restart. Chrome on Windows may sometimes show a warning about developer-mode extensions;
  you can close it. Don't delete or move the folder after installing.
