# Политика безопасности YT Mod M3

## Сообщить об уязвимости

Создайте приватное сообщение через GitHub Security Advisories репозитория (`Security` → `Report a vulnerability`) либо обычный issue без деталей эксплуатации, если приватная форма недоступна. Не публикуйте эксплойты и токены в открытых issue.

## Модель доверия

- **Доверенный код:** `main.js`, `preload.js`, `lib/*.js`, установщик в `installer/` и включённые пользователем локальные плагины из `plugins/`.
- **Недоверенные данные:** страницы, ответы сети и DOM YouTube. Они парсятся как данные и никогда не исполняются как код проекта.
- **JS-плагины: `node:vm` НЕ является границей безопасности.** Это подтверждённая позиция проекта, а не формальная оговорка. `lib/plugin-sandbox.js` использует `node:vm` с `codeGeneration: { strings: false, wasm: false }`, allowlist глобалов, замороженным `api`, прокси-ограничением `window`/`document` и таймаутом 2 секунды — это **защита от случайных ошибок и банальных побегов**, но не изоляция от злонамеренного кода. Плагин выполняется в том же процессе и имеет доступ к DOM страницы YouTube; через DOM-объекты (`createElement`, `defaultView`, прототипы) можно выйти за пределы vm-контекста. Включённый плагин следует считать **доверенным локальным кодом**, наравне с `main.js`/`preload.js`. **Включайте только плагины, чей исходник вы прочитали сами; не запускайте плагины из неизвестных источников.** Это предупреждение выведено в Drawer «Плагины», в `settings.html`, в `README.md` и в `plugins/AI_PLUGIN_GUIDE.md`.
- **Версионирование plugin API:** текущая версия — `1` (`PLUGIN_API_VERSION` в `lib/plugin-sandbox.js`). Плагин может объявить `// @m3-api-version 1` и вызвать `api.requireVersion(1)`. При несовпадении версии менеджер плагинов не выполняет файл и показывает ошибку в UI. Обратная совместимость между мажорными версиями API не гарантируется.

## Границы Electron

- Основное окно: `contextIsolation: true`, `nodeIntegration: false`.
- `sandbox: false` оставлен осознанно: preload использует `contextBridge`/`ipcRenderer` и требует Node API в preload-контексте.
- Автоматически открываемые внешние ссылки и удалённый DevTools в обычной сборке недоступны; CDP-порт включается только явной переменной `YT_M3_REMOTE_DEBUG` или аргументом `--remote-debugging-port` при локальной отладке.

## Адблокер и инъекции

- Перехват ответов ограничен точным URL `https://www.youtube.com/youtubei/v1/player`, только `application/json`, лимит `8 MiB` (`lib/adblock.js`).
- Изменяются только известные массивы `adPlacements`/`adSlots`/`playerAds`; при любой ошибке парсинга исходный ответ продолжается без изменений.
- Сетевой блок — allowlist хостов в `lib/adblock.js#AD_HOSTS` с проверкой суффикса домена.
- Trusted Types YouTube: в preload запрещены `innerHTML`/`outerHTML`/`document.write` — это проверяется `npm run check` и CI.

## Подпись релизов

- Сборка Windows настроена на подпись Authenticode SHA-256 с RFC3161 timestamp (`package.json` и `installer/package.json`: `certificateSubjectName`, `signingHashAlgorithms`, `timestampRfc3161`).
- Без установленного в хранилище сертификата (или `CSC_LINK`/`CSC_KEY_PASSWORD` для CI) electron-builder пропускает подпись: локальные и текущие релизные EXE неподписаны, Windows показывает SmartScreen-предупреждение.
- Проверка готовой сборки: `npm run verify:signature` (или `SIGNATURE_STRICT=1 npm run verify:signature` в CI с настоящим сертификатом).

## Известные ограничения

- Независимый внешний аудит не проводился.
- **Хрупкость DOM YouTube (главный архитектурный риск):** интеграция завязана на селекторы YouTube и `aria-label`, которые могут измениться без анонсов. Это вопрос хрупкости, а не объёма функций. Снижение риска: единый реестр `lib/selectors.js` с резервными селекторами (`SELECTOR_FALLBACKS`, `queryAll`/`queryOne`), диагностика `ytModApi.getSelectorHealth()` и `npm run smoke:selectors`, unit-тесты и еженедельный scheduled CI. Риск регрессий при обновлениях YouTube полностью не устраняется; при сообщении об issue приложите результат `getSelectorHealth()`.
- Отключаемый `hideAds` полностью отключает оба сетевых слоя адблокера.

## Поддерживаемые версии

Исправления безопасности выпускаются для последнего релиза на GitHub.
