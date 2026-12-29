# YT Mod M3 — инструкции для агента

Electron-обёртка YouTube с темой **Material You / Material Design 3**,
настройками в Drawer (`preload.js`), отдельным `settings.html` и локальной
системой плагинов (`plugins/*.js|css`, API — в `plugins/AI_PLUGIN_GUIDE.md`).

## Обязательно перед любой UI-правкой

1. Загрузить скилл **`yt-m3-anti-slop`** (`.opencode/skills/yt-m3-anti-slop/SKILL.md`).
   Это правила «как делать не надо» под этот проект. Брутализм/смелый
   альтернативный стиль как лечение слопа запрещён там прямо.
2. При необходимости добрать источники из `.opencode/skills/`:
   `material-design-3-ui` (семантика M3, токены, anti-patterns) —
   основной; `impeccable/reference/craft-floor.md` — только механика/Refuse;
   `design-taste-frontend` — только негативные tells. Их лендинг-правила
   (hero, секции, асимметрия) к YouTube не применять.
3. Скрипты upstream-скиллов не скачаны и не запускаются; `npx`-установки
   сторонних инструментов — только по прямому запросу пользователя.

## Браузер: как смотреть живой YouTube (проверено)

Три рабочих канала, в порядке удобства:

1. **Изолированный in-app браузер OpenCode** — основной. Вызывать только
   через `execute` → `tools.browser.*` (сначала `search({namespace:"browser"})`
   за сигнатурами). Прямые `rune_browser_*` в этой сессии отклоняются:
   «attached to the built-in experimental.browser tools».
   Шаблон: `tabs.list` → `tabs.open({url})` с явным `tabID` →
   `wait`/`evaluate`/`snapshot`/`screenshot`/`console`/`network.list`.
   - Проверено: `watch?v=…` и `results?search_query=…` открываются анонимно,
     `ytd-app`/плеер/результаты видны, computed styles и скриншоты работают.
   - Оговорка: `youtube.com/` в чистом профиле может редиректить на
     Google sign-in. Не вводить чужие учётные данные: если нужен залогиненный
     вид — попросить пользователя войти самому в этой вкладке.
2. **Браузер пользователя в боковой панели** — те же `tools.browser.*`:
   `tabs.list` показывает его вкладки; фокус не выбирает цель, нужен `tabID`.
3. **Живое окно самого мода (CDP)** — для проверки именно нашего `preload.js`:
   ```powershell
   $env:YT_M3_REMOTE_DEBUG='9223'; npm start
   ```
   или `electron . --remote-debugging-port=9223`. DevTools/CDP:
   `GET http://127.0.0.1:9223/json/list` → `webSocketDebuggerUrl` цели YouTube.
   Внутри приложения также работает F12 (detach), см. `main.js`.

## Железо проекта (не нарушать)

- Никакого `innerHTML`/`outerHTML`/`document.write` — Trusted Types YouTube.
  Только `createElement`/`createElementNS` + `textContent`.
- JS-плагин: `module.exports = function register(api) { return cleanup }`,
  `api.addStyle(css)`, `api.getConfig()`; cleanup обязателен всегда.
- Цвета — только через токены (`PALETTES`/`getPaletteTokens` в `preload.js`,
  `--m3-accent`, `--yt-spec-*`); литеральные hex по экранам не разбрасывать.
- Селекторы скоупить к `html[data-m3-theme=…]` и конкретным `ytd-*`;
  элементы создавать идемпотентно; новую настройку — в Drawer и
  `settings.html` через общий конфиг, без третьей копии.

## Запуск и окружение

- `npm start` (`electron .`, Electron 33.4.9 в `node_modules`);
  сборка Windows: `npm run dist:win`.
- Проверено на этой машине: `git` не в PATH; `npx.ps1` блокируется
  ExecutionPolicy — при необходимости вызывать `npx.cmd`.
