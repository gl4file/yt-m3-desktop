'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const AI_GUIDE_TEXT = `# YT Mod M3 — AI Plugin Guide

Ты пишешь локальный плагин для Electron-клиента **YT Mod M3** (YouTube с Material Design 3 / Material You).

> **Внимание:** \`node:vm\` — не граница безопасности. Плагины выполняются в процессе мода и имеют доступ к странице YouTube. Включайте только плагины, исходник которых вы проверили.

## Обязательные правила совместимости
1. **Формат файлов**:
   - JS-плагин: \`plugins/<name>.js\` (CommonJS), в первой строке можно указать \`// @m3-api-version 1\`.
   - CSS-плагин: \`plugins/<name>.css\`.
2. **Никакого \`innerHTML\` / \`outerHTML\` / \`document.write\`**: на YouTube включён строгий Trusted Types. Создавай DOM через \`document.createElement\` / \`createElementNS\` и текст через \`textContent\`.
3. **Экспорт JS-плагина**:
   \`\`\`js
   module.exports = function register(api) {
     return () => {};
   };
   \`\`\`
4. **Доступное API (\`api\`) — версия 1**:
   - \`api.version\` — текущая версия API (1).
   - \`api.requireVersion(1)\` — проверка совместимости, бросает ошибку при несовпадении.
   - \`api.addStyle(cssText)\` — добавляет \`<style>\` и возвращает функцию удаления.
   - \`api.getConfig()\` — возвращает копию текущего конфига мода.
5. **Политика и согласие:** перед первым включением требуется явное согласие в Drawer «Плагины». Статический фильтр отклоняет \`require\`, \`process\`, \`fetch\`, \`WebSocket\`, \`location\`, \`document.cookie\`, \`eval\` и другие опасные API; в UI показывается SHA-256 файла. Это guardrail, а не песочница.
`;

function createPluginManager({ projectPluginsDir, userPluginsDir, getConfig, setConfig } = {}) {
  if (!projectPluginsDir || !userPluginsDir) throw new Error('createPluginManager requires plugin directories');
  const readCfg = typeof getConfig === 'function' ? getConfig : () => ({ pluginsEnabled: {} });
  const writeCfg = typeof setConfig === 'function' ? setConfig : () => {};

  function ensurePluginDirs() {
    fs.mkdirSync(projectPluginsDir, { recursive: true });
    fs.mkdirSync(userPluginsDir, { recursive: true });
    const guidePath = path.join(projectPluginsDir, 'AI_PLUGIN_GUIDE.md');
    if (!fs.existsSync(guidePath)) {
      fs.writeFileSync(guidePath, AI_GUIDE_TEXT, 'utf8');
    }
    const sampleJs = path.join(projectPluginsDir, 'hello-m3.example.js');
    if (!fs.existsSync(sampleJs)) {
      fs.writeFileSync(
        sampleJs,
        [
          'module.exports = function register(api) {',
          '  const removeStyle = api.addStyle(".yt-m3-plugin-badge{position:fixed;bottom:16px;right:16px;z-index:99990;padding:6px 12px;border-radius:999px;background:var(--m3-accent,#a8c7fa);color:#111;font:600 12px system-ui,sans-serif;pointer-events:none;opacity:.92}");',
          '  const badge = document.createElement("div");',
          '  badge.className = "yt-m3-plugin-badge";',
          '  badge.textContent = "Plugin: hello-m3";',
          '  document.body.appendChild(badge);',
          '  return () => { badge.remove(); removeStyle(); };',
          '};'
        ].join('\n'),
        'utf8'
      );
    }
  }

  function scanPluginsFromDir(dir, source) {
    if (!fs.existsSync(dir)) return [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const result = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (ext !== '.js' && ext !== '.css') continue;
      const fullPath = path.join(dir, entry.name);
      const id = `${source}:${entry.name}`;
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const sha256 = crypto.createHash('sha256').update(content).digest('hex');
        result.push({
          id,
          name: entry.name,
          type: ext === '.css' ? 'css' : 'js',
          source,
          path: fullPath,
          sha256,
          content,
          error: null
        });
      } catch (err) {
        result.push({
          id,
          name: entry.name,
          type: ext === '.css' ? 'css' : 'js',
          source,
          path: fullPath,
          sha256: '',
          content: '',
          error: String(err?.message || err)
        });
      }
    }
    return result;
  }

  function listPlugins() {
    ensurePluginDirs();
    const cfg = readCfg() || {};
    const all = [...scanPluginsFromDir(projectPluginsDir, 'project'), ...scanPluginsFromDir(userPluginsDir, 'user')];
    return all.map((p) => ({ ...p, enabled: Boolean(cfg.pluginsEnabled?.[p.id]) }));
  }

  return { ensurePluginDirs, scanPluginsFromDir, listPlugins, projectPluginsDir, userPluginsDir };
}

module.exports = { AI_GUIDE_TEXT, createPluginManager };
