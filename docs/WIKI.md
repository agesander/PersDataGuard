# PersData Guard: quick guide

*Русский: [WIKI_RU.md](WIKI_RU.md) · Oʻzbekcha: [WIKI_UZ.md](WIKI_UZ.md)*

PersData Guard hides personal and internal data (names, phone numbers, passports, dates of birth and document issue dates, cards, IPs, servers, passwords, tokens, etc.)
before you paste or send text, for example to ChatGPT, Claude or another AI chat. Everything runs locally in the browser.
Protection is on only for the sites in the **"Protected sites and AI chats"** list (popular AI chats are there by default).

## Installation (1 minute)

| Browser | Open | Choose |
|---|---|---|
| Firefox | `about:debugging#/runtime/this-firefox` | "Load Temporary Add-on…" → `dist/firefox/manifest.json` |
| Chrome / Chromium | `chrome://extensions` | turn on "Developer mode" → "Load unpacked" → folder `dist/chromium` |
| Edge | `edge://extensions` | "Developer mode" → "Load unpacked" → folder `dist/chromium` |
| Yandex Browser | `browser://extensions` | "Developer mode" → "Load unpacked" → folder `dist/chromium` |

After installing, **reload the open tabs** (F5).
In Firefox a temporary add-on disappears after a browser restart; permanent installation is described in the README.

## How to use

1. **You pasted text** (Ctrl+V) → if it contains personal data, a dialog appears:
   * findings are highlighted in yellow, and the result is shown below;
   * **double-click a word** to hide it; for a phrase, drag over it and double-click;
   * **a single click on a yellow item** (or ✕ in the list) keeps that value visible; ↺ undoes it;
   * **Enter** = "Paste masked"; there are also "Paste as is" and "Cancel".
2. **You pressed Enter / "Send"** in an AI chat → the text is checked again: "Mask", "Send as is" or "Go back".
3. The badge next to the input field appears as you type: **green 🛡️** means nothing was found, **orange 🛡️ N** means N findings. Clicking it opens a dialog where you can double-click a name or any other word that was not recognized and press "Mask in the field".

## Toolbar button

* turn protection on/off everywhere; the **"On this site"** checkbox adds the current site to "Protected sites and AI chats" or removes it;
* paste mode (ask / mask right away / block / don't check);
* **replace with:** tags `[PHONE_1]` or fictitious values (`acme.com` → `kofu.com`);
* **replacement table** and **"Put data back into a reply"**: paste the AI's reply and the tags are replaced with the original values.

## Common tasks

| Need | How |
|---|---|
| Always hide a project, server or company name | Settings → "Own lists" → the matching field, one per line; `*` means any characters |
| Hide only the value after a key (`pod_name=loki-logs-6shz4`) | "Other words, phrases and templates" → `pod_name=<mask>` |
| Your own regex rule | "Own regular expressions" → `pod_name=(\S+)`: only the part in brackets is hidden |
| Stop catching a specific value | click it in the dialog (the "Remember exclusions" checkbox saves its hash) or add it to "Exclusions (never mask)" |
| Protect one more site | the "On this site" checkbox in the popup, or Settings → "Protected sites and AI chats" |
| Hide all dates | Settings → "General" → "What to look for" → "Mask all dates" |
| Country rules (Uzb, Russia, USA) | Settings → tabs Uzbekistan (RU), Uzbekistan (UZ), Russian (RU), USA (EN) |
| Change the interface language | "Interface language" in the top right of the settings, or "Language" in the popup: RU / EN / UZ |
| Remember a word without storing its text | hide it with a double-click and the "Remember" checkbox: only a hash is saved |
| Move settings to another PC | Settings → "Export to JSON" / "Import from JSON"; hashes → "Save to file" / "Load from file" |

Settings fields have an **(i)** icon: hover over it to see a hint with examples.
Details in [README.md](../README.md), browser versions (in Russian) in [COMPATIBILITY.md](COMPATIBILITY.md).
