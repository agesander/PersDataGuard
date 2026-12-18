# Brauzerlar bilan moslik

*English: [COMPATIBILITY.md](COMPATIBILITY.md) · Русский: [COMPATIBILITY_RU.md](COMPATIBILITY_RU.md)*

Bitta manba kodidan ikkita yigʻma bor:

| Yigʻma | Fayl / papka | Format |
|---|---|---|
| **Firefox** | `persdata-guard-<versiya>-firefox.zip` / `.xpi`, `dist/firefox` papkasi | Manifest V2 |
| **Chromium** (Chrome, Edge, Yandex Browser va boshqalar) | `persdata-guard-<versiya>-chromium.zip`, `dist/chromium` papkasi | Manifest V3 |

## Qaysi brauzer uchun qaysi yigʻma

| Brauzer | Mos versiyalar | Yigʻma | Tekshirilgan |
|---|---|---|---|
| Firefox | **140 va undan yangi**, ESR 140 ham | firefox | ✅ Firefox 162 (Linux): qoʻyish, yuborish, qoʻlda yashirish, xeshlar, claude.ai’dagi kabi muharrir |
| Firefox ESR | 140 ESR | firefox | ⚠️ alohida tekshirilmagan; ishlatiladigan API’lar 140-versiyadan beri bor |
| Firefox < 140 (ESR 115 va 128 ham) | qoʻllab-quvvatlanmaydi | — | doʻkon `data_collection_permissions` manifest kalitini talab qiladi, u Firefox 140 da paydo boʻlgan |
| Google Chrome | **102 va undan yangi** (Windows, macOS, Linux) | chromium | ✅ Chrome for Testing 158 (Linux): qoʻyish, yuborish, «oʻzgarishsiz», qoʻlda yashirish, xeshlar, qalqib chiquvchi oyna, sozlamalar |
| Chromium | 102 va undan yangi | chromium | ✅ tekshirilgan Chrome bilan bir xil dvigatel |
| Microsoft Edge | **102 va undan yangi** (Edge versiya raqami Chromium versiyasiga mos) | chromium | ⚠️ tekshirilmagan, dvigatel bir xil |
| Yandex Browser | **Chromium 102+** asosidagi versiyalar, taxminan 2022-yil oʻrtasidan beri barcha versiyalar (22.7 va yangi) | chromium | ⚠️ tekshirilmagan |
| Opera, Vivaldi, Brave | Chromium 102+ asosida | chromium | ⚠️ tekshirilmagan, ishlashi kerak |
| Chrome < 102, Edge < 102 | qoʻllab-quvvatlanmaydi | — | `chrome.storage.session` yoʻq |
| Mobil brauzerlar (Android, iOS’dagi Chrome/Yandex) | qoʻllab-quvvatlanmaydi | — | u yerda kengaytmalar mavjud emas yoki cheklangan |
| Android uchun Firefox | manifest boʻyicha 142 va undan yangi, rasmiy qoʻllab-quvvatlanmaydi | firefox | tekshirilmagan |

### Versiyani qanday bilish mumkin

* **Firefox:** menyu → Yordam → Firefox haqida (yoki `about:support`).
* **Chrome / Edge:** `chrome://version` / `edge://version`, raqamdagi birinchi son. Edge 120.x — bu Chromium 120.
* **Yandex Browser:** `browser://version`. Chromium versiyasi yozilgan qator kerak (yoki User-Agent’dagi «Chrome/1xx»), son **≥ 102** boʻlishi kerak.
  Yandex Browser’ning oʻz raqami (masalan, 25.x) Chromium versiyasiga toʻgʻridan-toʻgʻri mos kelmaydi.

## Nega aynan shu minimal versiyalar

* Firefox 140 (Android uchun Firefox 142) — addons.mozilla.org talab qiladigan `data_collection_permissions` manifest kalitini qoʻllab-quvvatlaydigan birinchi versiya.
* Almashtirishlar jadvali `storage.session`da saqlanadi: Chrome’da 102-versiyadan, Firefox’da 115-versiyadan beri bor.
* Muntazam ifodalar lookbehind, `\p{…}` va `d` bayrogʻidan foydalanadi: Chrome’da 90-versiyadan, Firefox’da 91-versiyadan beri bor.
* Chrome’da Manifest V2 kengaytmalari oʻchirilgan (138-versiyadan), shuning uchun Chromium brauzerlari uchun Manifest V3 yigʻmasi ishlatiladi.
  Firefox V2’ni qoʻllab-quvvatlashda davom etmoqda, bu yigʻmani oʻrnatish osonroq: saytlarga ruxsatlar darhol beriladi.

## Oʻrnatish

* **Firefox (vaqtincha):** `about:debugging#/runtime/this-firefox` → «Vaqtinchalik qoʻshimchani yuklash» → `dist/firefox/manifest.json` yoki zip.
  Firefox qayta ishga tushganda oʻchadi.
* **Firefox (doimiy):** Developer Edition / Nightly / ESR: `about:config` → `xpinstall.signatures.required = false` →
  `about:addons` → ⚙ → «Qoʻshimchani fayldan oʻrnatish» → `.xpi`. Oddiy Firefox addons.mozilla.org imzosini talab qiladi
  (bepul, «unlisted» kanali: `npx web-ext sign --channel=unlisted …`).
* **Chrome / Chromium / Edge / Yandex:** `…-chromium.zip`ni oching (yoki `dist/chromium`ni oling) → kengaytmalar sahifasi
  (`chrome://extensions`, `edge://extensions`, `browser://extensions`) → «Dasturchi rejimi» → «Paketlanmaganni yuklash» → papka.
  Kengaytma qayta ishga tushirilgandan keyin ham qoladi. Windows’dagi Chrome ba’zan dasturchi rejimidagi kengaytmalar haqida ogohlantirish koʻrsatishi mumkin,
  uni yopish mumkin. Oʻrnatgandan keyin papkani oʻchirmang va koʻchirmang.
