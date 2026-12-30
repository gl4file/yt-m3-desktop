<p align="center">
  <img src="build/icon.png" width="112" alt="YT Mod M3 icon">
</p>

# YT Mod M3

YouTube в теме **Material You (Material Design 3)** — Electron-обёртка со своим Drawer настроек, отдельной страницей `settings.html` и локальной системой плагинов (`plugins/*.js|css`, API в [`plugins/AI_PLUGIN_GUIDE.md`](plugins/AI_PLUGIN_GUIDE.md)).

![Скриншот мода](build/readme-screenshot.png)

![Скриншот настроек мода](build/readme-settings.png)

![Скриншот плеера](build/readme-player.png)

![Скриншот Shorts](build/readme-shorts.png)

> Все скриншоты сняты в самом моде; названия, авторы, кадры и аватарки заменены на нейтральные Material You плашки.

## Скачать (Windows)

Готовый установщик — в разделе [**Releases**](https://github.com/gl4file/yt-m3-desktop/releases): файл `YT-Mod-M3-Setup.exe`. Установщик полностью оформлен в Material You: тёмная поверхность, акцентная кнопка, выбор области установки и папки, прогресс и запуск приложения после установки.

Или собрать из исходников:

```powershell
npm install
npm run dist:win
```

Сборка создаёт кастомный Material You установщик в `dist\` (`YT Mod M3 Installer 1.1.0.exe`).

## Запуск из исходников

```powershell
npm install
npm start
```

- Electron 44.13.3 (в `node_modules` после установки зависимостей).
- Для отладки живого окна можно включить CDP: `$env:YT_M3_REMOTE_DEBUG='9223'; npm start`.

## Проверки

```powershell
npm run check   # синтаксис + запрет innerHTML/outerHTML/document.write/eval во всём репозитории (кроме allowlist привилегированных файлов)
npm test        # unit-тесты: pure, adblock, plugin-sandbox/политика, selectors, i18n, discord-rpc, region
npm run test:e2e # интеграционный тест живого окна Electron через CDP (изолированный профиль)
```

Те же проверки, включая отдельную задачу `live-e2e`, гоняет CI (`.github/workflows/ci.yml`) на каждый push и pull request; по расписанию дополнительно проверяется реестр селекторов против изменений YouTube.

## Что внутри

- **Темы:** Material You, **Material 3 Expressive** (отдельный слой поверх того же ядра: контрастные контейнеры, асимметричные «печеньковые» скругления, пружинные переходы и морфинг контролов при hover/press; Material You при этом не меняется) и Default; тёмный/светлый режим; акцентные палитры; форма аватара; радиусы углов; **насыщенность** и **яркость** (60–140%, применяются к токенам палитры, не к видео); `reduceMotion` полностью отключает анимации обеих тем.
- **Обновление внутри мода:** при запуске (и раз в 6 часов) проверяется последний релиз GitHub; при наличии новой версии появляется M3-уведомление «Доступно новое обновление X.Y.Z» с кнопками «Обновить» и «Позже». Кнопка «Обновить» скачивает установщик, запускает его в режиме `--update` и перезапускает приложение; старые загрузки очищаются, чтобы не занимать диск.
- **Новогодняя тема (1.0.9):** физический снег и гирлянда из хвои с лампочками, мягкие снежные сугробы (накапливаются и тают), шапка Деда Мороза на красном значке YouTube, ёлочные украшения в виде веточки омелы на кнопке «Подписаться» в Shorts, приветственный тост «С Новым годом!» при первом запуске. В Drawer «Внешний вид» и `settings.html` — тумблер **«Новогодняя тема»** и ползунок **«Интенсивность снега»** (0–100 %, отключается вместе с темой или `reduceMotion`). Правый клик мыши сметает накопившийся снизу снег, не мешая контекстному меню YouTube. Снег и гирлянда не работают при `reduceMotion`, оверлей не перехватывает клики (`pointer-events: none`).
- **Языки и шрифты:** язык интерфейса мода (12 языков: русский, английский, китайский, немецкий, испанский, французский, португальский, японский, корейский, украинский, турецкий, итальянский) и стиль шрифта (Sans, Rounded, Serif) — в Drawer «Мод» и `settings.html`.
- **Discord Rich Presence:** переключатель и Client ID в настройках мода; активность показывает раздел YouTube (Главная, Shorts, Подписки и т. д.) без названий видео и каналов. Локальный IPC-клиент без сторонних зависимостей (`lib/discord-rpc.js`).
- **Версия мода** — компактная плашка `vX.Y.Z` внизу слева (скрывается при открытом гайде).
- **Drawer мода с вкладками:** «Внешний вид» (тема, режим, палитра Material You, скругление углов, форма аватара, AMOLED, язык мода, шрифт мода) и «Прочее» (регион YouTube, реклама, анимации, Discord Rich Presence). Выпадающие списки — собственные M3-меню, без серых нативных селектов; у панели нет обводки, только мягкая тень.
- **Регион YouTube (встроенный):** переключатель «Авто (по IP)» и 18 регионов в настройках мода. Задаёт `gl`/`hl` в запросах YouTube Innertube, `PREF` и `Accept-Language` и перезагружает страницу. Это **эмуляция региона без смены IP**: геоблоки, проверяемые по IP, могут остаться.
- **Гайд (три полоски):** ровная M3-поверхность без чёрной полосы вокруг иконок и без полосы прокрутки при наведении.
- **Адблокер:** сетевые запросы к рекламным хостам, чистка ленты и предложений, перехват `youtubei/v1/player` с удалением `adPlacements`, скрытие рекламных оверлеев в плеере. Логика вынесена в [`lib/adblock.js`](lib/adblock.js) и покрыта тестами. **Стратегия ошибочного пути — fail-open:** если ответ не подходит под условия (не тот хост/путь, не JSON, нет тела), превышает 8 МиБ, не парсится или CDP/fulfil падает, мод логирует предупреждение и отдаёт **оригинальный ответ YouTube без изменений**. Воспроизведение никогда не должно останавливаться из-за разбора.
- **Иконки Material You** вместо нативных YouTube: мастерхед, гайд, действия под видео, плеер, поиск, Shorts, уведомления и ниспадающие меню.
- **Прогресс/скраббер в плеере** всегда в акценте мода (не красный), включая hover-превью и seek-индикатор.
- **Плагины (API v1):** положите `.js` или `.css` в папку проекта `plugins/` или в `%APPDATA%\yt-m3-desktop\plugins`. JS-плагин объявляет `// @m3-api-version 1`, экспортирует `register(api)` и возвращает функцию очистки. Менеджер в Drawer «Плагины» показывает версию API, уровень доступа (`JS · полный доступ к странице` / `CSS · только стили`), источник, SHA-256, статус и ошибки загрузки, позволяет включать/выключать плагины, открыть обе папки и обновить список. Примеры: [`plugins/hello-m3.example.js`](plugins/hello-m3.example.js), [`plugins/no-scrollbar.example.js`](plugins/no-scrollbar.example.js), [`plugins/accent-badge.example.js`](plugins/accent-badge.example.js).

> **Важно про безопасность плагинов:** `node:vm` здесь **не граница безопасности**, а только защита от случайных ошибок (ограничение глобалов, запрет codegen, таймаут 2 с, версионирование API, статический фильтр опасных API). Компенсирующие меры не делают плагин «безопасным», но уменьшают риск: плагины **выключены по умолчанию** и требуют явного согласия; файлы с опасными API (`fetch`, `require`, `eval`, `WebSocket`, …) отклоняются **до выполнения**; в менеджере видны уровень доступа, источник и **SHA-256**; загрузка по сети недоступна — только локальные файлы; полный доступ к странице у JS остаётся, и поэтому включённый плагин считается **доверенным локальным кодом**. Включайте только проверенный исходник. Подробнее и с моделью угроз — [`SECURITY.md`](SECURITY.md).

> **Про хрупкость интеграции:** мод опирается на DOM-селекторы YouTube. Все селекторы и резервные варианты собраны в [`lib/selectors.js`](lib/selectors.js). **Что происходит, когда основной и все запасные селекторы перестают совпадать:** `queryOne` возвращает `null`, и страдает **ровно одна поверхность** (см. `SELECTOR_DEGRADATION` в `lib/selectors.js`): например, потерянная иконка лупы — только лупа остаётся нативной, потерянный плеер — только окраска плеера, потерянная лента — только детект спонсорских карточек. Навигация, подписки и воспроизведение никогда не блокируются пропущенным селектором; `selectorHealth()` в таких случаях возвращает `missing[]` с полем `degrades` и показывает, какая поверхность деградировала. Если мёртв и masthead, страница помечается `unknown`, а fallback-rail остаётся единственным навигационным помощником. При баге после обновления YouTube приложите к issue результат `window.ytModApi.getSelectorHealth()` (или `npm run smoke:selectors`).

## Архитектура

```
main.js (bootstrap, ~80 строк)
  ├─ lib/config.js          — конфиг + mtime-кэш, normalizeConfig
  ├─ lib/plugin-manager.js  — сканирование plugins/, SHA-256, AI_PLUGIN_GUIDE
  ├─ lib/cdp-bridge.js      — перехват youtubei/v1/player, регион gl/hl, PREF
  ├─ lib/window.js          — BrowserWindow + IPC (withErrorLogging), Discord RPC
  ├─ lib/adblock.js         — fail-open чистка adPlacements/adSlots/playerAds
  ├─ lib/discord-rpc.js     — минимальный IPC-клиент Discord Rich Presence
  └─ lib/region.js          — чистые помощники смены региона (gl/hl, PREF)
        │  IPC: mod:getCfg/setCfg, mod:getPlugins/setPluginEnabled,
        │       mod:grantPluginConsent, mod:openPluginsDir, mod:discordActivity
        ▼
preload.js (contextBridge + тонкие обёртки, тема/иконки/чистка рекламы)
  ├─ lib/renderer/ui/drawer.js          — role=dialog, focus-trap, возврат фокуса
  ├─ lib/renderer/ui/settings-panel.js  — фабрики строк (radio/switch ARIA)
  ├─ lib/renderer/ui/i18n-bindings.js   — [data-i18n] + refresh меню
  ├─ lib/selectors.js                   — реестр селекторов + деградация
  ├─ lib/plugin-sandbox.js              — node:vm guardrails (НЕ граница)
  ├─ lib/expressive.js                 — слой Material 3 Expressive (токены+CSS)
  ├─ lib/i18n.js / lib/pure.js          — словари, палитры, радиусы
  └─ window.ytModApi                    — узкий мост в settings.html и YouTube-странице
        ▼
renderer (YouTube DOM): тема M3, иконки, Drawer, плеер, Shorts, комментарии
```

**Security model:** главное окно создаётся только через `lib/window.js` с явными `webPreferences` — `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`, `webSecurity: true`, `allowRunningInsecureContent: false`, `preload`. Плагины выполняются в `node:vm` сallowlist-глобалами, замороженным `api`, proxy-ограничениями `window`/`document`, таймаутом 2 с и статическим фильтром опасных API; `node:vm` честно **не является границей безопасности**, поэтому плагины выключены по умолчанию, требуют явного согласия, а в UI показываются уровень доступа и SHA-256. Подробнее — [`SECURITY.md`](SECURITY.md).

## Структура

- `main.js` — тонкий bootstrap (≤300 строк): конфиг, окно, IPC, CDP подключаются из `lib/*`.
- `lib/config.js` — конфиг с mtime-кэшем (`createConfigStore`, `normalizeConfig`).
- `lib/window.js` — `BrowserWindow` с явными `webPreferences`, регистрация IPC (`withErrorLogging`), Discord-контроллер.
- `lib/cdp-bridge.js` — CDP-перехват `youtubei/v1/player`, регион `gl`/`hl` и `PREF`, fail-open.
- `lib/plugin-manager.js` — сканирование `plugins/`, SHA-256, генерация примера и руководства.
- `preload.js` — `contextBridge` (`ytModApi`) + тема/иконки/Drawer-обёртки; UI-фабрики вынесены в `lib/renderer/ui/*`.
- `lib/renderer/ui/drawer.js` — диалог Drawer: `role="dialog"`, `aria-modal`, focus-trap и возврат фокуса.
- `lib/renderer/ui/settings-panel.js` — фабрики строк настроек с radio/switch ARIA.
- `lib/renderer/ui/i18n-bindings.js` — применения переводов `[data-i18n]` и refresh меню.
- `lib/pure.js` — чистые помощники (палитры, радиусы, формы аватаров) без DOM.
- `lib/adblock.js` — чистая логика адблокера (хосты, URL, вырезание adPlacements).
- `lib/plugin-sandbox.js` — песочница JS-плагинов на `node:vm`.
- `lib/expressive.js` — отдельный слой темы Material 3 Expressive: токены поверхности/форм/моушна и scoped-CSS поверх ядра Material You; тему можно выбрать в «Внешний вид», выбор хранится в общем конфиге (`theme: "m3-expressive"`).
- `lib/selectors.js` — реестр селекторов YouTube в одном месте.
- `lib/i18n.js` — словари интерфейса мода (12 языков) и стили шрифта.
- `lib/discord-rpc.js` — минимальный клиент Discord Rich Presence (локальный IPC).
- `lib/region.js` — чистые помощники смены региона YouTube (`gl`/`hl`, `PREF`).
- `settings.html` — отдельная страница настроек (общий конфиг с Drawer).
- `installer/` — кастомный Material You мастер установки (Electron).
- `scripts/build-installer.js`, `scripts/check.js` — сборка и статические проверки.
- `docs/ARCHITECTURE.md`, `SECURITY.md`, `CONTRIBUTING.md` — архитектура, модель безопасности и процесс вклада.
- `build/` — иконка приложения, скриншот и графика установщика.
- `plugins/` — локальные плагины и руководство по API.
- `test/` — unit-тесты чистой логики.

## Ошибки и безопасность

Нашли баг? Создайте issue во вкладке [**Issues**](https://github.com/gl4file/yt-m3-desktop/issues) по шаблону Bug report: опишите тему/режим (Material You/Default, dark/light), шаги воспроизведения и приложите скриншот. По уязвимостям см. [`SECURITY.md`](SECURITY.md), по вкладу — [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Лицензия

Apache License 2.0 — см. [`LICENSE`](LICENSE).
