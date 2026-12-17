# PersData Guard — тексты и ответы для магазинов расширений

Файлы для загрузки (собираются `./build.sh`, также приложены к GitHub Release):
- **Firefox Add-ons (AMO):** `dist/persdata-guard-<версия>-firefox.zip` (или `.xpi`).
- **Chrome Web Store** (подходит и для Microsoft Edge Add-ons): `dist/persdata-guard-<версия>-chromium.zip`.

Картинки — в `store/images/`. Политика конфиденциальности: https://agesander.github.io/PersDataGuard/privacy.html

Название и краткое описание берутся из манифеста (`src/_locales/{en,ru,uz}/messages.json`) — магазины сами покажут их на языке пользователя.

---

## 1. Общие поля

| Поле | Значение |
|---|---|
| Название | PersData Guard — personal data protection |
| Категория AMO | Privacy & Security |
| Категория Chrome | Privacy & Security (или Workflow & Planning → Tools) |
| Домашняя страница | https://agesander.github.io/PersDataGuard/ |
| Поддержка | https://github.com/agesander/PersDataGuard/issues |
| Политика конфиденциальности | https://agesander.github.io/PersDataGuard/privacy.html |
| Лицензия (AMO) | MIT License |
| Теги AMO | privacy, personal data, pii, ai, chatgpt, masking, gdpr, security |

---

## 2. Краткое описание (AMO Summary, ≤ 250 символов)

**EN:** Finds personal data — names, phone numbers, passports, cards, emails, IP addresses, passwords and tokens — in text you paste or send to AI chats and masks it with tags or fictitious values. Works locally, sends nothing.

**RU:** Находит персональные данные — ФИО, телефоны, паспорта, карты, email, IP, пароли и токены — в тексте, который вы вставляете или отправляете в AI-чаты, и заменяет их метками или вымышленными значениями. Работает локально.

**UZ:** AI-chatlarga qoʻyiladigan yoki yuboriladigan matndagi shaxsiy maʼlumotlarni — F.I.Sh., telefon, pasport, karta, email, IP, parol va tokenlarni — topib, belgilar yoki toʻqima qiymatlar bilan almashtiradi. Mahalliy ishlaydi.

---

## 3. Полное описание

### EN

PersData Guard stops personal and confidential data from leaking into AI chats (ChatGPT, Claude, Gemini, Copilot, DeepSeek and others) and any other website.

When you paste or send text, the extension checks it and shows what it found:
• full names, phone numbers, emails, passports and IDs, dates of birth;
• payment cards (Luhn check), Russian INN and SNILS, Uzbek PINFL and STIR, US SSN/EIN;
• IP addresses, server names, domains, organizations, projects, addresses, map links;
• passwords, logins, API keys and tokens (GitHub, GitLab, AWS, OpenAI, Anthropic, Google, Slack, Telegram, JWT, PEM keys…).

You choose: paste masked, send as is, or edit. Findings are replaced with tags like [PHONE_1] or with realistic fictitious values, and the popup can put the original values back into the AI's reply.

Features:
• 🛡️ badge next to the input field: green — nothing found, orange — findings; click to hide any word manually;
• double-click a word to hide it, single-click a finding to keep it visible; both can be remembered as salted hashes only;
• your own lists, key=<mask> templates and regular expressions;
• country rules: Uzbekistan (RU/UZ), Russia, USA;
• interface in English, Russian and Uzbek.

Privacy: everything runs locally in your browser. No network requests, no analytics, no data collection. Open source (MIT): https://github.com/agesander/PersDataGuard

### RU

PersData Guard не даёт персональным и служебным данным утечь в AI-чаты (ChatGPT, Claude, Gemini, Copilot, DeepSeek и др.) и на любые другие сайты.

При вставке и отправке текста расширение проверяет его и показывает, что нашло:
• ФИО, телефоны, email, паспорта и документы, даты рождения и выдачи;
• платёжные карты (проверка Луна), ИНН и СНИЛС (РФ), ПИНФЛ и СТИР (Узбекистан), SSN/EIN (США);
• IP-адреса, имена серверов, домены, организации, проекты, адреса, ссылки на карты;
• пароли, логины, API-ключи и токены (GitHub, GitLab, AWS, OpenAI, Anthropic, Google, Slack, Telegram, JWT, PEM-ключи…).

Вы выбираете: вставить замаскированным, отправить как есть или вернуться к редактированию. Найденное заменяется метками вида [PHONE_1] или правдоподобными вымышленными значениями, а во всплывающем окне можно вернуть исходные значения в ответ ИИ.

Возможности:
• значок 🛡️ у поля ввода: зелёный — ничего не найдено, оранжевый — есть находки; по щелчку можно скрыть любое слово вручную;
• двойной щелчок скрывает слово, одиночный щелчок по находке — оставляет его; и то и другое можно запомнить только в виде солёных хэшей;
• свои списки, шаблоны ключ=<mask> и регулярные выражения;
• правила по странам: Узбекистан (RU/UZ), Россия, США;
• интерфейс на русском, английском и узбекском.

Приватность: всё работает локально в браузере. Никаких сетевых запросов, аналитики и сбора данных. Открытый код (MIT): https://github.com/agesander/PersDataGuard

### UZ

PersData Guard shaxsiy va xizmat maʼlumotlarining AI-chatlarga (ChatGPT, Claude, Gemini, Copilot, DeepSeek va boshq.) hamda boshqa saytlarga sizib chiqishiga yoʻl qoʻymaydi.

Matn qoʻyilganda yoki yuborilganda kengaytma uni tekshiradi va topilganlarni koʻrsatadi:
• F.I.Sh., telefonlar, email, pasport va hujjatlar, tugʻilgan va berilgan sanalar;
• toʻlov kartalari, PINFL va STIR (Oʻzbekiston), INN va SNILS (Rossiya), SSN/EIN (AQSH);
• IP-manzillar, serverlar, domenlar, tashkilotlar, loyihalar, manzillar, xarita havolalari;
• parollar, loginlar, API kalitlari va tokenlar.

Siz tanlaysiz: yashirilgan holda qoʻyish, oʻzgarishsiz yuborish yoki tahrirga qaytish. Topilganlar [PHONE_1] kabi belgilar yoki toʻqima qiymatlar bilan almashtiriladi; asl qiymatlarni AI javobiga qaytarish mumkin.

Maxfiylik: hammasi brauzeringizda mahalliy ishlaydi. Tarmoq soʻrovlari, analitika va maʼlumot yigʻish yoʻq. Ochiq kod (MIT): https://github.com/agesander/PersDataGuard

---

## 4. Chrome Web Store — вкладка Privacy practices

**Single purpose (единственное назначение):**
Detect and mask personal and confidential data (names, phone numbers, documents, cards, passwords, tokens) in text the user pastes into or sends from input fields, before it reaches a website such as an AI chat.

**Permission justification:**
- `storage` — saves the user's settings, own word lists, and salted hashes of words the user chose to hide or keep visible; plus the per-tab replacement table in session storage so masked values can be restored in AI replies.
- Host permission `<all_urls>` (content script on all sites) — the extension inspects text the user pastes or sends in input fields on the sites from the user's own "Protected sites and AI chats" list (AI chats by default; the user adds any site in one click), so it cannot know the sites in advance. On other sites it does nothing. The text is processed locally and never transmitted.

**Remote code:** No, I am not using remote code. (All JavaScript is packaged in the extension; no eval, no external scripts.)

**Data usage — что отметить:** не отмечать ни одной категории данных (extension does not collect or transmit user data). Поставить все три галочки подтверждения:
- I do not sell or transfer user data to third parties, outside of the approved use cases;
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose;
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://agesander.github.io/PersDataGuard/privacy.html

---

## 5. Firefox Add-ons — заметки для проверяющих (Notes to reviewer)

The code is not minified, bundled or transpiled; the uploaded package is identical to the source in https://github.com/agesander/PersDataGuard (folder `src/` + `manifests/firefox.json`, assembled by `build.sh`, which only copies files and substitutes the version). No source code upload is needed.
The extension makes no network requests and declares `data_collection_permissions: none`. `<all_urls>` is required because the user chooses the protected sites ("Protected sites and AI chats" list); on sites outside the list the extension does nothing.
To test: open any page with a textarea, paste "Ivan Petrov, +7 912 345-67-89, ivan@example.com" — a dialog offers to paste the text masked.

---

## 6. Картинки (`store/images/`)

| Файл | Размер | Где нужен |
|---|---|---|
| `icon-128.png` | 128×128 | Chrome: Store icon (обязательно) |
| `screenshot-1-paste.png` … `screenshot-5-popup.png` | 1280×800 | Chrome: 1–5 скриншотов (обязательно хотя бы 1); AMO: скриншоты |
| `promo-small-440x280.png` | 440×280 | Chrome: Small promo tile |
| `promo-marquee-1400x560.png` | 1400×560 | Chrome: Marquee promo tile (необязательно) |

Скриншоты и промо лежат в двух вариантах: `store/images/en/` (основной, для английского описания) и `store/images/ru/` (для русской локали в Chrome Web Store — там можно загрузить свои картинки для каждого языка). Узбекского варианта картинок нет: для `uz` используйте английские.
