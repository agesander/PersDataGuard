# Совместимость с браузерами

Есть две сборки из одного исходного кода:

| Сборка | Файл / папка | Формат |
|---|---|---|
| **Firefox** | `persdata-guard-<версия>-firefox.zip` / `.xpi`, папка `dist/firefox` | Manifest V2 |
| **Chromium** (Chrome, Edge, Яндекс Браузер и др.) | `persdata-guard-<версия>-chromium.zip`, папка `dist/chromium` | Manifest V3 |

## Какая сборка для какого браузера

| Браузер | Подходящие версии | Сборка | Проверено |
|---|---|---|---|
| Firefox | **115 и новее**, включая ESR 115, 128, 140 | firefox | ✅ Firefox 162 (Linux): вставка, отправка, ручное скрытие, хэши, редактор как на claude.ai |
| Firefox ESR | 115 ESR, 128 ESR, 140 ESR | firefox | ⚠️ отдельно не проверялось, используемые API есть с версии 115 |
| Firefox < 115 | не поддерживается | — | нет `storage.session` |
| Google Chrome | **102 и новее** (Windows, macOS, Linux) | chromium | ✅ Chrome for Testing 158 (Linux): вставка, отправка, «как есть», ручное скрытие, хэши, всплывающее окно, настройки |
| Chromium | 102 и новее | chromium | ✅ тот же движок, что у проверенного Chrome |
| Microsoft Edge | **102 и новее** (номер версии Edge совпадает с версией Chromium) | chromium | ⚠️ не проверялось, движок тот же |
| Яндекс Браузер | версии на **Chromium 102+**, это примерно все версии с середины 2022 года (22.7 и новее) | chromium | ⚠️ не проверялось |
| Opera, Vivaldi, Brave | на Chromium 102+ | chromium | ⚠️ не проверялось, должно работать |
| Chrome < 102, Edge < 102 | не поддерживается | — | нет `chrome.storage.session` |
| Мобильные браузеры (Chrome/Яндекс на Android, iOS) | не поддерживаются | — | расширения там недоступны или ограничены |
| Firefox для Android | не поддерживается официально | — | не проверялось |

### Как узнать версию

* **Firefox:** меню → Справка → О Firefox (или `about:support`).
* **Chrome / Edge:** `chrome://version` / `edge://version`, первое число в номере. Для Edge 120.x это Chromium 120.
* **Яндекс Браузер:** `browser://version`. Нужна строка с версией Chromium (или «Chrome/1xx» в User-Agent), число должно быть **≥ 102**.
  Номер самого Яндекс Браузера (например 25.x) с версией Chromium напрямую не совпадает.

## Почему такие минимальные версии

* Таблица замен хранится в `storage.session`: в Chrome он есть с версии 102, в Firefox с версии 115.
* Регулярные выражения используют lookbehind, `\p{…}` и флаг `d`: в Chrome они есть с версии 90, в Firefox с версии 91.
* В Chrome расширения Manifest V2 отключены (с версии 138), поэтому для Chromium-браузеров используется сборка Manifest V3.
  Firefox продолжает поддерживать V2, и эта сборка проще в установке: права на сайты выдаются сразу.

## Установка

* **Firefox (временно):** `about:debugging#/runtime/this-firefox` → «Загрузить временное дополнение» → `dist/firefox/manifest.json` или zip.
  Удаляется при перезапуске Firefox.
* **Firefox (постоянно):** Developer Edition / Nightly / ESR: `about:config` → `xpinstall.signatures.required = false` →
  `about:addons` → ⚙ → «Установить дополнение из файла» → `.xpi`. Обычный Firefox требует подписи на addons.mozilla.org
  (бесплатно, канал «unlisted»: `npx web-ext sign --channel=unlisted …`).
* **Chrome / Chromium / Edge / Яндекс:** распакуйте `…-chromium.zip` (или возьмите `dist/chromium`) → страница расширений
  (`chrome://extensions`, `edge://extensions`, `browser://extensions`) → «Режим разработчика» → «Загрузить распакованное» → папка.
  Расширение остаётся после перезапуска. Chrome на Windows может иногда показывать предупреждение о расширениях в режиме разработчика,
  его можно закрыть. Папку после установки не удаляйте и не перемещайте.
