<div align="center">

<img src="docs/images/banner-en.png" alt="PersData Guard" width="540">

A browser extension that finds personal and internal data in text you paste or send to AI chats<br>and replaces it with tags or fictitious values. Everything runs locally in the browser.

[![Overall downloads](https://img.shields.io/github/downloads/agesander/PersDataGuard/total?style=for-the-badge&label=overall%20downloads&color=44cc11)](https://github.com/agesander/PersDataGuard/releases)

[![Release](https://img.shields.io/github/v/release/agesander/PersDataGuard?label=release)](https://github.com/agesander/PersDataGuard/releases/latest)
[![License: MIT](https://img.shields.io/github/license/agesander/PersDataGuard?label=license&color=orange)](LICENSE)
[![Privacy: 100% local](https://img.shields.io/badge/privacy-100%25%20local-2ea44f)](https://agesander.github.io/PersDataGuard/privacy.html)
![UI: EN | RU | UZ](https://img.shields.io/badge/UI-EN%20%7C%20RU%20%7C%20UZ-0a7bbb)

[![Demo](https://img.shields.io/badge/demo-online-0a7bbb)](https://agesander.github.io/PersDataGuard/)
[![Docs: WIKI](https://img.shields.io/badge/docs-WIKI-555555)](docs/WIKI.md)
[![Changelog](https://img.shields.io/badge/changelog-CHANGELOG.md-555555)](CHANGELOG.md)

**English** · [Русский](README_RU.md)

</div>

---

| Browser | Minimum version | Store | Download |
|:---|:---:|:---:|:---:|
| Firefox | ![Firefox 140+](https://img.shields.io/badge/Firefox-140%2B-FF7139?logo=firefoxbrowser&logoColor=white) | ![Firefox Add-ons: coming%20soon](https://img.shields.io/badge/Firefox%20Add--ons-coming%20soon-lightgrey?logo=firefoxbrowser&logoColor=white) | [![firefox.xpi](https://img.shields.io/github/downloads/agesander/PersDataGuard/latest/persdata-guard-1.4.7-firefox.xpi?label=firefox.xpi)](https://github.com/agesander/PersDataGuard/releases/latest) |
| Chrome, Edge, Yandex Browser | ![Chromium 102+](https://img.shields.io/badge/Chromium-102%2B-4285F4?logo=googlechrome&logoColor=white) | ![Chrome Web Store: coming%20soon](https://img.shields.io/badge/Chrome%20Web%20Store-coming%20soon-lightgrey?logo=googlechrome&logoColor=white) | [![chromium.zip](https://img.shields.io/github/downloads/agesander/PersDataGuard/latest/persdata-guard-1.4.7-chromium.zip?label=chromium.zip)](https://github.com/agesander/PersDataGuard/releases/latest) |

---

A browser extension for Firefox and Chromium-based browsers (Chrome, Edge, Yandex Browser) that finds personal and internal
data in text you **paste** into an input field or **send** (Enter / the "Send" button) and replaces it with tags (`[PHONE_1]`)
or fictitious values (`abcd.com`). The main use case is not giving away too much to an AI chat
(Claude, ChatGPT, Gemini, DeepSeek, Copilot, etc.). Protection works only on the sites from the "Protected sites and AI chats" list (AI chats are there by default; add any other site in the settings or with the "On this site" checkbox).

**Privacy:** all checks run locally in the browser. The extension makes no network requests and sends nothing anywhere.
The replacement table is kept in the browser session memory and is deleted when the tab is closed. Words you hid manually
and asked to remember are stored only as salted hashes. Remembered exclusions are stored the same way.
Full text: [privacy policy](https://agesander.github.io/PersDataGuard/privacy.html). Store listing kit: [store/LISTING.md](store/LISTING.md).

The interface is available in three languages: Русский, English, Oʻzbekcha (a drop-down list in the settings and in the popup;
the browser language is used by default).

Quick guide: [docs/WIKI.md](docs/WIKI.md) (Русский: [WIKI_RU.md](docs/WIKI_RU.md), Oʻzbekcha: [WIKI_UZ.md](docs/WIKI_UZ.md)). Browser versions: [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md) (Русский: [COMPATIBILITY_RU.md](docs/COMPATIBILITY_RU.md), Oʻzbekcha: [COMPATIBILITY_UZ.md](docs/COMPATIBILITY_UZ.md)).

---

## Demo

Animated demos (open in a browser; also in [Russian](https://agesander.github.io/PersDataGuard/?lang=ru) and [Uzbek](https://agesander.github.io/PersDataGuard/?lang=uz)):

* [Paste, warning dialog and masking](https://agesander.github.io/PersDataGuard/demo/persdata-guard-demo.html) — [source](docs/demo/persdata-guard-demo.html)
* [The 🛡️ badge while typing manually](https://agesander.github.io/PersDataGuard/demo/persdata-guard-typing-demo.html) — [source](docs/demo/persdata-guard-typing-demo.html)
* [Settings: language, all dates, country tabs](https://agesander.github.io/PersDataGuard/demo/persdata-guard-settings-demo.html) — [source](docs/demo/persdata-guard-settings-demo.html)

---

## 1. Installation

**Download the ready-made builds:** [latest release](https://github.com/agesander/PersDataGuard/releases/latest) — `persdata-guard-<version>-firefox.xpi` / `-firefox.zip` for Firefox, `persdata-guard-<version>-chromium.zip` for Chrome, Edge and Yandex Browser.

| Browser | Build | Steps |
|---|---|---|
| Firefox 140+ | `…-firefox.zip` / `.xpi` or `dist/firefox` | `about:debugging#/runtime/this-firefox` → "Load Temporary Add-on…" → `manifest.json` |
| Chrome / Chromium 102+ | `…-chromium.zip` (unzip it) or `dist/chromium` | `chrome://extensions` → "Developer mode" → "Load unpacked" → the folder |
| Edge 102+ | same | `edge://extensions` → "Developer mode" → "Load unpacked" |
| Yandex Browser (Chromium 102+) | same | `browser://extensions` → "Developer mode" → "Load unpacked" |

Build the `dist/` folders and archives with `./build.sh` (see section 8).

After installing, **reload tabs that are already open**: the extension does not work in tabs opened before it was installed.
Permanent installation in Firefox and version details are described in [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md).

**Updating:** remove the old version on the extensions page and load the new one (in Chromium you can click "Reload" ↻
on the extension if the folder is the same). Settings and hashes are kept until you remove the extension. Export them before removing it.

---

## 2. What is detected

| Category | Tag | How it is detected |
|---|---|---|
| Own words, templates, remembered | `CUSTOM` | your list of words and phrases (with `*`), `key=<mask>` templates, your own regular expressions, remembered hashes |
| Passwords, logins, tokens, keys | `SECRET` | `login: …`, `password: …`, "пароль …", `KEY=…`, `"api_key": "…"`, `Password=…;`, `user:pass@` in URLs, `Bearer …`; GitHub (`ghp_`, `github_pat_`), GitLab (`glpat-`), AWS (`AKIA…`), Slack (`xox*`), OpenAI/Anthropic (`sk-…`), Google (`AIza…`, `ya29.`), Stripe, Telegram bot, JWT, npm, PyPI, Docker Hub, HuggingFace, SendGrid, DigitalOcean, Atlassian and Yandex Cloud tokens, PEM private keys. Placeholders (`<TOKEN>`, `******`, `${VAR}`) are left alone |
| Email | `EMAIL` | any address, including Cyrillic domains |
| Map links and coordinates | `MAP` | Yandex/Google/2GIS/OSM/Apple/Here/Waze/Bing Maps, `41.311081, 69.240562` |
| Dates | `DATE` | **By default** — a date next to words such as "дата рождения", "д.р.", "родился", "г.р.", DOB, born, tug'ilgan, туғилган; "выдан", "дата выдачи", issued, berilgan, "действителен до", "срок действия", valid until, expiry, amal qilish muddati. Formats: `15.03.1985`, `15/03/85`, `1985-03-15`, `5 марта 1990 г.`, `March 5, 2015`, `15 March 2015`, `2019-yil 15-mart`, `12/2030`, `1978 г.р.`. Ordinary dates without these words are not touched. **With the "Mask all dates" checkbox** (Settings → "General" → "What to find") any date is hidden: `15.03.2025`, `15/03/2025`, `03/15/2025`, `2025-03-15`, `2025.03.15`, `2025-03-15T10:00:00`, `15 марта 2025`, `March 15, 2025`, `15 Mar 2025`, `март 2025`, `2019-yil 15-mart` |
| PINFL (Uzbekistan) | `PINFL` | 14 digits: the first is 1–6, followed by a valid date of birth |
| Payment cards | `CARD` | 13–19 digits with the Luhn check; Uzcard (8600), Humo (9860) |
| Passports and IDs | `PASSPORT` | Russia `45 12 345678`; `4512 345678` and international passports next to the words "паспорт/серия"; Uzbekistan `AA1234567`; USA: Passport No., Driver's License / DL |
| SNILS (Russia) | `SNILS` | `112-233-445 95` with the check-digit validation; 11 digits in a row or numbers that fail the check — only after the words "СНИЛС", "страховой номер" |
| SSN / EIN (USA) | `SSN` | `123-45-6789` (only valid number ranges), a number after SSN/Social Security, EIN `12-3456789` after EIN/TIN |
| INN (Russia) / STIR (Uzbekistan) | `INN` | Russian INN — 10/12 digits with checksum validation; Uzbek STIR — 9 digits after the word "СТИР"/STIR; any number after "ИНН/СТИР/INN/TIN" |
| Phone numbers | `PHONE` | Russia (+7/8), Uzbekistan (+998 and local `90 123-45-67`), USA (`(212) 555-1234`, `+1 415.555.0100`), international `+…`, a number after "тел." |
| IP addresses | `IP` | IPv4 (with `/mask` and `:port`), IPv6 |
| Servers | `SERVER` | `zabbix-srv01`, `srv-db-02`, `web01`… (part of the name from the "server name keywords" plus a digit) + your list |
| Domains | `DOMAIN` | any domain with a real TLD (`acme.com`, `portal.corp.com`), internal zones (`.local`, `.corp`, `.lan`…), your list including subdomains. Popular public domains (github.com, etc.), file names (`README.md`) and code references (`config.json`, `self.app`) are left alone |
| Organizations | `ORG` | `ООО «…»`, `АО "…"`, `ИП Иванов`, `«…» MChJ`, `… LLC/Ltd/Inc/GmbH`, `компания "…"` + your list |
| Projects | `PROJECT` | `проект «…»`, `project Atlas` + your list |
| Addresses | `ADDRESS` | "г. …, ул. …, д. …, кв. …", "пр-т Мира 10", "Amir Temur ko'chasi, 15", "Навоий кўчаси 5"; USA: `1600 Pennsylvania Ave NW`, `Washington, DC 20500`, `P.O. Box 123` |
| Full names | `FIO` | Last name, first name and patronymic (Cyrillic and Latin), Uzbek "… o'g'li / qizi", initials, "First Last" pairs from a name dictionary (Russian, Uzbek, English), `Mr./Mrs./Dr. Smith` |

Phone numbers, passports, INN/PINFL/SNILS/SSN, addresses, full names and dates are enabled **per country** on the settings tabs (section 6.2).

Detection of names and addresses is heuristic, so some items may be missed or flagged by mistake. Manual hiding, exclusions and your own lists exist for that.

---

## 3. How it works

### 3.1. Pasting text
If the pasted text contains findings, the paste is paused and a dialog opens:
* a list of findings by category;
* the **original text** with highlighting (yellow — found automatically, blue — added manually, grey strikethrough — excluded);
* a **preview** ("Result");
* buttons: **"Paste masked"** (Enter), "Paste as is", "Cancel".

The paste mode is set in the popup or in the settings: *ask* (default), *mask right away* (no dialog, with a notification),
*block* (with a "Paste masked" button in the notification), *don't check*.

### 3.2. Manual hiding
In the warning dialog:
* **double-click a word** to hide it;
* **phrase:** drag the mouse over it (it turns blue) and double-click the selection, or click "＋ Hide selection";
* added items are shown in the "Added manually" row, ✕ removes them;
* the **"Remember manually hidden items…"** checkbox (on by default) saves the hash of the phrase, and from then on it is hidden automatically (see section 6).

### 3.2a. Excluding from masking
If the extension found something that doesn't need hiding (for example, a public server or a date):
* **click a yellow item once** in the original text and it won't be hidden (it turns grey and struck through);
* or click **✕ next to the value** in the list of findings;
* excluded items are shown in the "Keep visible" row, ↺ restores masking;
* the **"Remember exclusions…"** checkbox (on by default) saves the hash of the value, and from then on it is never hidden automatically
  (on "Paste masked" and "as is"; on "Cancel" the exclusion only lasts until the page is reloaded).
  The list of hashes is in the settings, in the "Remembered exclusions (hashes)" card.

### 3.3. Check before sending
Works on the sites from the "Protected sites and AI chats" list (can be turned off). When you press Enter or the "Send" button,
the text in the field is checked again:
* **"Mask"** replaces the findings right in the field, keeping formatting; then send the message again;
* **"Send as is"** sends the message right away, and these values no longer stop sending on this page;
* **"Back to editing".**

In regular multi-line fields (not AI chats) Enter inserts a line break, so there the check only triggers on Ctrl+Enter or the button.

### 3.4. Badge next to the field
As soon as the field contains text, a badge appears next to it:
* **green 🛡️** — nothing was found automatically. Clicking it opens a dialog with your text: double-click a word (for example, a first or last name
  that wasn't recognized) or drag over a phrase and double-click it, then "Mask in field". With the "Remember…" checkbox the word is hidden automatically from then on;
* **orange 🛡️ N** — N values were found. Clicking it opens a dialog with "Mask in field" and "Keep as is"; you can also add words manually there.

The green badge hides when you leave the field. The badge can be turned off in the settings ("Show the 🛡️ badge…").

### 3.5. "As is"
"Paste / Send / Keep as is" lets the text through without replacements, and these values no longer stop you on this page
until it is reloaded. To keep a value from ever being hidden, exclude it with a click (section 3.2a) or add it to "Exclusions" in the settings.

---

## 4. Tags and fictitious values

| Mode | Example `сервер acme.com с ip 10.1.10.10 (zabbix-srv01), ООО Test-solution` |
|---|---|
| Tags (default) | `сервер [DOMAIN_1] с ip [IP_1] ([SERVER_1]), [ORG_1]` |
| Fictitious values | `сервер kofu.com с ip 10.183.64.54 (falcon-srv26), ООО Pioneer Tech` |

How fictitious values behave: an IP stays in the same range (10.x, 192.168.x, 172.16–31.x, otherwise the documentation range 203.0.113.x),
the domain zone is kept, phone numbers keep the country and operator code, cards and INNs get valid checksums,
a full name is replaced with another one of the same gender and alphabet, dates are shifted (different day and month, year ±1–4) in the same format, tokens keep their prefix (`ghp_…`), PEM keys keep their headers.
The "Own words" category always uses tags.

The same value on a tab always gets the same replacement. Replacements that were already made are not detected again.

---

## 5. Popup (toolbar button)

* **🌐 Language** — interface language (Auto / Русский / English / Oʻzbekcha).
* **Protection on** — global switch. When protection is off (everywhere or on the current site), the toolbar icon turns grey.
* **On this site** — protect the current domain or not: the checkbox adds it to "Protected sites and AI chats" or removes it from there. On sites outside the list protection is off.
* **Paste mode** and **Replace with**.
* **Replacement table for this tab:** tag → original value, "Copy table" and "Clear" buttons.
* **Put data back into a reply:** paste an AI reply containing tags or fictitious values and click "Restore and copy".
  The original values are substituted locally and the result is copied to the clipboard.

---

## 6. Settings

Open them via ⚙ in the popup or from the extensions page. Changes are applied with the **"Save"** button and take effect in open tabs immediately.
Fields have **(i)** icons with tips.

In the top right corner there is the **"Interface language"** drop-down: Auto (browser language), Русский, English, Oʻzbekcha. The language changes immediately
(without "Save") in all extension windows.

Tabs: **General** · **Uzbekistan (RU)** · **Uzbekistan (UZ)** · **Russian (RU)** · **USA (EN)**. The "Test" block is visible on every tab.

### 6.1. Behavior
Paste mode, what to replace with, check before sending (*on* / *off*), badge next to the field,
the "Protected sites and AI chats" list (protection works only there), list of sites where protection is off (exceptions inside the protected list).

### 6.2. What to find and country tabs
The "General" tab has checkboxes for the categories from section 2 and the **"Mask all dates"** checkbox.

Each country tab has an "Enable this country's rules" checkbox and checkboxes for its categories with examples:

| Tab | What is detected |
|---|---|
| Uzbekistan (RU) | +998, passport AA1234567, PINFL, STIR, addresses "ул. …" and "… кўчаси", full names (including "ўғли/қизи"), dates near "дата рождения/выдан/туғилган" |
| Uzbekistan (UZ) | the same in Uzbek Latin script: "ko'chasi", "o'g'li/qizi", "tug'ilgan sana", "berilgan", "2019-yil 15-mart" |
| Russian (RU) | +7/8, Russian domestic and international passports, INN with checksum, SNILS, addresses "г., ул., д., кв.", full names and initials, "дата рождения", "г.р.", "выдан" |
| USA (EN) | `(212) 555-1234`, Passport No., Driver's License, SSN/EIN, addresses `1600 Pennsylvania Ave NW, Washington, DC 20500`, `P.O. Box`, names `John Smith`/`Mr. Johnson`, dates DOB/issued/expires, including `03/15/1985` |

A category works if it is enabled both in "General" and in at least one enabled country. A disabled country is marked with ○ on its tab.
Categories not tied to a country (email, cards, IP, servers, domains, secrets, etc.) are configured only in "General".

### 6.3. Own lists
One value per line, case-insensitive, `*` means any characters.

| Field | Example | What it does |
|---|---|---|
| Project names | `Феникс`, `Project Atlas` | hides it as a separate word/phrase |
| Organizations | `Рога и копыта` | same |
| Servers | `zabbix-srv01`, `srv-1c-*` | also hides full names (`srv-1c-01.corp.local`) |
| Domains | `mycompany.com` | hides the domain, its subdomains and the domain in emails |
| Other words, phrases and templates | `code name`, `pod_name=<mask>` | see below |
| Own regular expressions | `pod_name=(\S+)` | see below |
| Exclusions | `127.0.0.1` | exact values that should not be hidden |
| Server name keywords | `srv, db, app, …` | name parts that identify a server |
| Internal domain zones | `local, corp, lan…` | domains in these zones are always hidden |
| Mask any domains + exclusions | `google.com, github.com…` | public domains that should not be hidden |

**`<mask>` templates** (the "Other words, phrases and templates" field) hide only the value:

| Template | Text | Result |
|---|---|---|
| `pod_name=<mask>` | `pod_name=loki-logs-6shz4` | `pod_name=[CUSTOM_1]` |
| `pod_name=<mask>` | `POD_NAME = "api-7f9c"` | `POD_NAME = "[CUSTOM_2]"` |
| `namespace: <mask>` | `namespace:monitoring` | `namespace:[CUSTOM_3]` |
| `*_id=<mask>` | `user_id=1234` | `user_id=[CUSTOM_4]` |

The value runs up to a space, comma, `;` or quote. Spaces around `=` and `:` are allowed.

**Regular expressions** (JavaScript, one per line, without `/.../` and flags, case-insensitive):
* without parentheses the whole match is hidden: `\bCONTRACT-\d{4,}\b`;
* with parentheses only the groups are hidden: `pod_name=(\S+)`, `(?:user|login)=(\S+)` (`(?:…)` is a non-capturing group and is not hidden);
* with a named group `(?<mask>…)` only that group is hidden: `(?<mask>INC-\d+)-x`.

Errors in expressions are shown below the field. Check the result in the "Test" block.

### 6.4. Remembered words and phrases (hashes)
* What is stored is `SHA-256(salt + normalized phrase)`, truncated to 128 bits, plus the number of words in the phrase. **The text itself is not stored.**
  The salt is random and is created on the first save.
* Matching is done by words, ignoring case and spaces: `alpha-gate` also matches `ALPHA - gate`, but not `alpha-gateway`.
* Buttons: **"Export to file"** (JSON with the salt and hashes), **"Import from file"** (merges, never overwrites;
  hashes with a different salt work too), **"Clear"** (click twice), **"Add manually"** (phrases are turned into hashes, the field is cleared).
* The export file can't be read back into words, but a guess can be checked by brute force. Treat it as an internal file.

### 6.4a. Remembered exclusions (hashes)
The same card for values you excluded with a click in the dialog (section 3.2a): counter, export/import to a file,
clearing with a double click, adding manually. Only salted hashes are stored (`storage.local.excludeMemory`).
For exact values that can be stored as plain text there is still the "Exclusions (don't mask)" list.

### 6.5. Test
Paste sample text to see the highlighting and the masked result with the current (even unsaved) settings.

### 6.6. Backup
"Export to JSON" / "Import from JSON" for all settings (lists, exclusions, regular expressions). Hashes are exported separately (6.4).
"Reset to defaults" loads the default values; you then need to confirm by saving.

---

## 7. Limitations

* Checked fields: `textarea`, `input` (text, search, email, tel, url) and `contenteditable` editors (including ProseMirror, as on claude.ai).
  Uploaded files, drag & drop and text inserted by the site programmatically are not checked.
* The extension doesn't work on the browser's internal pages and in extension stores. This is a browser restriction.
* "Send as is" repeats the sending itself. If the site doesn't accept that, a tip to press Enter again appears.
* The replacement table lives as long as the tab is open. After the tab is closed, values can no longer be put back into an AI reply.

---

## 8. For developers

```
PersDataGuard/
├── src/                 shared code for all browsers
│   ├── compat.js        browser = chrome alias for Chromium
│   ├── i18n.js          interface translations RU / EN / UZ
│   ├── detectors.js     detectors, masker, fictitious values, SHA-256 and hash memory (also runs in node)
│   ├── content.js       paste/send interception, dialogs, field badge (closed shadow DOM)
│   ├── background.js    per-tab replacement table (storage.session), counter on the icon
│   ├── options.*        settings page;  popup.* — popup;  common.css
│   └── icons/           SVG + PNG 16–128
├── manifests/           firefox.json (Manifest V2), chromium.json (Manifest V3)
├── docs/                README.md (RU), WIKI.md (EN), WIKI_RU.md, WIKI_UZ.md, COMPATIBILITY.md (EN), COMPATIBILITY_RU.md, COMPATIBILITY_UZ.md; demo/ — animated demos in EN, `_RU`, `_UZ` (HTML, GitHub Pages); images/ — README banners
├── store/               LISTING.md (store texts), images/en, ru, uz — store screenshots and promo images
├── tests/               detectors-demo.js — runs the detectors on examples (node tests/detectors-demo.js)
├── build.sh             builds dist/firefox, dist/chromium and zip archives
├── README.md            this guide (English);  README_RU.md — Russian version
├── CHANGELOG.md         version history
└── VERSION
```

Build: `./build.sh` (requires bash and zip). The version is taken from `VERSION`.

Storage: `storage.local.settings` (settings), `storage.local.phraseMemory` and `storage.local.excludeMemory` (`{version, groups:[{salt, items:[{h, n, t}]}]}`),
`storage.session["map:<tabId>"]` (the tab's replacement table).

How it was tested: a node run of the detectors (positive and negative examples), `web-ext lint`, automated tests in real Firefox 162
(selenium + geckodriver) and Chrome for Testing 158 (playwright) on a test page with a textarea, contenteditable and a ProseMirror editor:
clipboard paste, the dialog, manual hiding by double-click, check before sending, "Send as is", fictitious values mode,
hashes after a reload, the popup and the settings. Edge and Yandex Browser were not tested.

## License

[MIT](LICENSE) © Alexander ([agesander](https://github.com/agesander)). Anyone may use, copy, modify and distribute the extension, including commercially, as long as the copyright notice (authorship) is kept.
