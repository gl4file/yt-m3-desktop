# YT Mod M3 — AI Plugin Guide

Ты пишешь локальный плагин для Electron-клиента **YT Mod M3** (YouTube с Material Design 3 / Material You).

## Обязательные правила совместимости
1. **Формат файлов**:
   - JS-плагин: `plugins/<name>.js` (CommonJS).
   - CSS-плагин: `plugins/<name>.css`.
2. **Никакого `innerHTML` / `outerHTML` / `document.write`**: на YouTube включён строгий Trusted Types. Создавай DOM через `document.createElement` / `createElementNS` и текст через `textContent`.
3. **Экспорт JS-плагина**:
   ```js
   module.exports = function register(api) {
     // код плагина
     return () => {
       // обязательная очистка при выключении плагина
     };
   };
   ```
4. **Доступное API (`api`)**:
   - `api.addStyle(cssText)` — добавляет `<style>` и возвращает функцию удаления.
   - `api.getConfig()` — возвращает копию текущего конфига мода (`theme`, `appearance`, `amoled`, `accent`, `hideAds`, `reduceMotion`).
5. **Стилизация под Material You**:
   - Используй переменные `var(--m3-accent, #a8c7fa)`, `var(--yt-spec-base-background)`, `var(--yt-spec-text-primary)`.
   - Не ломай `ytd-mini-guide-renderer`, `ytd-guide-renderer`, `#yt-mod-m3-drawer` и `#yt-mod-m3-plugins-drawer`.
6. **Идемпотентность и очистка**:
   - Проверяй наличие уже созданных элементов перед вставкой.
   - Все слушатели, интервалы и `MutationObserver` обязательно отключай в возвращаемой cleanup-функции.

7. **Anti-slop**: перед написанием UI плагина загрузи скилл
   `.opencode/skills/yt-m3-anti-slop/SKILL.md` — там запреты (фейковый
   Material, градиенты/стекло ради декора, брутализм как «стиль», литеральные
   цвета вне токенов, поллинг без cleanup), а не отдельный визуальный стиль.

## Примеры в репозитории

- `plugins/hello-m3.example.js` — минимальный бейдж через `api.addStyle` + `createElement`.
- `plugins/no-scrollbar.example.js` — CSS-плагин на JS: скрывает скроллбары, возвращает cleanup.
- `plugins/accent-badge.example.js` — показывает текущий акцент из `api.getConfig()`, повторно монтируется через интервал и полностью убирается в cleanup (интервал + DOM + стиль).

Включите любой пример в Drawer «Плагины», проверьте эффект, затем выключите и убедитесь, что не осталось ни DOM, ни стилей, ни слушателей.

## Шаблон для генерации
> Напиши локальный JS-плагин для YT Mod M3 по `plugins/AI_PLUGIN_GUIDE.md`, который: <опиши задачу>. Используй только `createElement` и `api.addStyle`, верни cleanup-функцию.
