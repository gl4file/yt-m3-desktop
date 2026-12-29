# Архитектура YT Mod M3

## Границы процессов

```text
Electron main (main.js)
  ├─ Окно и жизненный цикл приложения
  ├─ Конфиг пользователя (yt-mod-m3.json в userData)
  ├─ Сканирование plugins/ и IPC: mod:getCfg / mod:setCfg / mod:getPlugins
  ├─ Сетевой адблокер: session.webRequest.onBeforeRequest (lib/adblock.js)
  └─ Перехват Fetch-ответов youtubei/v1/player через CDP Debugger (lib/adblock.js)

Preload (preload.js, contextIsolation: true)
  ├─ Тема Material You и токены цвета (lib/pure.js)
  ├─ DOM-интеграция в YouTube: иконки, плеер, поиск, Drawer, шиты
  ├─ Чистка рекламных карточек ленты и fallback в плеере (cleanVideoAds)
  └─ Плагины через api.addStyle / api.getConfig

Installer (installer/)
  └─ Отдельный Electron-мастер установки в Material You; payload — dist/win-unpacked
```

## Почему preload большой

`preload.js` исторически вырос как точка интеграции с живым Polymer DOM YouTube: селекторы, состояния кнопок, плеер, Drawer и плагины. Полностью разделять его за один проход рискованно: YouTube меняет DOM без предупреждения.

Декомпозиция идёт инкрементально и без изменения поведения:

1. `lib/pure.js` — чистые функции без DOM: геометрия форм аватаров, радиусы, палитры и HSL-конверсии. Покрыты unit-тестами.
2. `lib/adblock.js` — чистая логика адблокера: хосты, проверка URL, вырезание adPlacements и решение `processPlayerResponse` для перехвата API. Покрыта unit-тестами.
3. `lib/plugin-sandbox.js` — выполнение JS-плагинов в `node:vm` с allowlist глобалов, запретом codegen из строк, замороженным версионированным API (`PLUGIN_API_VERSION = 1`), прокси-ограничением `window`/`document` и таймаутом 2 с. **Это не граница безопасности**, а только защита от случайных ошибок; доверенность плагинов описана в `SECURITY.md`. Покрыта unit-тестами.
4. `lib/selectors.js` — реестр селекторов YouTube в одном месте с резервными селекторами (`SELECTOR_FALLBACKS`), вспомогательными `queryAll`/`queryOne` и диагностикой `selectorHealth()`. При смене разметки на стороне YouTube правка делается точечно здесь, а не поиском по всему preload; живой статус доступен через `ytModApi.getSelectorHealth()` и `npm run smoke:selectors`. Покрыта unit-тестами.
5. Остальная часть `preload.js` остаётся DOM-кодом; новые чистые помощники выносятся в `lib/` по мере добавления тестов.

## Адблокер: слои и пределы

1. **Сеть:** отмена запросов к известным рекламным хостам (`lib/adblock.js#shouldBlockRequest`).
2. **Ответы плеера:** CDP Fetch на точном URL `https://www.youtube.com/youtubei/v1/player`, только JSON, лимит размера, вырезаются только known-ключи `adPlacements`/`adSlots`/`playerAds`. Всё остальное возвращается как есть через `continueRequest`.
3. **Renderer fallback:** `cleanVideoAds` в preload.js кликает настоящую кнопку пропуска и скрывает оверлеи, если реклама всё же появилась.

Это не универсальный блокировщик и не гарантия «абсолютно без рекламы»: YouTube может менять эндпоинты и форматы. Слои спроектированы так, чтобы отказ одного слоя не ломал воспроизведение: при любой ошибке парсинга ответ продолжается без изменений.

## Плагины

Плагины выполняются в preload-контексте и считаются доверенным локальным кодом пользователя (`node:vm` не изолирует злонамеренный код). Контракт — `plugins/AI_PLUGIN_GUIDE.md`: версия API объявляется через `// @m3-api-version 1` и проверяется `api.requireVersion(1)`, `register(api)` возвращает cleanup, DOM создаётся только через `createElement`/`createElementNS` + `textContent`, стили — через `api.addStyle` и токены мода. Менеджер в Drawer «Плагины» показывает версию API, источник (папка проекта / пользовательская папка), статус и ошибки загрузки, переключатели, открытие папок и обновление списка; предупреждение о доверии выведено прямо в UI и в `settings.html`.

## Проверки

- `npm run check` — синтаксис всех JS-файлов и запрет `innerHTML`/`outerHTML`/`document.write`/`eval(`/`new Function` в preload.
- `npm run smoke:selectors` — проверка реестра селекторов и наличие резервных вариантов; при запущенном моде с `YT_M3_REMOTE_DEBUG` дополнительно опрашивает `ytModApi.getSelectorHealth()`.
- `npm test` — unit-тесты чистой логики (`lib/pure.js`, `lib/adblock.js`, `lib/plugin-sandbox.js`, `lib/selectors.js`).
- CI (`.github/workflows/ci.yml`) — те же проверки на push/PR и еженедельный scheduled прогон, чтобы раньше замечать поломки от смены DOM YouTube.
- `npm run verify:signature` — проверка Authenticode-подписи готового EXE через `signtool verify` (без сертификата сборка остаётся неподписанной).
