# Вклад в YT Mod M3

Спасибо за интерес к проекту. Ниже — минимальный процесс, чтобы изменения не ломали мод при обновлениях YouTube.

## Быстрый старт

```powershell
npm install
npm start
```

Для отладки живого окна: `$env:YT_M3_REMOTE_DEBUG='9223'; npm start`, затем `http://127.0.0.1:9223/json/list`.

## Проверки перед PR

```powershell
npm run check   # синтаксис всех JS + запреты (innerHTML/outerHTML/document.write/eval)
npm test        # unit-тесты чистой логики в lib/
```

CI (`.github/workflows/ci.yml`) гоняет те же проверки на каждый push/PR и дополнительно — еженедельный scheduled прогон, чтобы раньше замечать поломки от смены DOM на стороне YouTube.

## Правила для кода

- DOM YouTube — недоверенные данные: никаких `innerHTML`/`outerHTML`/`document.write`; только `createElement`/`createElementNS` + `textContent`.
- Селекторы YouTube держите в [`lib/selectors.js`](lib/selectors.js); при смене разметки YouTube правьте реестр одним местом и убедитесь, что `npm test` зелёный.
- Цвета — только через токены (`lib/pure.js`: `getPaletteTokens`, `--m3-accent`, `--yt-spec-*`); литеральные hex по экранам не разбрасывайте.
- Плагины: `module.exports = function register(api) { return cleanup }`; cleanup обязателен всегда. См. [`plugins/AI_PLUGIN_GUIDE.md`](plugins/AI_PLUGIN_GUIDE.md).
- Новая чистая логика — в `lib/` с unit-тестами; DOM-код остаётся в `preload.js`.

## Куда смотреть при поломках после обновления YouTube

1. Откройте issue по шаблону Bug report: тема/режим, страница, шаги, скриншот.
2. Проверьте `lib/selectors.js` — поменялся ли селектор на живом YouTube.
3. Прогоните `npm run check` и `npm test`, чтобы отделить поломку разметки от регрессии в коде.

## Лицензия

Проект распространяется под Apache License 2.0 (см. [`LICENSE`](LICENSE)). Внося вклад, вы соглашаетесь распространять его на тех же условиях.
