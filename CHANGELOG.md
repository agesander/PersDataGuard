# Changelog

All notable changes to PersData Guard are listed here. Newest version first.

## 1.4.7

- Protection now works **only** on sites from the "Protected sites and AI chats" list (formerly "AI chats"); on all other sites it is off.
- The "On this site" checkbox in the popup adds the current site to the protected list or removes it.
- The "check before sending: on all sites" option was removed; an old setting is migrated to "on".
- Minimum Firefox version raised to **140** (Firefox for Android **142**): these are the first versions that support the `data_collection_permissions` manifest key required by addons.mozilla.org.
- Examples in the interface and docs use neutral `.com` / `.org` domains and company names.
- WIKI and COMPATIBILITY are now in English, with Russian (`_RU`) and Uzbek (`_UZ`) versions.
- Animated demos in English, Russian and Uzbek; the project page has an EN / RU / UZ language switch.
- Store screenshots and promo images in English, Russian and Uzbek (`store/images/en|ru|uz`).
- Russian interface: "персональные данные" written in full.

## 1.4.6

- Localized extension name and description (`_locales`: en, ru, uz).
- Permanent Firefox add-on id `persdata-guard@agesander`; declared that no data is collected (`data_collection_permissions: none`).
- Privacy policy page (`docs/privacy.html`) and store listing kit (`store/LISTING.md`, screenshots, promo images).

## 1.4.5

- 🌐 icon next to the language selector.
- The toolbar icon turns grey when protection is off (globally or on the site).

## 1.4.4

- SNILS with check-digit validation (Russian (RU) tab).
- On the Russian (RU) tab the category is called "INN" without "STIR".
- pod_name removed from the "Test" sample.

## 1.4.3

- Green 🛡️ badge next to the field right while typing, even with no findings; clicking it opens a dialog for choosing words manually.

## 1.4.2

- Excluding findings with a click (remembered as hashes) instead of the "remember" checkbox for "as is".
- "Mask all dates" checkbox for any date format.
- Country tabs Uzbekistan (RU), Uzbekistan (UZ), Russian (RU), USA (EN) with separate rules.
- US rules: SSN/EIN, phones, addresses, Driver's License, names.
- Interface in Russian, English and Uzbek.

## 1.4.1

- Dates of birth and document issue/expiry (by context), fictitious dates in the same format.

## 1.4.0

- Build for Chrome / Chromium / Edge / Yandex Browser (Manifest V3) from shared code.
- README, WIKI and COMPATIBILITY docs.

## 1.3.0

- Manually hidden phrases are remembered as hashes; export, import and clear.
- (i) tips in the settings.

## 1.2.1

- `key=<mask>` templates.
- Groups in regular expressions are masked.

## 1.2.0

- Manual hiding by double-click.
- Passwords, logins, tokens and keys are detected.

## 1.1.0

- Fictitious values mode.
- "As is" button in all dialogs.
- Tags are no longer detected again.

## 1.0.1

- Fixed loading in Firefox.
- Domains in any zone are detected.

## 1.0.0

- First version.
