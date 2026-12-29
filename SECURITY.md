# Политика безопасности YT Mod M3

## Сообщить об уязвимости

Создайте приватное сообщение через GitHub Security Advisories репозитория (`Security` → `Report a vulnerability`) либо обычный issue без деталей эксплуатации, если приватная форма недоступна. Не публикуйте эксплойты и токены в открытых issue.

## Модель доверия

- **Доверенный код:** `main.js`, `preload.js`, `lib/*.js`, установщик в `installer/` и включённые пользователем локальные плагины из `plugins/`.
- **Недоверенные данные:** страницы, ответы сети и DOM YouTube. Они парсятся как данные и никогда не исполняются как код проекта.
- JS-плагины выполняются через `lib/plugin-sandbox.js` (`node:vm`) с allowlist глобалов, запретом `require`/`process`/`eval`/codegen из строк и таймаутом 2 секунды. Песочница снижает случайные поломки, но не является границей безопасности: включённый пользователем плагин по-прежнему доверенный локальный код с доступом к странице. Не включайте плагины из неизвестных источников без чтения исходника.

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
- DOM YouTube может меняться без анонсов: часть интеграций опирается на селекторы (`lib/selectors.js`) и `aria-label`, поэтому регрессии возможны при обновлениях YouTube. Реестр селекторов, unit-тесты и еженедельный scheduled CI уменьшают время обнаружения, но не устраняют риск полностью.
- Отключаемый `hideAds` полностью отключает оба сетевых слоя адблокера.

## Поддерживаемые версии

Исправления безопасности выпускаются для последнего релиза на GitHub.
